import { z } from "zod";
import { FACTIONS, type Faction } from "./constants.ts";
import { LEADERS, ORIGINS } from "./balance.ts";

const newPassword = z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự.").max(200, "Mật khẩu dài tối đa 200 ký tự.");
const anyPassword = z.string().min(1, "Bạn điền mật khẩu hiện tại nhé.").max(200);

const SignupProof = z.object({
  seed: z.string().max(40), bits: z.number().int().min(0).max(32), until: z.number().int(), mac: z.string().max(60),
  answer: z.number().int().min(0),
});

const person = { origin: z.enum(ORIGINS).default("hai_luom"), leader: z.enum(LEADERS).default("kieu_thanh_moc") };

/** Tên mới chỉ nhận chữ không dấu và số. Tài khoản cũ có tên khác vẫn đăng nhập được. */
export const NAME_PLAIN = /^[A-Za-z0-9]*$/;
export const NAME_RULE = "Tên chỉ gồm chữ không dấu và số, không có dấu cách hay ký tự đặc biệt.";

/** Tên công khai của nhân vật. Dùng chung ở Cài đặt và máy chủ. */
export const Nickname = z.string().transform((s) => s.normalize("NFC").trim().replace(/ +/g, " "))
  .pipe(z.string().min(3, "Biệt danh cần ít nhất 3 ký tự.").max(20, "Biệt danh dài tối đa 20 ký tự.")
    .regex(/^[\p{L}\p{N}]+(?: [\p{L}\p{N}]+)*$/u, "Chỉ dùng chữ, số và khoảng trắng."));

export const TERMS_VERSION = "vn-1";
export const RegisterBody = z.object({
  terms: z.literal(TERMS_VERSION, { error: "Hãy đọc và đồng ý với điều khoản hiện hành trước khi ghi danh." }),
  privacy: z.literal(true, { error: "Hãy xác nhận chính sách dữ liệu trước khi ghi danh." }),
  name: z.string().trim().min(3, "Tên cần ít nhất 3 ký tự.").max(20, "Tên dài tối đa 20 ký tự.").regex(NAME_PLAIN, NAME_RULE),
  password: newPassword,
  proof: SignupProof.optional(),
  /** Chỉ cần khi máy chủ đang bật chơi thử kín. */
  invite: z.string().max(40).optional(),
  /** Bỏ trống thì chỉ tạo tài khoản, người chơi chọn phe sau bằng StartBody. Có thì dựng trại luôn. */
  faction: z.enum(FACTIONS).optional(),
  ...person,
});
/** Thế giới 1 gửi sang thế giới mới một tài khoản đã có sẵn, tên có thể được đặt từ trước khi siết quy tắc. */
export const MovedBody = RegisterBody.omit({ terms: true, privacy: true }).extend({ name: z.string().trim().min(1).max(20) }).transform((data) => ({ ...data, terms: null, privacy: null }));
/** Chọn phe và dựng trại cho tài khoản vừa tạo. */
/** world: thế giới người chơi chọn để dựng trại, bỏ trống thì vào thế giới mới nhất còn chỗ. */
export const StartBody = z.object({ faction: z.enum(FACTIONS), world: z.number().int().min(1).max(999).optional(), ...person });
export const LoginBody = z.object({ name: z.string().trim().min(1).max(20), password: z.string().min(1).max(200), invite: z.string().max(40).optional() });
export const PasswordBody = z.object({ old: anyPassword, password: newPassword });
export const RecoveryBody = z.object({ password: anyPassword });
export const RecoverBody = z.object({
  name: z.string().trim().min(1, "Bạn điền tên đăng nhập nhé.").max(20),
  code: z.string().max(60).transform(plainCode).refine((c) => c.length === CODE.length, "Mã khôi phục gồm 16 chữ và số, xem lại mã bạn đã lưu nhé."),
  password: newPassword,
});

/** choosing: tài khoản chưa chọn phe, chưa có trại. */
export interface AuthResult { token: string; choosing?: true }
export const NAME_TAKEN = "Tên này đã có người dùng. Bạn chọn tên khác nhé.";
/** Mã đóng đường nối khi tài khoản chưa chọn phe, để trang mở lại bước chọn phe. */
export const CHOOSING = 4403;
/** Mã đóng kết nối khi máy chủ không hiểu tin vừa nhận. Máy người chơi phải bỏ tin đó, không gửi lại. */
export const BAD_MESSAGE = 4400;
/** closed: phe tạm khóa vì đang đông hơn các phe khác. */
export interface FactionsResult { name: string; closed: Faction[] }
/** Một thế giới trên màn chọn. day là 0 khi chưa tới giờ mở. up: false khi đang khởi động lại, lúc đó chưa chọn được. */
export interface ServerRow { world: number; day: number; up: boolean; closed: Faction[] }
export interface ServerList { servers: ServerRow[] }
/** Mỗi cụm chừng này thế giới, theo thứ tự mở. */
export const CLUSTER_SIZE = 5;
/** Thế giới mở chưa quá chừng này ngày thì gắn nhãn mới. */
export const NEW_SERVER_DAYS = 7;
/** Chia thế giới thành cụm: cụm mới đứng trên, trong cụm thế giới mới đứng trên. */
export function clusters<T extends { world: number }>(servers: readonly T[]): { cluster: number; servers: T[] }[] {
  const found = new Map<number, T[]>();
  for (const server of [...servers].sort((a, b) => b.world - a.world)) {
    const cluster = Math.ceil(server.world / CLUSTER_SIZE);
    found.set(cluster, [...(found.get(cluster) ?? []), server]);
  }
  return [...found].map(([cluster, list]) => ({ cluster, servers: list }));
}

/** Mã chỉ hiện đúng một lần, máy chủ không giữ bản đọc được. */
export interface RecoveryResult { code: string }

/** Mã khôi phục: bỏ I, L, O, U cho khỏi đọc nhầm khi chép tay. */
export const CODE = { alphabet: "0123456789ABCDEFGHJKMNPQRSTVWXYZ", length: 16 } as const;
export const showCode = (code: string) => code.replace(/(.{4})(?=.)/g, "$1-");
/** Gõ chữ thường, thiếu gạch hay nhầm O với 0 đều được. */
export function plainCode(typed: string): string {
  return typed.toUpperCase().replace(/[\s-]/g, "").replaceAll("O", "0").replace(/[IL]/g, "1");
}

export const FEEDBACK = { kinds: ["loi", "gop_y"], minLength: 10, maxLength: 1_000, perDay: 20, history: 20 } as const;
export type FeedbackKind = (typeof FEEDBACK.kinds)[number];
/** Bản riêng cho người gửi, không kèm tên quản trị viên hay thông tin thiết bị. */
export interface MyFeedback {
  id: string; kind: FeedbackKind; text: string; at: number; closedAt: number | null; reply: string;
}
export const FEEDBACK_NAME: Record<FeedbackKind, string> = { loi: "Báo lỗi", gop_y: "Góp ý" };
