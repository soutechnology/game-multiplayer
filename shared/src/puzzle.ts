/**
 * Bài toán nhỏ mà máy chủ ra trước khi cho tạo tài khoản. Máy của người chơi tự giải, không ai phải bấm gì.
 * Tệp này không dùng thư viện nào, để luồng giải bài tải về chỉ vài trăm byte.
 */
export interface SignupPuzzle { seed: string; bits: number; until: number; mac: string }
export interface SignupProof extends SignupPuzzle { answer: number }


const K = new Uint32Array(64);
const START = new Uint32Array(8);
// Hằng số của SHA-256 là phần lẻ của căn bậc hai và căn bậc ba các số nguyên tố đầu tiên.
for (let n = 2, found = 0; found < 64; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) prime = false;
  if (!prime) continue;
  if (found < 8) START[found] = (Math.sqrt(n) % 1) * 2 ** 32;
  K[found++] = (Math.cbrt(n) % 1) * 2 ** 32;
}
const words = new Uint32Array(64);

/** 32 bit đầu của SHA-256 cho một chuỗi ASCII ngắn hơn 56 ký tự. Tự viết vì crypto.subtle không có khi mở game qua HTTP trong mạng nhà. */
export function hashHead(text: string): number {
  words.fill(0, 0, 16);
  for (let i = 0; i < text.length; i++) words[i >> 2]! |= text.charCodeAt(i) << (24 - (i & 3) * 8);
  words[text.length >> 2]! |= 0x80 << (24 - (text.length & 3) * 8);
  words[15] = text.length * 8;
  for (let i = 16; i < 64; i++) {
    const a = words[i - 15]!, b = words[i - 2]!;
    words[i] = words[i - 16]! + words[i - 7]! + (((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3)) + (((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10));
  }
  let [a, b, c, d, e, f, g, h] = START as unknown as [number, number, number, number, number, number, number, number];
  for (let i = 0; i < 64; i++) {
    const t1 = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i]! + words[i]!) | 0;
    const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  return (START[0]! + a) >>> 0;
}

export const solves = ({ seed, bits }: Pick<SignupPuzzle, "seed" | "bits">, answer: number): boolean => Math.clz32(hashHead(`${seed}:${answer}`)) >= bits;

export function solve(puzzle: SignupPuzzle): SignupProof {
  for (let answer = 0; ; answer++) if (solves(puzzle, answer)) return { ...puzzle, answer };
}
