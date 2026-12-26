import { z } from "zod";
import { FACTIONS } from "./constants.ts";
import { LEADERS, ORIGINS } from "./balance.ts";

const newPassword = z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(200, "Mật khẩu dài tối đa 200 ký tự.");
const anyPassword = z.string().min(1, "Bạn điền mật khẩu hiện tại nhé.").max(200);

/** Lời giải bài toán nhỏ mà máy chủ ra trước khi cho tạo tài khoản. Máy của người chơi tự giải, không ai phải bấm gì. */
export const SignupProof = z.object({
  seed: z.string().max(40), bits: z.number().int().min(0).max(32), until: z.number().int(), mac: z.string().max(60),
  answer: z.number().int().min(0),
});
export type SignupProof = z.infer<typeof SignupProof>;
export type SignupPuzzle = Omit<SignupProof, "answer">;

export const RegisterBody = z.object({
  name: z.string().trim().min(3, "Tên cần ít nhất 3 ký tự.").max(20, "Tên dài tối đa 20 ký tự.")
    .regex(/^[\p{L}\p{M}\p{N}_ ]+$/u, "Tên chỉ gồm chữ, số, dấu cách và gạch dưới."),
  password: newPassword,
  faction: z.enum(FACTIONS),
  origin: z.enum(ORIGINS).default("hai_luom"),
  leader: z.enum(LEADERS).default("kieu_thanh_moc"),
  proof: SignupProof.optional(),
});
export const LoginBody = z.object({ name: z.string().trim().min(1).max(20), password: z.string().min(1).max(200) });
export const PasswordBody = z.object({ old: anyPassword, password: newPassword });
export const RecoveryBody = z.object({ password: anyPassword });
export const RecoverBody = z.object({
  name: z.string().trim().min(1, "Bạn điền tên trong game nhé.").max(20),
  code: z.string().max(60).transform(plainCode).refine((c) => c.length === CODE.length, "Mã khôi phục gồm 16 chữ và số, xem lại mã bạn đã lưu nhé."),
  password: newPassword,
});

export interface AuthResult { token: string }
/** Mã chỉ hiện đúng một lần, máy chủ không giữ bản đọc được. */
export interface RecoveryResult { code: string }

/** Mã khôi phục: bỏ I, L, O, U cho khỏi đọc nhầm khi chép tay. */
export const CODE = { alphabet: "0123456789ABCDEFGHJKMNPQRSTVWXYZ", length: 16 } as const;
export const showCode = (code: string) => code.replace(/(.{4})(?=.)/g, "$1-");
/** Gõ chữ thường, thiếu gạch hay nhầm O với 0 đều được. */
export function plainCode(typed: string): string {
  return typed.toUpperCase().replace(/[\s-]/g, "").replaceAll("O", "0").replace(/[IL]/g, "1");
}

export const FEEDBACK = { kinds: ["loi", "gop_y"], minLength: 10, maxLength: 1_000, perDay: 20 } as const;
export type FeedbackKind = (typeof FEEDBACK.kinds)[number];
export const FEEDBACK_NAME: Record<FeedbackKind, string> = { loi: "Báo lỗi", gop_y: "Góp ý" };

// ---------------------------------------------------------------- Bài toán lúc đăng ký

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
