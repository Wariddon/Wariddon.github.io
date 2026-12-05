// =============================================================
// 11 — Trie (Prefix Tree): ค้นหาด้วย prefix เร็ว O(L) (L = ความยาวคำ)
// ใช้: autocomplete, spell check, routing (เช่น router ของ web framework), IP lookup
//          (root)
//         /     \
//        c       d
//        |       |
//        a       o
//       / \      |
//      t*  r*    g*
// =============================================================
const { check } = require('./_assert');

class Trie {
  root = { children: new Map(), end: false };

  insert(word) {
    let node = this.root;
    for (const ch of word) {
      if (!node.children.has(ch)) node.children.set(ch, { children: new Map(), end: false });
      node = node.children.get(ch);
    }
    node.end = true;
    return this;
  }

  #walk(prefix) {
    let node = this.root;
    for (const ch of prefix) { node = node.children.get(ch); if (!node) return null; }
    return node;
  }

  has(word) { return this.#walk(word)?.end === true; }
  startsWith(prefix) { return this.#walk(prefix) !== null; }

  autocomplete(prefix, limit = 10) {
    const start = this.#walk(prefix);
    const out = [];
    const dfs = (node, path) => {
      if (out.length >= limit) return;
      if (node.end) out.push(path);
      for (const [ch, child] of [...node.children].sort()) dfs(child, path + ch);
    };
    if (start) dfs(start, prefix);
    return out;
  }
}

const trie = new Trie();
['car', 'cart', 'care', 'cat', 'dog', 'do', 'node', 'nuxt', 'next'].forEach((w) => trie.insert(w));
check('has', [trie.has('car'), trie.has('ca'), trie.has('do')], [true, false, true]);
check('startsWith', [trie.startsWith('ca'), trie.startsWith('x')], [true, false]);
check('autocomplete "car"', trie.autocomplete('car'), ['car', 'care', 'cart']);
check('autocomplete "n"', trie.autocomplete('n'), ['next', 'node', 'nuxt']);
check('ใช้กับภาษาไทยได้', new Trie().insert('สวัสดี').insert('สวัสดิการ').autocomplete('สวัสด'), ['สวัสดิการ', 'สวัสดี']);
