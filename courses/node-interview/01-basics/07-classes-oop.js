// =============================================================
// 07 — Class & OOP: constructor, private field, static, getter,
//      inheritance (extends/super), prototype
// =============================================================

// 4 เสาหลัก OOP 🎯: Encapsulation, Inheritance, Polymorphism, Abstraction

class BankAccount {
  // private field (# = เข้าถึงจากข้างนอก class ไม่ได้จริง ๆ) → Encapsulation
  #balance = 0;
  static #count = 0;            // private static
  static BANK = 'SCB';          // public static (เรียกผ่านชื่อ class)

  constructor(owner, initial = 0) {
    this.owner = owner;
    this.#balance = initial;
    BankAccount.#count++;
  }

  get balance() { return this.#balance; }   // getter อ่านอย่างเดียว

  deposit(amount) {
    this.#validate(amount);
    this.#balance += amount;
    return this;
  }

  withdraw(amount) {
    this.#validate(amount);
    if (amount > this.#balance) throw new Error('Insufficient funds');
    this.#balance -= amount;
    return this;
  }

  #validate(amount) {                        // private method
    if (!Number.isFinite(amount) || amount <= 0) throw new RangeError('amount must be > 0');
  }

  describe() { return `${this.owner} has ${this.#balance} THB`; }

  static count() { return BankAccount.#count; }
}

const acc = new BankAccount('Wa', 100);
acc.deposit(50).withdraw(30);
console.log(acc.describe(), '| balance getter:', acc.balance, '| bank:', BankAccount.BANK);
// acc.#balance  // ❌ SyntaxError
try { acc.withdraw(9999); } catch (e) { console.log('error:', e.message); }

// ---------- Inheritance ----------
class SavingsAccount extends BankAccount {
  constructor(owner, initial, rate) {
    super(owner, initial); // ต้องเรียก super ก่อนใช้ this
    this.rate = rate;
  }
  addInterest() { return this.deposit(this.balance * this.rate); }
  // Polymorphism: override method ของแม่
  describe() { return `[Savings ${this.rate * 100}%] ` + super.describe(); }
}

const sav = new SavingsAccount('Wa', 1000, 0.02);
sav.addInterest();
console.log(sav.describe());
console.log('instanceof:', sav instanceof SavingsAccount, sav instanceof BankAccount);
console.log('total accounts created:', BankAccount.count());

// Polymorphism: เรียก method ชื่อเดียวกัน แต่ทำงานต่างกันตามชนิด object
for (const a of [acc, sav]) console.log('poly ->', a.describe());

// ---------- Abstraction (JS ไม่มี abstract จริง ทำแบบนี้แทน) ----------
class Notifier {
  constructor() {
    if (new.target === Notifier) throw new Error('Notifier is abstract');
  }
  send() { throw new Error('send() must be implemented'); }
  notify(msg) { return `${this.constructor.name}: ${this.send(msg)}`; }
}
class LineNotifier extends Notifier { send(m) { return `LINE push "${m}"`; } }
class SmsNotifier extends Notifier { send(m) { return `SMS "${m}"`; } }
[new LineNotifier(), new SmsNotifier()].forEach((n) => console.log(n.notify('OTP 1234')));
try { new Notifier(); } catch (e) { console.log('abstract:', e.message); }

// ---------- 🎯 class คือ syntax sugar ของ prototype ----------
function OldStyle(name) { this.name = name; }
OldStyle.prototype.hello = function () { return 'hello ' + this.name; };
const o = new OldStyle('proto');
console.log(o.hello(), '| o.__proto__ === OldStyle.prototype:', Object.getPrototypeOf(o) === OldStyle.prototype);
console.log('typeof class =', typeof BankAccount); // 'function'

// prototype chain: sav → SavingsAccount.prototype → BankAccount.prototype → Object.prototype → null
let p = sav, chain = [];
while ((p = Object.getPrototypeOf(p))) chain.push(p.constructor.name);
console.log('prototype chain:', chain.join(' → '), '→ null');

// ---------- Composition over inheritance (แนวคิดที่ interviewer ชอบ) ----------
const canFly = (o) => ({ ...o, fly: () => `${o.name} flies` });
const canSwim = (o) => ({ ...o, swim: () => `${o.name} swims` });
const duck = canSwim(canFly({ name: 'Duck' }));
console.log(duck.fly(), '&', duck.swim());

// ---------- Singleton pattern (เช่น DB connection, config) ----------
class Config {
  static #instance;
  static get() { return (Config.#instance ??= new Config()); }
  env = process.env.NODE_ENV ?? 'development';
}
console.log('singleton same instance?', Config.get() === Config.get());
