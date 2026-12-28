import { CHAT, SYSTEM_NAME, marksOf, type Announcement, type Channel, type ChatLine, type Command, type ServerMessage } from "@game/shared";
import { CommandError } from "./errors.ts";
import type { Player, Viewer, World } from "./world.ts";

export type ChatCommand = Extract<Command, { t: "say" | "groupCreate" | "groupAdd" | "groupRemove" | "block" | "reportLine" }>;

interface Group { id: string; name: string; owner: string; members: Set<string> }

const WORLD = "the_gioi";
const ERASED = "(nội dung đã xóa vì quá hạn lưu)";
const SHOUT_MS = 1_000;
const DAY = 86_400_000;

/** Bỏ ký tự điều khiển và đảo chiều chữ, gộp khoảng trắng: mỗi dòng chat chỉ là một dòng. */
const clean = (raw: string) => raw.replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim();
const systemLine = (r: { id: string; seq: string; at: Date; text: string }): ChatLine =>
  ({ id: r.id, seq: Number(r.seq), channel: WORLD, from: "", name: SYSTEM_NAME, tag: null, faction: null, at: r.at.getTime(), text: r.text, system: true });

export class Chat {
  private readonly groups = new Map<string, Group>();
  private readonly blocks = new Map<string, Set<string>>();
  /** Giờ gửi các dòng gần đây của từng người, để chặn gửi dồn dập. */
  private readonly recent = new Map<string, number[]>();
  private readonly world: World;

  constructor(world: World) {
    this.world = world;
  }

  async load(): Promise<void> {
    const { db } = this.world;
    for (const row of await db.selectFrom("chat_groups").selectAll().execute()) {
      this.groups.set(row.id, { id: row.id, name: row.name, owner: row.owner_id, members: new Set() });
    }
    for (const row of await db.selectFrom("chat_group_members").selectAll().orderBy("joined_at").execute()) this.groups.get(row.group_id)!.members.add(row.player_id);
    for (const row of await db.selectFrom("chat_blocks").selectAll().execute()) this.blockedBy(row.player_id).add(row.blocked_id);
  }

  async prune(): Promise<void> {
    const old = this.kept();
    await this.world.db.deleteFrom("chat_lines").where("at", "<", old).execute();
    // Báo cáo đã xử lý vẫn đếm số lần vi phạm, nhưng lời chat chép kèm thì không giữ quá hạn.
    await this.world.db.updateTable("chat_reports").set({ text: ERASED }).where("at", "<", old).where("closed_at", "is not", null).where("text", "!=", ERASED).execute();
    this.recent.clear();
  }

  /** Dòng cũ hơn mốc này đã hết hạn. Việc dọn chạy theo giờ, nên lúc đọc cũng phải lọc. */
  private kept = (): Date => new Date(Date.now() - CHAT.keepDays * DAY);

  run(playerId: string, command: ChatCommand): Promise<void> {
    const player = this.world.players.get(playerId)!;
    // Lệnh của một người chạy lần lượt, nên hai dòng gửi liền nhau không đổi thứ tự.
    return this.world.enqueue(player, () => {
      // Tên nhóm và lời mời cũng tới mắt người khác, nên cấm chat thì cấm cả hai.
      if (command.t === "say" || command.t === "groupCreate" || command.t === "groupAdd") this.world.moderation.requireVoice(player.id);
      switch (command.t) {
        case "say": return this.say(player, command.id, command.channel, command.text);
        case "groupCreate": return this.create(player, command.id, command.name);
        case "groupAdd": return this.add(player, command.group, command.name);
        case "groupRemove": return this.remove(player, command.group, command.player);
        case "block": return this.block(player, command.player, command.on);
        case "reportLine": return this.report(player, command.line);
      }
    });
  }

  // ---------------------------------------------------------------- Gửi và nhận

