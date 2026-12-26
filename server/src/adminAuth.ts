import { randomBytes } from "node:crypto";
import { decoy, hashPassword, hashToken, verifyPassword } from "./auth.ts";
import type { Db } from "./db.ts";
import { base32, matchStep, newSecret } from "./totp.ts";

const SESSION_HOURS = 12;

export interface Admin { id: string; name: string }
export interface NewAdmin { name: string; password: string; key: string; uri: string }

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
  const known = await verifyPassword(password, admin?.password_hash ?? (await decoy));
  const step = admin && known ? matchStep(admin.totp_secret, code, now) : null;
  if (!admin || step === null) return null;
  // Đổi mốc ngay trong câu lệnh so sánh, nên hai người gửi cùng một mã thì chỉ một người vào được.
  const claimed = await db.updateTable("admins").set({ totp_step: String(step) })
    .where("id", "=", admin.id).where("totp_step", "<", String(step)).returning("id").executeTakeFirst();
  if (!claimed) return null;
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
