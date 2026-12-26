import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { Db } from "./db.ts";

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

export const hashToken = (token: string) => createHash("sha256").update(token).digest();
export const decoy = hashPassword(randomBytes(16).toString("hex"));

export async function createSession(db: Db, accountId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expires_at = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.insertInto("sessions").values({ token_hash: hashToken(token), account_id: accountId, expires_at }).execute();
  return token;
}

export async function login(db: Db, name: string, password: string): Promise<string | null> {
  const account = await db.selectFrom("accounts").select(["id", "password_hash"])
    .where((eb) => eb(eb.fn("lower", ["name"]), "=", name.toLowerCase())).executeTakeFirst();
  // Tên không tồn tại vẫn tính một lần băm, để thời gian trả lời không cho biết tên nào có thật.
  const matches = await verifyPassword(password, account?.password_hash ?? (await decoy));
  return account && matches ? createSession(db, account.id) : null;
}

export async function findSession(db: Db, token: string): Promise<string | null> {
  const row = await db.selectFrom("sessions").select("account_id")
    .where("token_hash", "=", hashToken(token)).where("expires_at", ">", new Date()).executeTakeFirst();
  return row?.account_id ?? null;
}

export async function deleteSession(db: Db, token: string): Promise<void> {
  await db.deleteFrom("sessions").where("token_hash", "=", hashToken(token)).execute();
}
