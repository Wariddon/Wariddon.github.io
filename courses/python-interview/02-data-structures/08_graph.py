# =============================================================
# 08 — Graph: adjacency list, BFS, DFS, Dijkstra, topological sort, union-find
# =============================================================
import heapq
from collections import defaultdict, deque
from _check import check

# ---------- 1) เก็บกราฟด้วย adjacency list ----------
edges = [("A", "B"), ("A", "C"), ("B", "D"), ("C", "D"), ("D", "E")]
graph = defaultdict(list)
for u, v in edges:
    graph[u].append(v)
    graph[v].append(u)          # ไม่มีทิศทาง: ใส่ทั้งสองฝั่ง

# ---------- 2) BFS: เส้นทางที่ผ่านจำนวนขอบน้อยที่สุด 🎯 ----------
def bfs_path(graph, start, goal):
    q = deque([start])
    parent = {start: None}
    while q:
        node = q.popleft()
        if node == goal:
            path = []
            while node is not None:
                path.append(node)
                node = parent[node]
            return path[::-1]
        for nxt in graph[node]:
            if nxt not in parent:          # mark ตอนใส่คิว ไม่ใช่ตอนดึง
                parent[nxt] = node
                q.append(nxt)
    return None

check("bfs_path", bfs_path(graph, "A", "E"), ["A", "B", "D", "E"])

# ---------- 3) DFS: recursive และ iterative ----------
def dfs(graph, start, seen=None):
    seen = seen if seen is not None else []
    seen.append(start)
    for nxt in graph[start]:
        if nxt not in seen:
            dfs(graph, nxt, seen)
    return seen

def dfs_iter(graph, start):
    seen, stack = [], [start]
    while stack:
        node = stack.pop()
        if node in seen:
            continue
        seen.append(node)
        stack.extend(reversed(graph[node]))   # reversed ให้ลำดับเหมือนแบบ recursive
    return seen

check("dfs", dfs(graph, "A"), ["A", "B", "D", "C", "E"])
check("dfs_iter", dfs_iter(graph, "A"), ["A", "B", "D", "C", "E"])

# ---------- 4) โจทย์: Number of islands (grid เป็นกราฟ) 🎯 ----------
def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    seen = set()
    def sink(r, c):
        stack = [(r, c)]
        while stack:
            r, c = stack.pop()
            if (r, c) in seen or not (0 <= r < rows and 0 <= c < cols) or grid[r][c] != "1":
                continue
            seen.add((r, c))
            stack += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1" and (r, c) not in seen:
                count += 1
                sink(r, c)
    return count

check("num_islands", num_islands(["11000", "11000", "00100", "00011"]), 3)

# ---------- 5) Dijkstra: เส้นทางสั้นสุดเมื่อขอบมีน้ำหนัก (ห้ามติดลบ) ----------
def dijkstra(weighted, src):
    dist = {src: 0}
    pq = [(0, src)]
    while pq:
        d, node = heapq.heappop(pq)
        if d > dist.get(node, float("inf")):
            continue                                  # ค่าเก่าที่ค้างในคิว
        for nxt, w in weighted.get(node, []):
            nd = d + w
            if nd < dist.get(nxt, float("inf")):
                dist[nxt] = nd
                heapq.heappush(pq, (nd, nxt))
    return dist

roads = {"BKK": [("AYA", 76), ("NMA", 260)], "AYA": [("NMA", 180), ("PSL", 300)], "NMA": [("KKN", 190)], "PSL": [("CNX", 300)]}
check("dijkstra", dijkstra(roads, "BKK"), {"BKK": 0, "AYA": 76, "NMA": 256, "PSL": 376, "KKN": 446, "CNX": 676})

# ---------- 6) Topological sort (Kahn): ลำดับงานที่มีเงื่อนไขก่อนหลัง 🎯 ----------
def topo_sort(deps):
    # deps: งาน → งานที่ต้องทำก่อน
    indeg = {t: 0 for t in deps}
    nxt = defaultdict(list)
    for task, before in deps.items():
        for b in before:
            indeg.setdefault(b, 0)
            nxt[b].append(task)
            indeg[task] += 1
    q = deque(sorted(t for t, d in indeg.items() if d == 0))
    order = []
    while q:
        t = q.popleft()
        order.append(t)
        for n in nxt[t]:
            indeg[n] -= 1
            if indeg[n] == 0:
                q.append(n)
    if len(order) != len(indeg):
        raise ValueError("cycle detected")
    return order

check("topo_sort", topo_sort({"deploy": ["test", "build"], "test": ["build"], "build": ["install"], "install": []}),
      ["install", "build", "test", "deploy"])
try:
    topo_sort({"a": ["b"], "b": ["a"]})
except ValueError as e:
    check("ตรวจวงวน", str(e), "cycle detected")

# ---------- 7) Union-Find: กลุ่มที่เชื่อมถึงกัน ----------
class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
    def find(self, x):
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]     # path compression
            x = self.parent[x]
        return x
    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False
        self.parent[ra] = rb
        return True

uf = UnionFind(5)
for a, b in [(0, 1), (1, 2), (3, 4)]:
    uf.union(a, b)
check("จำนวนกลุ่ม", len({uf.find(i) for i in range(5)}), 2)
check("ขอบที่ทำให้เกิดวง", uf.union(0, 2), False)
