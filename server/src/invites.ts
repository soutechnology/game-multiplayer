import { randomInt } from "node:crypto";
import { INVITE_NEEDED, INVITE_WRONG, readCode, type InviteCreate, type Invites } from "@game/shared";
import type { Db } from "./db.ts";
import { CommandError } from "./errors.ts";

/** Bỏ các ký tự dễ đọc nhầm. */
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Mọi thế giới dùng chung các bảng mã ở lược đồ public. */
const shared = (db: Db) => db.withSchema("public");

export const inviteRequired = async (db: Db): Promise<boolean> =>
  (await shared(db).selectFrom("invite_gate").select("required").executeTakeFirst())?.required ?? true;

export async function requireInvites(db: Db, required: boolean): Promise<void> {
  await shared(db).updateTable("invite_gate").set({ required }).execute();
}

/** Mã có còn bật không. Mã đã hết lượt vẫn qua, vì người đang giữ nó còn phải vào được từ máy khác. */
export async function checkCode(db: Db, typed: string): Promise<void> {
  if (!(await inviteRequired(db))) return;
  const found = await shared(db).selectFrom("invite_codes").select("active").where("code", "=", readCode(typed)).executeTakeFirst();
  if (!found?.active) throw new CommandError(INVITE_WRONG);
}

/** Trong các tên này, ai đang giữ một mã còn bật. Trả về tên viết thường. */
async function holders(db: Db, names: string[]): Promise<Set<string>> {
  const rows = await shared(db).selectFrom("invite_uses").innerJoin("invite_codes", "invite_codes.code", "invite_uses.code")
    .select((eb) => eb.fn<string>("lower", ["name"]).as("name"))
    .where("active", "=", true).where((eb) => eb(eb.fn("lower", ["name"]), "in", names.map((n) => n.toLowerCase()))).execute();
  return new Set(rows.map((r) => r.name));
}

/** Trong các tài khoản của thế giới này, ai không còn được vào: cổng đang bật mà họ không giữ mã nào còn bật. */
export async function barred(db: Db, accountIds: string[]): Promise<string[]> {
  if (!accountIds.length || !(await inviteRequired(db))) return [];
  const accounts = await db.selectFrom("accounts").select(["id", "name"]).where("id", "in", accountIds).execute();
  if (!accounts.length) return [];
  const held = await holders(db, accounts.map((a) => a.name));
  return accounts.filter((a) => !held.has(a.name.toLowerCase())).map((a) => a.id);
}

/** Lúc đăng nhập: tài khoản chưa giữ mã nào còn bật thì phải nhập một mã, nhập một lần rồi thôi. */
export async function admit(db: Db, accountId: string, typed: string | undefined): Promise<void> {
  if (!(await barred(db, [accountId])).length) return;
  const { name } = await db.selectFrom("accounts").select("name").where("id", "=", accountId).executeTakeFirstOrThrow();
  await claim(db, typed, name);
}

/** Gắn một lượt của mã vào tên này. Khóa dòng của mã, nên hai người cùng giành lượt cuối thì chỉ một người được. */
async function claim(db: Db, typed: string | undefined, name: string): Promise<string> {
  const code = readCode(typed ?? "");
  if (!code) throw new CommandError(INVITE_NEEDED);
  return db.transaction().execute(async (tx) => {
    const invite = await shared(tx).selectFrom("invite_codes").selectAll().where("code", "=", code).forUpdate().executeTakeFirst();
    if (!invite?.active) throw new CommandError(INVITE_WRONG);
    const { n } = await shared(tx).selectFrom("invite_uses").select((eb) => eb.fn.countAll().as("n")).where("code", "=", code).executeTakeFirstOrThrow();
    if (Number(n) >= invite.max_uses) throw new CommandError(INVITE_WRONG);
    return (await shared(tx).insertInto("invite_uses").values({ code, name }).returning("id").executeTakeFirstOrThrow()).id;
  });
}

/**
 * Lúc ghi danh: giữ một lượt của mã rồi mới chạy `create`.
 * Tạo tài khoản không thành, ví dụ trùng tên, thì trả lại lượt.
 */
export async function withInvite<T>(db: Db, typed: string | undefined, name: string, create: () => Promise<T>): Promise<T> {
  if (!(await inviteRequired(db))) return create();
  const use = await claim(db, typed, name);
  try {
    return await create();
  } catch (error) {
    await shared(db).deleteFrom("invite_uses").where("id", "=", use).execute();
    throw error;
  }
}

export async function listInvites(db: Db): Promise<Invites> {
  const [required, rows] = await Promise.all([
    inviteRequired(db),
    db.selectFrom("invite_codes").selectAll().orderBy("created_at", "desc").orderBy("code").limit(500).execute(),
  ]);
  const uses = rows.length ? await db.selectFrom("invite_uses").select(["code", "name"]).where("code", "in", rows.map((r) => r.code)).orderBy("id").execute() : [];
  const usedBy = Map.groupBy(uses, (u) => u.code);
  return {
    required,
    codes: rows.map((r) => ({
      code: r.code, note: r.note, maxUses: r.max_uses, active: r.active, admin: r.admin_name, createdAt: r.created_at.getTime(),
      usedBy: (usedBy.get(r.code) ?? []).map((u) => u.name),
    })),
  };
}

export async function createInvites(db: Db, adminName: string, { count, maxUses, note }: InviteCreate): Promise<string[]> {
  const codes = Array.from({ length: count }, () => `MOI-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("")}`);
  await db.insertInto("invite_codes").values(codes.map((code) => ({ code, note, max_uses: maxUses, admin_name: adminName }))).execute();
  return codes;
}

export async function switchInvite(db: Db, code: string, active: boolean): Promise<void> {
  const row = await db.updateTable("invite_codes").set({ active }).where("code", "=", code).returning("code").executeTakeFirst();
  if (!row) throw new CommandError("Không tìm thấy mã này.");
}
