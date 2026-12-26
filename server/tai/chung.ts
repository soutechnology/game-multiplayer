import { tmpdir } from "node:os";
import { join } from "node:path";

/** Chỉ chịu chạy trên cơ sở dữ liệu có tên kết thúc bằng _tai, vì gieo.ts xóa sạch mọi thứ trong đó. */
export const databaseUrl = process.env.TAI_DATABASE_URL ?? "postgres://game:game@localhost:5432/game_tai";
if (!new URL(databaseUrl).pathname.endsWith("_tai")) throw new Error("Tên cơ sở dữ liệu thử tải phải kết thúc bằng _tai.");

export const TICKETS = join(tmpdir(), `trieu-rut-ve${new URL(databaseUrl).pathname.slice(1).replace(/\W/g, "")}.json`);
export interface Ticket { token: string; id: string; x: number; y: number }
