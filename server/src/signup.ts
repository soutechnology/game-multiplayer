import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIPv6 } from "node:net";
import { solves, type SignupProof, type SignupPuzzle } from "@game/shared";
import { CommandError } from "./errors.ts";

const HOUR = 3_600_000;
const PUZZLE_MS = 10 * 60_000;
/**
 * Người thật chỉ thấy nút bấm chậm hơn một chút. Mạng nào tạo càng nhiều tài khoản thì bài càng khó, quá nhiều thì phải đợi.
 * Quán net và mạng di động có nhiều người chung một địa chỉ, nên mức chặn để rộng.
 */
export const SIGNUP = { bits: 15, maxBits: 20, free: 5, perStep: 3, perHour: 30, perDay: 150 } as const;

/** Chặn máy tạo tài khoản hàng loạt mà không cần dịch vụ ngoài và không bắt ai chọn hình. Đếm trong bộ nhớ, khởi động lại thì đếm từ đầu. */
export class SignupGuard {
  private readonly secret = randomBytes(32);
  private readonly used = new Map<string, number>();
  private readonly made = new Map<string, number[]>();

  puzzle(ip: string, now = Date.now()): SignupPuzzle {
    const bits = Math.min(SIGNUP.maxBits, SIGNUP.bits + Math.ceil(Math.max(0, this.count(ip, 24 * HOUR, now) - SIGNUP.free) / SIGNUP.perStep));
    const open = { seed: randomBytes(16).toString("base64url"), bits, until: now + PUZZLE_MS };
    return { ...open, mac: this.sign(open, ip).toString("base64url") };
  }

  /** Kiểm lời giải rồi mới chạy `create`. Tạo không thành, ví dụ trùng tên, thì lời giải vẫn dùng lại được. */
  async pass<T>(ip: string, proof: SignupProof | undefined, create: () => Promise<T>, now = Date.now()): Promise<T> {
    if (this.count(ip, HOUR, now) >= SIGNUP.perHour || this.count(ip, 24 * HOUR, now) >= SIGNUP.perDay) {
      throw new CommandError("Mạng bạn đang dùng vừa tạo quá nhiều tài khoản. Bạn đợi một lúc, hoặc đổi sang mạng khác rồi thử lại nhé.");
    }
    if (!proof || proof.until < now || this.used.has(proof.seed) || !this.genuine(proof, ip) || !solves(proof, proof.answer)) {
      throw new CommandError("Chưa kiểm tra xong máy của bạn. Bạn tải lại trang rồi thử lại nhé.");
    }
    this.used.set(proof.seed, proof.until);
    const key = networkOf(ip);
    // Tính chỗ trước khi tạo, để gửi nhiều lượt cùng lúc cũng không lọt quá mức.
    this.made.set(key, [...(this.made.get(key) ?? []), now]);
    try {
      return await create();
    } catch (error) {
      this.used.delete(proof.seed);
      const made = this.made.get(key) ?? [];
      const mine = made.indexOf(now);
      this.made.set(key, made.filter((_, i) => i !== mine));
      throw error;
    }
  }

  prune(now = Date.now()): void {
    for (const [seed, until] of this.used) if (until < now) this.used.delete(seed);
    for (const [key, made] of this.made) if (made.every((at) => at < now - 24 * HOUR)) this.made.delete(key);
  }

  private count(ip: string, span: number, now: number): number {
    return (this.made.get(networkOf(ip)) ?? []).filter((at) => at > now - span).length;
  }

  private sign({ seed, bits, until }: Omit<SignupPuzzle, "mac">, ip: string): Buffer {
    return createHmac("sha256", this.secret).update(`${seed}.${bits}.${until}.${networkOf(ip)}`).digest();
  }

  private genuine(proof: SignupProof, ip: string): boolean {
    const given = Buffer.from(proof.mac, "base64url");
    const real = this.sign(proof, ip);
    return given.length === real.length && timingSafeEqual(given, real);
  }
}

/** Một nhà dùng IPv6 có cả dải /64 địa chỉ, nên đếm theo dải. */
export function networkOf(ip: string): string {
  if (!isIPv6(ip)) return ip;
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip);
  if (v4) return v4[1]!;
  const [head = "", tail] = ip.split("%")[0]!.split("::") as [string, string | undefined];
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const full = tail === undefined ? left : [...left, ...Array<string>(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right];
  return full.slice(0, 4).map((part) => parseInt(part, 16).toString(16)).join(":");
}
