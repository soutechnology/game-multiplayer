import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** Mã đăng nhập đổi mỗi 30 giây theo chuẩn RFC 6238, đúng loại mà Google Authenticator và các ứng dụng tương tự dùng. */
const STEP_MS = 30_000;
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export const newSecret = (): Buffer => randomBytes(20);

export function codeAt(secret: Buffer, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", secret).update(counter).digest();
  const value = mac.readUInt32BE(mac.at(-1)! & 15) & 0x7fffffff;
  return String(value % 1_000_000).padStart(6, "0");
}
export const stepAt = (now: number): number => Math.floor(now / STEP_MS);

/** Trả về mốc của mã nếu đúng, null nếu sai. Cho lệch một mốc vì đồng hồ điện thoại có thể nhanh hoặc chậm. */
export function matchStep(secret: Buffer, code: string, now: number): number | null {
  const given = Buffer.from(code);
  for (const step of [stepAt(now), stepAt(now) - 1, stepAt(now) + 1]) {
    const expected = Buffer.from(codeAt(secret, step));
    if (given.length === expected.length && timingSafeEqual(given, expected)) return step;
  }
  return null;
}

export function base32(bytes: Buffer): string {
  const bits = [...bytes].map((b) => b.toString(2).padStart(8, "0")).join("");
  return (bits.match(/.{1,5}/g) ?? []).map((chunk) => ALPHABET[parseInt(chunk.padEnd(5, "0"), 2)]).join("");
}
