import pg from "pg";

const WORLD_LOCK = 7_260_001;

/** Thế giới nằm trong bộ nhớ của đúng một tiến trình. Tiến trình thứ hai sẽ dừng ngay thay vì ghi đè dữ liệu. */
export async function holdWorldLock(databaseUrl: string, world = 1): Promise<{ release(): Promise<void> }> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  let releasing = false;
  client.on("error", (error) => {
    if (releasing) return;
    console.error("Mất khóa thế giới, dừng máy chủ để tránh ghi đè:", error.message);
    process.exit(1);
  });
  const { rows } = await client.query("select pg_try_advisory_lock($1) as held", [WORLD_LOCK + world - 1]);
  if (!rows[0].held) {
    await client.end();
    throw new Error("Đã có một máy chủ khác đang chạy thế giới này.");
  }
  return { release: () => { releasing = true; return client.end(); } };
}