  private async say(player: Player, id: string, channel: Channel, raw: string): Promise<void> {
    const text = clean(raw);
    if (!text) throw new CommandError("Bạn chưa viết gì.");
    if (text.length > CHAT.maxLength) throw new CommandError(`Mỗi dòng dài tối đa ${CHAT.maxLength} ký tự.`);
    const scope = this.scopeOf(player, channel);
    if (channel === WORLD && marksOf(player.state) < CHAT.worldMarks) throw new CommandError(`Cần Bậc Trại ${CHAT.worldMarks} để nói ở kênh thế giới.`);
    const { db } = this.world;
    // Gửi lại sau khi rớt mạng: dòng này đã có rồi.
    if (await db.selectFrom("chat_lines").select("id").where("id", "=", id).executeTakeFirst()) return;
    const now = Date.now();
    const recent = (this.recent.get(player.id) ?? []).filter((t) => t > now - 60_000);
    if (recent.length >= CHAT.perMinute || now - (recent.at(-1) ?? 0) < CHAT.gapMs) throw new CommandError("Bạn gửi nhanh quá. Đợi một chút nhé.");
    this.recent.set(player.id, [...recent, now]);

    const tag = this.world.alliances.of(player.id)?.tag ?? null;
    const { seq } = await db.insertInto("chat_lines").values({ id, scope, player_id: player.id, tag, at: new Date(now), text }).returning("seq").executeTakeFirstOrThrow();
    const line: Omit<ChatLine, "channel"> = { id, seq: Number(seq), from: player.id, name: player.name, tag, faction: player.faction, at: now, text };
    if (scope === WORLD) return this.shout({ ...line, channel });
    const packet = JSON.stringify({ t: "chat", lines: [{ ...line, channel }] } satisfies ServerMessage);
    for (const { player: reader, viewer } of this.world.sessions.values()) {
      if (this.canRead(reader, scope) && !this.blocks.get(reader.id)?.has(player.id)) viewer.sendText(packet);
    }
  }

  private readonly waiting: ChatLine[] = [];
  private shoutedAt = -Infinity;
  private shouting: NodeJS.Timeout | null = null;
  /** Kênh thế giới gửi cho mọi người đang mở game. Nhiều người nói cùng lúc thì gom lại, mỗi giây gửi một lượt. */
  private shout(line: ChatLine): void {
    this.waiting.push(line);
    if (this.shouting) return;
    const wait = this.shoutedAt + SHOUT_MS - performance.now();
    if (wait <= 0) this.flushShouts();
    else this.shouting = setTimeout(() => this.flushShouts(), wait).unref();
  }
  private flushShouts(): void {
    this.shouting = null;
    this.shoutedAt = performance.now();
    const lines = this.waiting.splice(0);
    if (!lines.length) return;
    const text = JSON.stringify({ t: "chat", lines } satisfies ServerMessage);
    for (const { player: reader, viewer } of this.world.sessions.values()) {
      const blocked = this.blocks.get(reader.id);
      const allowed = blocked?.size ? lines.filter((l) => !blocked.has(l.from)) : lines;
      if (allowed === lines || allowed.length === lines.length) viewer.sendText(text);
      else if (allowed.length) viewer.send({ t: "chat", lines: allowed });
    }
  }

  private scopeOf(player: Player, channel: Channel): string {
    if (channel === WORLD) return WORLD;
    if (channel === "lien_minh") {
      const ally = this.world.alliances.of(player.id);
      if (!ally) throw new CommandError("Bạn chưa vào liên minh nào.");
      return `lm:${ally.id}`;
    }
    return `nhom:${this.groupOf(player, channel).id}`;
  }

  private canRead(player: Player, scope: string): boolean {
    if (scope === WORLD) return true;
    if (scope.startsWith("lm:")) return this.world.alliances.of(player.id)?.id === scope.slice(3);
    return this.groups.get(scope.slice(5))?.members.has(player.id) ?? false;
  }

  private channelsOf(player: Player): [string, Channel][] {
    const ally = this.world.alliances.of(player.id);
    return [[WORLD, WORLD], ...(ally ? [[`lm:${ally.id}`, "lien_minh"] as [string, Channel]] : []), ...this.groupsOf(player.id).map((g): [string, Channel] => [`nhom:${g.id}`, g.id])];
  }

  async greet(viewer: Viewer): Promise<void> {
    const player = this.world.players.get(viewer.playerId)!;
    this.sendGroups(player.id);
    const lines = (await Promise.all(this.channelsOf(player).map(([scope, channel]) => this.history(player, scope, channel)))).flat();
    viewer.send({ t: "chat", lines });
  }

  private async history(reader: Player, scope: string, channel: Channel): Promise<ChatLine[]> {
    const rows = await this.world.db.selectFrom("chat_lines").selectAll().where("scope", "=", scope).where("at", ">=", this.kept()).orderBy("seq", "desc").limit(CHAT.history).execute();
    // Thông báo hệ thống không được trôi mất chỉ vì mọi người nói nhiều.
    if (scope === WORLD && rows.length === CHAT.history) {
      const older = await this.world.db.selectFrom("chat_lines").selectAll().where("scope", "=", WORLD).where("player_id", "is", null).where("at", ">=", this.kept())
        .where("seq", "<", rows.at(-1)!.seq).orderBy("seq", "desc").limit(CHAT.noticeHistory).execute();
      rows.push(...older);
    }
    return rows.reverse().filter((r) => !r.player_id || !this.blocks.get(reader.id)?.has(r.player_id)).map((r) => {
      if (!r.player_id) return systemLine(r);
      const from = this.world.players.get(r.player_id)!;
      return { id: r.id, seq: Number(r.seq), channel, from: from.id, name: from.name, tag: r.tag, faction: from.faction, at: r.at.getTime(), text: r.text };
    });
  }

