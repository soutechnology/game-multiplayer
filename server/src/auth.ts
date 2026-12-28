import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { CODE, RENAME } from "@game/shared";
import type { Db } from "./db.ts";
import { NAME_TAKEN } from "@game/shared";
import { CommandError } from "./errors.ts";

const SESSION_DAYS = 30;
const COST = { N: 2 ** 16, r: 8, p: 2, maxmem: 128 * 1024 * 1024 };

/** Mỗi lần băm chiếm trọn một nhân khoảng 0,3 giây, nên chỉ băm hai cái cùng lúc để đợt đăng ký ồ ạt không làm người đang chơi bị chậm. */
const LANES = 2;
const lanes: Promise<unknown>[] = Array.from({ length: LANES }, () => Promise.resolve());
let turn = 0;

function derive(password: string, salt: Buffer): Promise<Buffer> {
  const lane = turn++ % LANES;
  const key = lanes[lane]!.then(() => new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize("NFKC"), salt, 32, COST, (error, key) => (error ? reject(error) : resolve(key)));
  }));
  lanes[lane] = key.catch(() => {});
  return key;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("base64")}.${(await derive(password, salt)).toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split(".");
  return timingSafeEqual(await derive(password, Buffer.from(salt!, "base64")), Buffer.from(key!, "base64"));
}

/** Trùng tên thì báo cho người chơi biết. */
export async function newAccount(db: Db, name: string, passwordHash: string): Promise<{ id: string }> {
  try {
    return await db.insertInto("accounts").values({ name, password_hash: passwordHash }).returning("id").executeTakeFirstOrThrow();
  } catch (error) {
    throw (error as { constraint?: string }).constraint === "accounts_name_key" ? new CommandError(NAME_TAKEN) : error;
  }
}

export const hashToken = (token: string) => createHash("sha256").update(token).digest();
export const decoy = hashPassword(randomBytes(16).toString("hex"));

/** prefix: phần đầu cho biết phiên thuộc thế giới nào, thế giới 1 thì để trống. */
export async function createSession(db: Db, accountId: string, prefix = ""): Promise<string> {
  const token = prefix + randomBytes(32).toString("base64url");
  const expires_at = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insertInto("sessions").values({ token_hash: hashToken(token), account_id: accountId, expires_at }).execute();
  return token;
}

const accountNamed = (db: Db, name: string) => db.selectFrom("accounts").select(["id", "password_hash", "recovery_hash"])
  .where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();

/** Trả về mã tài khoản khi đúng tên và mật khẩu. */
export async function checkLogin(db: Db, name: string, password: string): Promise<string | null> {
  const account = await accountNamed(db, name);
  // Tên không tồn tại vẫn tính một lần băm, để thời gian trả lời không cho biết tên nào có thật.
  const matches = await verifyPassword(password, account?.password_hash ?? (await decoy));
  return account && matches ? account.id : null;
}

async function requirePassword(db: Db, accountId: string, password: string): Promise<void> {
  const { password_hash } = await db.selectFrom("accounts").select("password_hash").where("id", "=", accountId).executeTakeFirstOrThrow();
  if (!(await verifyPassword(password, password_hash))) throw new CommandError("Mật khẩu hiện tại chưa đúng.");
}

/** Đổi mật khẩu và đăng xuất mọi máy khác, giữ lại phiên đang dùng. */
export async function changePassword(db: Db, accountId: string, token: string, old: string, password: string): Promise<void> {
  await requirePassword(db, accountId, old);
  const password_hash = await hashPassword(password);
  await db.transaction().execute(async (tx) => {
    await tx.updateTable("accounts").set({ password_hash }).where("id", "=", accountId).execute();
    await tx.deleteFrom("sessions").where("account_id", "=", accountId).where("token_hash", "!=", hashToken(token)).execute();
  });
}

/** Đổi tên đăng nhập, cũng là tên trong game. Các máy đang đăng nhập vẫn giữ phiên. */
export async function renameAccount(db: Db, accountId: string, password: string, name: string): Promise<void> {
  await requirePassword(db, accountId, password);
  try {
    await db.transaction().execute(async (tx) => {
      // Khóa dòng tài khoản, để hai máy bấm cùng lúc cũng chỉ đổi được một lần.
      const { name: old } = await tx.selectFrom("accounts").select("name").where("id", "=", accountId).forUpdate().executeTakeFirstOrThrow();
      if (old === name) throw new CommandError("Đây đang là tên của bạn.");
      const last = await tx.selectFrom("name_changes").select("at").where("account_id", "=", accountId).orderBy("at", "desc").limit(1).executeTakeFirst();
      const wait = last ? last.at.getTime() + RENAME.days * 86_400_000 - Date.now() : 0;
      if (wait > 0) throw new CommandError(`Mỗi ${RENAME.days} ngày chỉ đổi tên được một lần. Còn ${Math.ceil(wait / 86_400_000)} ngày nữa bạn đổi được.`);
      await tx.updateTable("accounts").set({ name }).where("id", "=", accountId).execute();
      await tx.insertInto("name_changes").values({ account_id: accountId, old_name: old, new_name: name }).execute();
    });
  } catch (error) {
    throw (error as { constraint?: string }).constraint === "accounts_name_key" ? new CommandError(NAME_TAKEN) : error;
  }
}

/** Cấp mã khôi phục mới, mã cũ hết dùng được. Mã đủ dài để không ai đoán nổi, nên chỉ cần băm nhanh. */
export async function issueRecovery(db: Db, accountId: string): Promise<string> {
  const code = Array.from({ length: CODE.length }, () => CODE.alphabet[randomInt(CODE.alphabet.length)]).join("");
  await db.updateTable("accounts").set({ recovery_hash: hashToken(code) }).where("id", "=", accountId).execute();
  return code;
}

/** Người chơi tự lấy mã mới. Hỏi lại mật khẩu, để người mượn máy không lấy được trại. */
export async function renewRecovery(db: Db, accountId: string, password: string): Promise<string> {
  await requirePassword(db, accountId, password);
  return issueRecovery(db, accountId);
}

/** Tìm tài khoản theo tên và mã khôi phục. */
export async function checkRecovery(db: Db, name: string, code: string): Promise<string | null> {
  const account = await accountNamed(db, name);
  const same = timingSafeEqual(hashToken(code), account?.recovery_hash ?? randomBytes(32));
  return account?.recovery_hash && same ? account.id : null;
}

/** Đặt mật khẩu mới bằng mã khôi phục. Mã dùng một lần, và mọi máy đang đăng nhập đều bị đăng xuất. */
export async function resetPassword(db: Db, accountId: string, code: string, password: string): Promise<boolean> {
  const password_hash = await hashPassword(password);
  return db.transaction().execute(async (tx) => {
    // So mã ngay trong câu lệnh ghi, nên hai người gửi cùng một mã thì chỉ một người dùng được.
    const done = await tx.updateTable("accounts").set({ password_hash, recovery_hash: null })
      .where("id", "=", accountId).where("recovery_hash", "=", hashToken(code)).returning("id").executeTakeFirst();
    if (done) await tx.deleteFrom("sessions").where("account_id", "=", accountId).execute();
    return done !== undefined;
  });
}

export async function findSession(db: Db, token: string): Promise<string | null> {
  const row = await db.selectFrom("sessions").select("account_id")
    .where("token_hash", "=", hashToken(token)).where("expires_at", ">", new Date()).executeTakeFirst();
  return row?.account_id ?? null;
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.deleteFrom("sessions").where("token_hash", "=", hashToken(token)).execute();
}
