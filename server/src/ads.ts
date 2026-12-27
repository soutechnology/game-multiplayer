import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Chỗ nối với mạng quảng cáo. Máy chủ chỉ cộng thưởng khi chính mạng quảng cáo gọi về báo đã xem xong,
 * và lời báo đó qua được phép kiểm chữ ký của mạng. Máy người chơi không tự báo được.
 */
export interface AdProof {
  /** Mã người chơi mà client gửi kèm lúc mở quảng cáo, dạng "<số thế giới>.<mã người chơi>". */
  ref: string;
  /** Mã lượt xem của mạng quảng cáo, mỗi lượt chỉ trả thưởng một lần. */
  tx: string;
}
/** Nhận các tham số của lời gọi về, trả null khi chữ ký sai hoặc thiếu. */
export type AdVerifier = (query: Record<string, string>) => AdProof | null | Promise<AdProof | null>;
export type AdVerifiers = Partial<Record<string, AdVerifier>>;

/** Kiểu ký chung: sig = HMAC-SHA256("<ref>|<tx>") bằng khóa bí mật hai bên cùng giữ, viết dạng hex. */
export const signAd = (secret: string, ref: string, tx: string): string => createHmac("sha256", secret).update(`${ref}|${tx}`).digest("hex");

export const hmacVerifier = (secret: string): AdVerifier => ({ ref, tx, sig }) => {
  if (!ref || !tx || !sig || tx.length > 200) return null;
  const want = Buffer.from(signAd(secret, ref, tx));
  const got = Buffer.from(sig);
  return got.length === want.length && timingSafeEqual(got, want) ? { ref, tx } : null;
};

/**
 * Chưa có tài khoản mạng quảng cáo nào nên mặc định không có mạng nào. Đặt AD_CALLBACK_SECRET (từ 32 ký tự)
 * thì mở mạng "chung" cho nhà cung cấp ký theo kiểu trên. Mạng ký kiểu khác thì thêm một phép kiểm ở đây.
 */
export function adVerifiers(secret = process.env.AD_CALLBACK_SECRET): AdVerifiers {
  if (!secret) return {};
  if (secret.length < 32) throw new Error("AD_CALLBACK_SECRET phải dài ít nhất 32 ký tự.");
  return { chung: hmacVerifier(secret) };
}
