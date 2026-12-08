// บทที่ 9: Post-Quantum Cryptography ของจริงใน Node.js 24 (OpenSSL 3.5+)
// ML-KEM (FIPS 203) ตกลงกุญแจ · ML-DSA (FIPS 204) และ SLH-DSA (FIPS 205) ลายเซ็น
// รัน: node 08_pqc.mjs
import crypto from "node:crypto";

const len = (k, t) => k.export({ type: t, format: "der" }).length;
console.log("Node", process.versions.node, "OpenSSL", process.versions.openssl);

// 1) ML-KEM-768: ไม่ "เข้ารหัสข้อความ" แต่ห่อ shared secret 32 ไบต์ให้อีกฝั่ง
const bob = crypto.generateKeyPairSync("ml-kem-768");
const { sharedKey: aliceSecret, ciphertext } = crypto.encapsulate(bob.publicKey);
const bobSecret = crypto.decapsulate(bob.privateKey, ciphertext);
console.log("\nML-KEM-768 shared secret ตรงกัน:", aliceSecret.equals(bobSecret), "| ciphertext", ciphertext.length, "ไบต์");

// 2) Hybrid แบบที่ TLS ใช้จริง (X25519MLKEM768): รวมสอง secret ด้วย KDF
//    ต้องพังทั้งคู่ถึงจะพัง: X25519 กันกรณี ML-KEM มีจุดอ่อนที่ยังไม่มีใครเจอ, ML-KEM กัน quantum
const a = crypto.generateKeyPairSync("x25519"), b = crypto.generateKeyPairSync("x25519");
const ecdh = crypto.diffieHellman({ privateKey: a.privateKey, publicKey: b.publicKey });
const hybrid = Buffer.from(crypto.hkdfSync("sha256", Buffer.concat([aliceSecret, ecdh]), Buffer.alloc(0), "demo hybrid", 32));
console.log("hybrid key (ML-KEM ‖ X25519 → HKDF):", hybrid.toString("hex").slice(0, 16) + "…");

// 3) ใช้ key นั้นเข้ารหัสข้อมูลจริงด้วย AES-256-GCM
const iv = crypto.randomBytes(12);
const c = crypto.createCipheriv("aes-256-gcm", hybrid, iv);
const ct = Buffer.concat([c.update("สวัสดียุคหลังควอนตัม"), c.final()]);
const tag = c.getAuthTag();
const dc = crypto.createDecipheriv("aes-256-gcm", hybrid, iv).setAuthTag(tag);
console.log("AES-GCM ถอดได้:", Buffer.concat([dc.update(ct), dc.final()]).toString());

// 4) ลายเซ็น: เทียบขนาดและเวลา
const msg = Buffer.from("release v1.2.3 sha256=…");
const rows = [];
function bench(name, type, opts, algo) {
  const kp = crypto.generateKeyPairSync(type, opts);
  let t = performance.now();
  const sig = crypto.sign(algo, msg, kp.privateKey);
  const signMs = performance.now() - t;
  t = performance.now();
  const ok = crypto.verify(algo, msg, kp.publicKey, sig);
  rows.push({ name, publicKey: len(kp.publicKey, "spki"), signature: sig.length, sign_ms: +signMs.toFixed(2), verify_ms: +(performance.now() - t).toFixed(2), ok });
}
bench("RSA-2048 (PKCS#1 v1.5)", "rsa", { modulusLength: 2048 }, "sha256");
bench("ECDSA P-256", "ec", { namedCurve: "P-256" }, "sha256");
bench("Ed25519", "ed25519", {}, null);
bench("ML-DSA-65", "ml-dsa-65", {}, null);
bench("SLH-DSA-SHA2-128s", "slh-dsa-sha2-128s", {}, null);
console.log();
console.table(rows);
console.log("ขนาด public key (DER) ML-KEM-768:", len(bob.publicKey, "spki"), "ไบต์ เทียบ X25519:", len(a.publicKey, "spki"));
