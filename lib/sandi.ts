// Hash kata sandi dengan scrypt bawaan Node. Dipisah dari lib/auth.ts
// (server-only) supaya prisma/seed.ts bisa memakainya lewat tsx.
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const PANJANG_KUNCI = 64;

function scryptAsync(sandi: string, salt: Buffer): Promise<Buffer> {
  return new Promise((selesai, gagal) => {
    scrypt(sandi.normalize("NFKC"), salt, PANJANG_KUNCI, (galat, kunci) =>
      galat ? gagal(galat) : selesai(kunci),
    );
  });
}

/** Menghasilkan "scrypt$<salt hex>$<hash hex>" dengan salt acak 16 byte. */
export async function hashSandi(sandi: string): Promise<string> {
  const salt = randomBytes(16);
  const kunci = await scryptAsync(sandi, salt);
  return `scrypt$${salt.toString("hex")}$${kunci.toString("hex")}`;
}

/** Membandingkan sandi dengan hash tersimpan dalam waktu konstan. */
export async function cocokSandi(sandi: string, tersimpan: string): Promise<boolean> {
  const [algoritma, saltHex, hashHex] = tersimpan.split("$");
  if (algoritma !== "scrypt" || !saltHex || !hashHex) return false;
  const harapan = Buffer.from(hashHex, "hex");
  if (harapan.length !== PANJANG_KUNCI) return false;
  const kunci = await scryptAsync(sandi, Buffer.from(saltHex, "hex"));
  return timingSafeEqual(kunci, harapan);
}
