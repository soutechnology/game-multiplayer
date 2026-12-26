import { call } from "../../../../../lib/api.ts";

/** Tải hồ sơ đầy đủ của một người thành một tệp tự giải thích, đưa cho AI đọc được ngay. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await params;
  const { status, data, error } = await call<{ nguoi_choi: { ten: string } }>(`/players/${encodeURIComponent(id)}/story`);
  if (!data) return new Response(error, { status: status === 401 ? 401 : 502 });
  const name = encodeURIComponent(`ho-so ${data.nguoi_choi.ten}.json`);
  return new Response(JSON.stringify(data, null, 1), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "content-disposition": `attachment; filename="ho-so.json"; filename*=UTF-8''${name}` } });
}
