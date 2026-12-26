import { SETTINGS, type Setting, type SettingKey } from "@game/shared";
import type { Transaction } from "kysely";
import type { Database, Db } from "./db.ts";

/** Cấu hình riêng của máy chủ này, đọc một lần lúc khởi động rồi giữ trong bộ nhớ. */
export class Settings {
  private readonly values = new Map<SettingKey, unknown>();
  private readonly watchers: (() => void)[] = [];
  private readonly db: Db;

  private constructor(db: Db) {
    this.db = db;
  }

  static async load(db: Db): Promise<Settings> {
    const settings = new Settings(db);
    for (const { key, value } of await db.selectFrom("server_settings").selectAll().execute()) {
      if (key in SETTINGS) settings.values.set(key as SettingKey, SETTINGS[key as SettingKey].parse(value));
    }
    return settings;
  }

  get<K extends SettingKey>(key: K): Setting<K> {
    // Nhớ luôn giá trị mặc định, vì nhịp máy chủ hỏi cấu hình hàng nghìn lần mỗi giây.
    if (!this.values.has(key)) this.values.set(key, SETTINGS[key].parse(undefined));
    return this.values.get(key) as Setting<K>;
  }

  /** Ghi rồi mới có hiệu lực. `write` ghi thêm trong cùng giao dịch, ví dụ dòng nhật ký của trang quản trị. */
  async set<K extends SettingKey>(key: K, value: Setting<K>, write?: (tx: Transaction<Database>) => Promise<void>): Promise<void> {
    const checked = SETTINGS[key].parse(value);
    const row = { value: JSON.stringify(checked), updated_at: new Date() };
    await this.db.transaction().execute(async (tx) => {
      await tx.insertInto("server_settings").values({ key, ...row }).onConflict((oc) => oc.column("key").doUpdateSet(row)).execute();
      await write?.(tx);
    });
    this.values.set(key, checked);
    for (const watcher of this.watchers) watcher();
  }

  onChange(watcher: () => void): void { this.watchers.push(watcher); }
}