  private async sendHistory(player: Player, scope: string, channel: Channel): Promise<void> {
    const lines = await this.history(player, scope, channel);
    if (lines.length && this.canRead(player, scope)) this.world.sendTo(player.id, { t: "chat", lines });
  }

  /** Vừa vào liên minh thì tải các dòng cũ. Rời đi thì client tự xóa kênh. */
  allyChanged(playerId: string): void {
    const ally = this.world.alliances.of(playerId);
    if (ally) this.sendHistory(this.world.players.get(playerId)!, `lm:${ally.id}`, "lien_minh").catch((error) => console.error(error));
  }

  // ---------------------------------------------------------------- Thông báo hệ thống

  /** Quản trị viên báo cho mọi người chơi: lưu như một dòng ở kênh thế giới và gửi ngay tới ai đang mở game. */
  async announce(id: string, raw: string): Promise<void> {
    const text = clean(raw);
    if (!text) throw new CommandError("Hãy viết nội dung thông báo.");
    const row = await this.world.db.insertInto("chat_lines").values({ id, scope: WORLD, player_id: null, tag: null, at: new Date(), text })
      .onConflict((oc) => oc.column("id").doNothing()).returning(["id", "seq", "at", "text"]).executeTakeFirst();
    if (row) this.world.broadcast({ t: "chat", lines: [systemLine(row)] });
  }

  /** Các thông báo người chơi còn đọc được, mới nhất đứng đầu. */
  async announcements(): Promise<Announcement[]> {
    const rows = await this.world.db.selectFrom("chat_lines").select(["id", "at", "text"]).where("player_id", "is", null).where("at", ">=", this.kept()).orderBy("seq", "desc").limit(50).execute();
    return rows.map((r) => ({ id: r.id, at: r.at.getTime(), text: r.text }));
  }

  /** Gỡ một thông báo. Chỉ đụng tới dòng của hệ thống: lời của người chơi phải qua mục Báo cáo chat. */
  async retract(id: string): Promise<void> {
    const found = await this.world.db.selectFrom("chat_lines").select("id").where("id", "=", id).where("player_id", "is", null).executeTakeFirst();
    if (found) await this.erase(id);
  }

  // ---------------------------------------------------------------- Nhóm

  private groupsOf = (playerId: string) => [...this.groups.values()].filter((g) => g.members.has(playerId));

  private groupOf(player: Player, id: string): Group {
    const group = this.groups.get(id);
    if (!group?.members.has(player.id)) throw new CommandError("Bạn không ở trong nhóm này.");
    return group;
  }

  private async create(player: Player, id: string, name: string): Promise<void> {
    if (this.groups.has(id)) return;
    if (this.groupsOf(player.id).length >= CHAT.maxGroups) throw new CommandError(`Mỗi người ở tối đa ${CHAT.maxGroups} nhóm.`);
    await this.world.db.transaction().execute(async (tx) => {
      await tx.insertInto("chat_groups").values({ id, name, owner_id: player.id }).execute();
      await tx.insertInto("chat_group_members").values({ group_id: id, player_id: player.id }).execute();
    });
    this.groups.set(id, { id, name, owner: player.id, members: new Set([player.id]) });
    this.sendGroups(player.id);
  }

  private async add(player: Player, groupId: string, name: string): Promise<void> {
    const group = this.groupOf(player, groupId);
    const wanted = name.normalize("NFC").toLowerCase();
    const target = [...this.world.players.values()].find((p) => p.name.normalize("NFC").toLowerCase() === wanted);
    if (!target) throw new CommandError("Không có người chơi nào tên như vậy.");
    if (group.members.has(target.id)) throw new CommandError(`${target.name} đã ở trong nhóm.`);
    if (this.blocks.get(target.id)?.has(player.id)) throw new CommandError(`${target.name} không nhận lời mời của bạn.`);
    if (group.members.size >= CHAT.groupSize) throw new CommandError(`Nhóm đã đủ ${CHAT.groupSize} người.`);
    if (this.groupsOf(target.id).length >= CHAT.maxGroups) throw new CommandError(`${target.name} đang ở quá nhiều nhóm.`);
    await this.world.db.insertInto("chat_group_members").values({ group_id: groupId, player_id: target.id }).onConflict((oc) => oc.doNothing()).execute();
    group.members.add(target.id);
    for (const id of group.members) this.sendGroups(id);
    await this.sendHistory(target, `nhom:${groupId}`, groupId);
  }

