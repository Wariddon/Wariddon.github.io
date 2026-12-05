// ES Module
export const VERSION = '1.0';                     // named export
export function shout(s) { return s.toUpperCase() + '!'; }
export default function greet(name) {             // default export (มีได้ไฟล์ละ 1)
  return `Hello, ${name}`;
}
