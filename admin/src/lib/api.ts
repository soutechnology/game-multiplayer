import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const SERVER = process.env.GAME_ADMIN_URL ?? "http://127.0.0.1:8090";
/** Khớp với ADMIN_API_KEY của máy chủ game. Chỉ máy chủ Next.js đọc được, không nằm trong mã gửi xuống trình duyệt. */
const KEY = process.env.ADMIN_API_KEY;
export const COOKIE = "quan-tri";
/** Thế giới đang xem, ghi nhớ trên trình duyệt. */
export const WORLD_COOKIE = "the-gioi";

export interface Answer<T> { status: number; data: T | null; error: string | null }

/** Gọi thẳng cổng quản trị của máy chủ game. Chỉ chạy trên máy chủ, nên mã phiên không bao giờ tới mã chạy trong trình duyệt. */
export async function call<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST", at?: number): Promise<Answer<T>> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  /** at: làm ở thế giới này thay vì thế giới đang xem. */
  const world = at === undefined ? jar.get(WORLD_COOKIE)?.value : String(at);
  let response: Response;
  try {
    response = await fetch(SERVER + path, {
      method, cache: "no-store", signal: AbortSignal.timeout(10_000),
      headers: { ...(KEY && { "x-khoa-quan-tri": KEY }), ...(token && { authorization: `Bearer ${token}` }), ...(world && { "x-the-gioi": world }), ...(body !== undefined && { "content-type": "application/json" }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  } catch {
    return { status: 0, data: null, error: "Không nối được tới máy chủ game. Kiểm tra game đang bật rồi thử lại." };
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  return response.ok ? { status: response.status, data, error: null } : { status: response.status, data: null, error: data?.error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
}

/** Đọc dữ liệu cho một trang. Hết phiên thì về trang đăng nhập. */
export async function load<T>(path: string): Promise<Answer<T>> {
  const answer = await call<T>(path);
  if (answer.status === 401) redirect("/dang-nhap");
  return answer;
}