  /** Tự rời nhóm, hoặc người lập nhóm mời ai đó ra. Người lập rời đi thì người vào sớm nhất thay. */
  private async remove(player: Player, groupId: string, targetId: string): Promise<void> {
    const group = this.groupOf(player, groupId);
    if (!group.members.has(targetId)) return;
    if (targetId !== player.id && group.owner !== player.id) throw new CommandError("Chỉ người lập nhóm mới mời người khác ra được.");
    const owner = group.owner === targetId ? [...group.members].find((id) => id !== targetId) : group.owner;
    await this.world.db.transaction().execute(async (tx) => {
      if (owner) {
        await tx.updateTable("chat_groups").set({ owner_id: owner }).where("id", "=", groupId).execute();
        await tx.deleteFrom("chat_group_members").where("group_id", "=", groupId).where("player_id", "=", targetId).execute();
        return;
      }
      await tx.deleteFrom("chat_groups").where("id", "=", groupId).execute();
      await tx.deleteFrom("chat_lines").where("scope", "=", `nhom:${groupId}`).execute();
    });
    group.members.delete(targetId);
    if (owner) group.owner = owner;
    else this.groups.delete(groupId);
    for (const id of [targetId, ...group.members]) this.sendGroups(id);
  }

  renamed(playerId: string): void {
    const readers = new Set(this.groupsOf(playerId).flatMap((g) => [...g.members]));
    for (const [reader, blocked] of this.blocks) if (blocked.has(playerId)) readers.add(reader);
    for (const reader of readers) this.sendGroups(reader);
  }

  private sendGroups(playerId: string): void {
    const name = (id: string) => this.world.players.get(id)!.name;
    this.world.sendTo(playerId, {
      t: "groups",
      groups: this.groupsOf(playerId).map((g) => ({ id: g.id, name: g.name, owner: g.owner, members: [...g.members].map((id) => ({ id, name: name(id) })) })),
      blocked: [...(this.blocks.get(playerId) ?? [])].map((id) => ({ id, name: name(id) })),
    });
  }

  // ---------------------------------------------------------------- Chặn và báo cáo

  hasBlocked = (playerId: string, otherId: string): boolean => this.blocks.get(playerId)?.has(otherId) ?? false;

  private blockedBy(playerId: string): Set<string> {
    let set = this.blocks.get(playerId);
    if (!set) this.blocks.set(playerId, (set = new Set()));
    return set;
  }

  private async block(player: Player, targetId: string, on: boolean): Promise<void> {
    if (targetId === player.id || !this.world.players.has(targetId)) throw new CommandError("Không chặn được người này.");
    const { db } = this.world;
    if (on) await db.insertInto("chat_blocks").values({ player_id: player.id, blocked_id: targetId }).onConflict((oc) => oc.doNothing()).execute();
    else await db.deleteFrom("chat_blocks").where("player_id", "=", player.id).where("blocked_id", "=", targetId).execute();
    if (on) this.blockedBy(player.id).add(targetId);
    else this.blockedBy(player.id).delete(targetId);
    this.sendGroups(player.id);
  }

  private async report(player: Player, lineId: string): Promise<void> {
    const { db } = this.world;
    const line = await db.selectFrom("chat_lines").selectAll().where("id", "=", lineId).executeTakeFirst();
    if (!line || !this.canRead(player, line.scope)) throw new CommandError("Dòng này không còn nữa.");
    if (!line.player_id) throw new CommandError("Đây là thông báo của hệ thống.");
    const { n } = await db.selectFrom("chat_reports").select((eb) => eb.fn.countAll().as("n"))
      .where("reporter_id", "=", player.id).where("at", ">", new Date(Date.now() - DAY)).executeTakeFirstOrThrow();
    if (Number(n) >= CHAT.reportsPerDay) throw new CommandError("Hôm nay bạn đã báo cáo nhiều rồi. Bạn chặn người đó để khỏi thấy lời họ nhé.");
    await db.insertInto("chat_reports").values({ line_id: lineId, reporter_id: player.id, player_id: line.player_id, text: line.text, scope: line.scope })
      .onConflict((oc) => oc.doNothing()).execute();
  }

  /** Quản trị viên xóa một dòng: mất ở mọi máy đang mở. Dòng có thể đã tự hết hạn từ trước. */
  async erase(lineId: string): Promise<void> {
    await this.world.db.deleteFrom("chat_lines").where("id", "=", lineId).execute();
    const held = this.waiting.findIndex((l) => l.id === lineId);
    if (held >= 0) this.waiting.splice(held, 1);
    this.world.broadcast({ t: "unsaid", id: lineId });
  }
}
