import { randomBytes } from "node:crypto";
import { decoy, hashPassword, hashToken, verifyPassword } from "./auth.ts";
import type { Db } from "./db.ts";
import { base32, matchStep, newSecret } from "./totp.ts";

const SESSION_HOURS = 12;

export interface Admin { id: string; name: string }
export interface NewAdmin { name: string; password: string; key: string; uri: string }

/** Tài khoản đứng tên khi đăng nhập bằng mật khẩu đặt sẵn trong ADMIN_PASSWORD. */
export const PASSWORD_ADMIN = "chu-may-chu";

/** Tạo quản trị viên, hoặc cấp lại mật khẩu và khóa xác thực nếu tên đã có. Mọi phiên cũ của tên đó bị đăng xuất. */
export async function issueAdmin(db: Db, name: string): Promise<NewAdmin> {
  const password = randomBytes(12).toString("base64url");
  const totp_secret = newSecret();
  const fresh = { name, password_hash: await hashPassword(password), totp_secret, totp_step: "0" };
  await db.transaction().execute(async (tx) => {
    const old = await tx.selectFrom("admins").select("id").where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();
    if (!old) return void await tx.insertInto("admins").values(fresh).execute();
    await tx.updateTable("admins").set(fresh).where("id", "=", old.id).execute();
    await tx.deleteFrom("admin_sessions").where("admin_id", "=", old.id).execute();
  });
  const key = base32(totp_secret);
  return { name, password, key, uri: `otpauth://totp/${encodeURIComponent(`Ky Nguyen Ba Chu:${name}`)}?secret=${key}&issuer=${encodeURIComponent("Ky Nguyen Ba Chu")}` };
}

export async function adminLogin(db: Db, name: string, password: string, code: string, now = Date.now()): Promise<{ token: string; name: string } | null> {
  const admin = await db.selectFrom("admins").selectAll().where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();
  const known = await verifyPassword(password, admin?.password_hash || (await decoy));
  // Tài khoản không có khóa xác thực thì không đăng nhập được bằng mã.
  const step = admin && known && admin.totp_secret.length ? matchStep(admin.totp_secret, code, now) : null;
  if (!admin || step === null) return null;
  // Đổi mốc ngay trong câu lệnh so sánh, nên hai người gửi cùng một mã thì chỉ một người vào được.
  const claimed = await db.updateTable("admins").set({ totp_step: String(step) })
    .where("id", "=", admin.id).where("totp_step", "<", String(step)).returning("id").executeTakeFirst();
  if (!claimed) return null;
  return openSession(db, admin, now);
}

export async function passwordLogin(db: Db, password: string, now = Date.now()): Promise<{ token: string; name: string } | null> {
  const admin = await db.selectFrom("admins").selectAll().where("name", "=", PASSWORD_ADMIN).executeTakeFirstOrThrow();
  return (await verifyPassword(password, admin.password_hash)) ? openSession(db, admin, now) : null;
}

/**
 * Gọi lúc bật máy chủ, để tài khoản khớp với ADMIN_PASSWORD đang đặt. Đổi hoặc bỏ mật khẩu thì mọi phiên cũ bị đăng xuất.
 * password: null khi không đặt.
 */
export async function syncPasswordAdmin(db: Db, password: string | null): Promise<void> {
  const old = await db.selectFrom("admins").select(["id", "password_hash"]).where("name", "=", PASSWORD_ADMIN).executeTakeFirst();
  if (!old && !password) return;
  if (old && password && old.password_hash && await verifyPassword(password, old.password_hash)) return;
  const fresh = { password_hash: password ? await hashPassword(password) : "", totp_secret: Buffer.alloc(0) };
  if (!old) return void await db.insertInto("admins").values({ name: PASSWORD_ADMIN, ...fresh }).execute();
  await db.updateTable("admins").set(fresh).where("id", "=", old.id).execute();
  await db.deleteFrom("admin_sessions").where("admin_id", "=", old.id).execute();
}

async function openSession(db: Db, admin: Admin, now: number): Promise<{ token: string; name: string }> {
  await db.deleteFrom("admin_sessions").where("expires_at", "<", new Date(now)).execute();
  const token = randomBytes(32).toString("base64url");
  await db.insertInto("admin_sessions").values({ token_hash: hashToken(token), admin_id: admin.id, expires_at: new Date(now + SESSION_HOURS * 3_600_000) }).execute();
  return { token, name: admin.name };
}

export async function findAdmin(db: Db, token: string): Promise<Admin | null> {
  return await db.selectFrom("admin_sessions").innerJoin("admins", "admins.id", "admin_id").select(["admins.id", "admins.name"])
    .where("token_hash", "=", hashToken(token)).where("expires_at", ">", new Date()).executeTakeFirst() ?? null;
}

/** Chép tên quản trị viên sang thế giới phụ. Không chép mật khẩu, vì chỉ đăng nhập được ở thế giới 1. */
export async function knowAdmin(db: Db, { id, name }: Admin): Promise<void> {
  await db.insertInto("admins").values({ id, name, password_hash: "", totp_secret: Buffer.alloc(0) }).onConflict((oc) => oc.doNothing()).execute();
}

export async function adminLogout(db: Db, token: string): Promise<void> {
  await db.deleteFrom("admin_sessions").where("token_hash", "=", hashToken(token)).execute();
}
