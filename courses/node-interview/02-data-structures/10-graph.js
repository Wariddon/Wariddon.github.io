// =============================================================
// 10 — Graph 🎯: vertices (จุด) + edges (เส้น)
// แบบ: directed/undirected, weighted/unweighted, cyclic/acyclic (DAG)
// เก็บได้ 2 แบบ:
//   Adjacency List   { A: [B, C] }   ← ใช้บ่อย, ประหยัด memory O(V+E)
//   Adjacency Matrix [[0,1],[1,0]]  ← เช็คว่ามีเส้นไหม O(1) แต่ใช้ O(V²)
// =============================================================
const { check } = require('./_assert');
const { MinHeap } = require('./09-heap-priority-queue');

class Graph {
  constructor(directed = false) { this.directed = directed; this.adj = new Map(); }

  addVertex(v) { if (!this.adj.has(v)) this.adj.set(v, []); return this; }

  addEdge(a, b, weight = 1) {
    this.addVertex(a).addVertex(b);
    this.adj.get(a).push({ node: b, weight });
    if (!this.directed) this.adj.get(b).push({ node: a, weight });
    return this;
  }

  neighbors(v) { return (this.adj.get(v) ?? []).map((e) => e.node); }

  // BFS 🎯 — กระจายทีละชั้นด้วย Queue → หา shortest path ใน graph ที่ไม่มี weight
  bfs(start) {
    const visited = new Set([start]);
    const queue = [start];
    const order = [];
    while (queue.length) {
      const v = queue.shift();
      order.push(v);
      for (const n of this.neighbors(v)) {
        if (!visited.has(n)) { visited.add(n); queue.push(n); }
      }
    }
    return order;
  }

  // DFS 🎯 — ลงลึกก่อน ด้วย recursion (หรือ Stack)
  dfs(start, visited = new Set(), order = []) {
    visited.add(start);
    order.push(start);
    for (const n of this.neighbors(start)) if (!visited.has(n)) this.dfs(n, visited, order);
    return order;
  }

  dfsIterative(start) {
    const visited = new Set();
    const stack = [start];
    const order = [];
    while (stack.length) {
      const v = stack.pop();
      if (visited.has(v)) continue;
      visited.add(v);
      order.push(v);
      [...this.neighbors(v)].reverse().forEach((n) => !visited.has(n) && stack.push(n));
    }
    return order;
  }

  shortestPath(start, end) {     // BFS + เก็บ parent ไว้ย้อนเส้นทาง
    const parent = new Map([[start, null]]);
    const queue = [start];
    while (queue.length) {
      const v = queue.shift();
      if (v === end) break;
      for (const n of this.neighbors(v)) if (!parent.has(n)) { parent.set(n, v); queue.push(n); }
    }
    if (!parent.has(end)) return null;
    const path = [];
    for (let v = end; v !== null; v = parent.get(v)) path.unshift(v);
    return path;
  }

  // Dijkstra — shortest path ที่มี weight (ไม่ติดลบ) O((V+E) log V)
  dijkstra(start) {
    const dist = new Map([...this.adj.keys()].map((v) => [v, Infinity]));
    dist.set(start, 0);
    const pq = new MinHeap((a, b) => a.d - b.d);
    pq.push({ v: start, d: 0 });
    while (pq.size) {
      const { v, d } = pq.pop();
      if (d > dist.get(v)) continue; // ข้อมูลเก่า ข้าม
      for (const { node, weight } of this.adj.get(v)) {
        const nd = d + weight;
        if (nd < dist.get(node)) { dist.set(node, nd); pq.push({ v: node, d: nd }); }
      }
    }
    return Object.fromEntries(dist);
  }

  // Topological sort (Kahn's algorithm) — ใช้กับ DAG เช่น ลำดับ build dependency, npm install
  topoSort() {
    const indeg = new Map([...this.adj.keys()].map((v) => [v, 0]));
    for (const edges of this.adj.values()) for (const { node } of edges) indeg.set(node, indeg.get(node) + 1);
    const queue = [...indeg].filter(([, d]) => d === 0).map(([v]) => v);
    const order = [];
    while (queue.length) {
      const v = queue.shift();
      order.push(v);
      for (const n of this.neighbors(v)) {
        indeg.set(n, indeg.get(n) - 1);
        if (indeg.get(n) === 0) queue.push(n);
      }
    }
    if (order.length !== this.adj.size) throw new Error('cycle detected');
    return order;
  }
}

//      A --- B --- E
//      |     |
//      C --- D --- F
console.log('Graph (undirected)');
const g = new Graph();
[['A', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'D'], ['B', 'E'], ['D', 'F']].forEach(([a, b]) => g.addEdge(a, b));
check('BFS from A', g.bfs('A'), ['A', 'B', 'C', 'D', 'E', 'F']);
check('DFS from A', g.dfs('A'), ['A', 'B', 'D', 'C', 'F', 'E']);
check('DFS iterative', g.dfsIterative('A'), ['A', 'B', 'D', 'C', 'F', 'E']);
check('shortestPath A→F', g.shortestPath('A', 'F'), ['A', 'B', 'D', 'F']);

console.log('\nWeighted graph (Dijkstra)');
const w = new Graph();
w.addEdge('BKK', 'AYA', 80).addEdge('BKK', 'CBI', 100).addEdge('AYA', 'KKC', 370).addEdge('CBI', 'KKC', 400).addEdge('AYA', 'CBI', 10);
check('dijkstra from BKK', w.dijkstra('BKK'), { BKK: 0, AYA: 80, CBI: 90, KKC: 450 });

console.log('\nDAG topological sort');
const deps = new Graph(true);
// shared → db → api → web ; shared → web
deps.addEdge('shared', 'db').addEdge('db', 'api').addEdge('api', 'web').addEdge('shared', 'web');
check('build order', deps.topoSort(), ['shared', 'db', 'api', 'web']);

// ---------- โจทย์ Grid = Graph: Number of Islands 🎯 ----------
function numIslands(grid) {
  const rows = grid.length, cols = grid[0].length;
  const g2 = grid.map((r) => [...r]);
  let count = 0;
  const sink = (r, c) => {
    if (r < 0 || c < 0 || r >= rows || c >= cols || g2[r][c] !== '1') return;
    g2[r][c] = '0';
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1);
  };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (g2[r][c] === '1') { count++; sink(r, c); }
  return count;
}
console.log('\nGrid problems');
check('numIslands', numIslands([
  ['1', '1', '0', '0', '0'],
  ['1', '1', '0', '0', '0'],
  ['0', '0', '1', '0', '0'],
  ['0', '0', '0', '1', '1'],
]), 3);

// ตรวจ cycle ใน directed graph (DFS 3 สี) — เช่นเช็ค circular import
function hasCycleDirected(edges) {
  const adj = new Map();
  for (const [a, b] of edges) { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); }
  const state = new Map(); // 1 = กำลังเยี่ยม, 2 = เสร็จแล้ว
  const visit = (v) => {
    if (state.get(v) === 1) return true;
    if (state.get(v) === 2) return false;
    state.set(v, 1);
    for (const n of adj.get(v) ?? []) if (visit(n)) return true;
    state.set(v, 2);
    return false;
  };
  return [...adj.keys()].some(visit);
}
check('hasCycleDirected', [hasCycleDirected([['a', 'b'], ['b', 'c'], ['c', 'a']]), hasCycleDirected([['a', 'b'], ['b', 'c']])], [true, false]);
