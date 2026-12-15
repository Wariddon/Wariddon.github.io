"""Run python lab.py in a scratch directory. No network or persistent data."""
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from queue import Empty, Queue
from tempfile import TemporaryDirectory


def per_pool(limit, reserved, other, peak_pools):
    if min(limit, peak_pools) < 1 or min(reserved, other) < 0:
        raise ValueError("invalid connection budget")
    cap = (limit - reserved - other) // peak_pools
    if cap < 1:
        raise ValueError("not enough connections for all pools")
    return cap


class Pool:
    """Bounded teaching pool. All connections stay on the creating thread."""

    def __init__(self, path, size):
        if size < 1:
            raise ValueError("size must be positive")
        self.free = Queue(size)
        for _ in range(size):
            self.free.put(sqlite3.connect(path, isolation_level="DEFERRED"))

    @contextmanager
    def borrow(self, timeout=0.05):
        try:
            db = self.free.get(timeout=timeout)
        except Empty:
            raise TimeoutError("pool exhausted") from None
        try:
            with db:
                yield db
        finally:
            self.free.put(db)

    def close(self):
        while not self.free.empty():
            self.free.get_nowait().close()


@contextmanager
def sandbox(size=1):
    with TemporaryDirectory() as folder:
        pool = Pool(Path(folder) / "orders.db", size)
        try:
            with pool.borrow() as db:
                db.executescript("""
                    CREATE TABLE orders (id TEXT PRIMARY KEY);
                    CREATE TABLE outbox (
                        event_id TEXT PRIMARY KEY,
                        order_id TEXT NOT NULL,
                        sent INTEGER NOT NULL DEFAULT 0
                    );
                    CREATE TABLE inbox (event_id TEXT PRIMARY KEY);
                    CREATE TABLE notices (order_id TEXT NOT NULL);
                """)
            yield pool
        finally:
            pool.close()


def create_order(pool, order_id, event_id):
    with pool.borrow() as db:
        db.execute("INSERT INTO orders VALUES (?)", (order_id,))
        db.execute(
            "INSERT INTO outbox(event_id, order_id) VALUES (?, ?)",
            (event_id, order_id),
        )


def consume(pool, event_id, order_id):
    with pool.borrow() as db:
        inserted = db.execute(
            "INSERT INTO inbox VALUES (?) ON CONFLICT(event_id) DO NOTHING",
            (event_id,),
        )
        if inserted.rowcount:
            db.execute("INSERT INTO notices VALUES (?)", (order_id,))


class CircuitOpen(Exception):
    pass


class Breaker:
    """One dependency, sequential calls, explicit monotonic time in seconds."""

    def __init__(self):
        self.failures = 0
        self.retry_at = None

    def call(self, now, send):
        probe = self.retry_at is not None
        if probe and now < self.retry_at:
            raise CircuitOpen
        try:
            result = send()
        except TimeoutError:
            self.failures += 1
            if probe or self.failures >= 2:
                self.retry_at = now + 10
            raise
        self.failures = 0
        self.retry_at = None
        return result


def retry_delay(attempt, random_fraction):
    """Delay before retry 1, 2 or 3. Stop after the third retry."""
    if attempt not in (1, 2, 3) or not 0 <= random_fraction <= 1:
        raise ValueError("retry budget or jitter out of range")
    return min(4, 2 ** (attempt - 1)) * random_fraction


def relay_once(pool, breaker, now, publish):
    with pool.borrow() as db:
        row = db.execute(
            "SELECT event_id, order_id FROM outbox "
            "WHERE sent = 0 ORDER BY rowid LIMIT 1"
        ).fetchone()
    if not row:
        return "idle"
    # The adapter must raise on failure or missing acknowledgement.
    breaker.call(now, lambda: publish(*row))
    with pool.borrow() as db:
        db.execute("UPDATE outbox SET sent = 1 WHERE event_id = ?", (row[0],))
    return "sent"


def snapshot(pool):
    with pool.borrow() as db:
        return db.execute("""
            SELECT (SELECT COUNT(*) FROM orders),
                   (SELECT COUNT(*) FROM outbox WHERE sent = 0),
                   (SELECT COUNT(*) FROM notices)
        """).fetchone()


def demo():
    with sandbox() as pool:
        create_order(pool, "O7", "E7")
        breaker = Breaker()
        broker = []

        def publish(event, order):
            broker.append((event, order))
            if len(broker) <= 2:
                raise TimeoutError("ack lost")

        for now in (0, 1, 5, 11):
            try:
                status = relay_once(pool, breaker, now, publish)
            except (TimeoutError, CircuitOpen) as error:
                status = type(error).__name__
            print(now, status, "copies", len(broker), "pending", snapshot(pool)[1])
        for message in broker:
            consume(pool, *message)
        print("orders, pending, notices =", snapshot(pool))


if __name__ == "__main__":
    demo()
