import sqlite3
import unittest
from unittest.mock import Mock

from lab import (Breaker, CircuitOpen, consume, create_order, per_pool,
                 relay_once, retry_delay, sandbox, snapshot)


class Tests(unittest.TestCase):
    def test_wait(self):
        with sandbox() as pool:
            with pool.borrow() as first:
                with self.assertRaises(TimeoutError):
                    with pool.borrow(timeout=0):
                        self.fail("second borrower got the only connection")
            with pool.borrow() as again:
                self.assertIs(first, again)

    def test_capacity(self):
        self.assertEqual(per_pool(120, 20, 28, 6), 12)
        self.assertEqual(per_pool(120, 20, 28, 8), 9)
        with self.assertRaises(ValueError):
            per_pool(10, 4, 3, 5)

    def test_rollback(self):
        with sandbox() as pool:
            create_order(pool, "O7", "E7")
            with self.assertRaises(sqlite3.IntegrityError):
                create_order(pool, "O8", "E7")
            self.assertEqual(snapshot(pool), (1, 1, 0))

    def test_duplicate(self):
        with sandbox() as pool:
            consume(pool, "E7", "O7")
            consume(pool, "E7", "O7")
            self.assertEqual(snapshot(pool)[2], 1)
            consume(pool, "E8", "O8")
            self.assertEqual(snapshot(pool)[2], 2)

    def test_consumer_rollback(self):
        with sandbox() as pool:
            with self.assertRaises(sqlite3.IntegrityError):
                consume(pool, "E7", None)
            consume(pool, "E7", "O7")
            self.assertEqual(snapshot(pool)[2], 1)

    def test_probe(self):
        b = Breaker()
        send = Mock(side_effect=[TimeoutError, TimeoutError, TimeoutError, "ok"])
        for t in (0, 1, 11):
            with self.assertRaises(TimeoutError):
                b.call(t, send)
        with self.assertRaises(CircuitOpen):
            b.call(20, send)
        self.assertEqual(send.call_count, 3)
        self.assertEqual(b.call(21, send), "ok")
        self.assertIsNone(b.retry_at)
        self.assertEqual(b.failures, 0)

    def test_retry(self):
        self.assertEqual([retry_delay(i, 0.5) for i in (1, 2, 3)], [0.5, 1, 2])
        with self.assertRaises(ValueError):
            retry_delay(4, 0.5)

    def test_recovery(self):
        with sandbox() as pool:
            b = Breaker()
            create_order(pool, "O7", "E7")
            messages = []

            def publish(*row):
                # Even with one slot, the relay has returned its connection.
                self.assertEqual(snapshot(pool)[1], 1)
                messages.append(row)
                if len(messages) <= 2:
                    raise TimeoutError

            for now in (0, 1):
                with self.assertRaises(TimeoutError):
                    relay_once(pool, b, now, publish)
            with self.assertRaises(CircuitOpen):
                relay_once(pool, b, 5, publish)
            self.assertEqual(len(messages), 2)
            self.assertEqual(relay_once(pool, b, 11, publish), "sent")
            self.assertEqual(relay_once(pool, b, 12, publish), "idle")
            self.assertEqual(messages, [("E7", "O7")] * 3)
            for message in messages:
                consume(pool, *message)
            self.assertEqual(snapshot(pool), (1, 0, 1))
