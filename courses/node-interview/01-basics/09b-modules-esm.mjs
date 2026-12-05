// =============================================================
// 09b — ES Modules (.mjs หรือ package.json "type": "module")
// รัน: node 01-basics/09b-modules-esm.mjs
// =============================================================
import greet, { shout, VERSION } from './_lib/greet.mjs'; // default + named
import * as G from './_lib/greet.mjs';                    // namespace import
import { readFile } from 'node:fs/promises';
import math from './_lib/math.js';                         // import CJS จาก ESM ได้ (ได้ module.exports เป็น default)

console.log(greet('Wa'), shout('esm'), VERSION, Object.keys(G));
console.log('CJS from ESM:', math.add(1, 2));

// top-level await (ใช้ได้เฉพาะ ESM)
const src = await readFile(new URL(import.meta.url), 'utf8');
console.log('top-level await read', src.length, 'chars');

// แทน __dirname / __filename
console.log('import.meta.dirname :', import.meta.dirname?.split(/[\\/]/).pop());
console.log('import.meta.filename:', import.meta.filename?.split(/[\\/]/).pop());

// re-export (ทำ barrel file index.js)
//   export { default as greet } from './greet.mjs';
//   export * from './utils.mjs';
