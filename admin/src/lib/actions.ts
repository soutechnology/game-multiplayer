"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AdminLoginBody, AdminPasswordBody, FeedbackAnswer, GiftBody, PlayerAct, CouponCreate, ReportAnswer, AnnouncementBody, InviteCreate, type AnnouncementResult, type Notices, type SettingChange, type TuningChange } from "@game/shared";
import { COOKIE, WORLD_COOKIE, call } from "./api.ts";

export async function login(_: string | null, form: FormData): Promise<string | null> {
  // Máy chủ đặt mật khẩu sẵn thì ô đăng nhập chỉ có mật khẩu.
  const body = form.has("name")
    ? AdminLoginBody.safeParse({ name: form.get("name"), password: form.get("password"), code: String(form.get("code") ?? "").replace(/\s/g, "") })
    : AdminPasswordBody.safeParse({ password: form.get("password") });
  if (!body.success) return form.has("name") ? "Hãy nhập đủ tên, mật khẩu và mã 6 số." : "Hãy nhập mật khẩu.";
  const { data, error } = await call<{ token: string }>("/login", body.data);
  if (!data) return error;
  (await cookies()).set(COOKIE, data.token, {
    httpOnly: true, sameSite: "strict", path: "/", maxAge: 12 * 3_600,
    // Safari bỏ cookie `secure` trên http://localhost, nên chỉ bật khi trang thật sự chạy qua HTTPS.
    secure: (await headers()).get("x-forwarded-proto") === "https",
  });
  redirect("/");
}

export async function logout(): Promise<void> {
  await call("/logout", undefined, "POST");
  (await cookies()).delete(COOKIE);
  redirect("/dang-nhap");
}

/** Đổi thế giới đang xem. Về trang đầu, vì trang của một người chơi chỉ có ở thế giới của họ. */
export async function chooseWorld(world: number): Promise<void> {
  (await cookies()).set(WORLD_COOKIE, String(Math.trunc(Number(world)) || 1), { httpOnly: true, sameSite: "strict", path: "/", maxAge: 365 * 86_400 });
  redirect("/");
}

/** Chuông hỏi lại mỗi phút. Hết phiên hay mất nối thì giữ nguyên những gì đang hiện. */
export async function readNotices(): Promise<Notices | null> {
  return (await call<Notices>("/notices")).data;
}

export async function seeNotices(): Promise<void> {
  await call("/notices/seen", undefined, "POST");
}

/** Máy chủ game tự kiểm tra phiên và nội dung ở mỗi lần gọi, nên ở đây không cần tin vào trình duyệt. */
export async function give(playerId: string, gift: GiftBody): Promise<{ error: string } | { nextId: string }> {
  const body = GiftBody.safeParse(gift);
  if (!body.success) return { error: body.error.issues[0]!.message };
  const { status, error } = await call(`/players/${encodeURIComponent(playerId)}/gifts`, body.data);
  if (status === 401) redirect("/dang-nhap");
  if (status === 0) return { error: `${error} Bấm tặng lại với cùng nội dung thì cũng chỉ cộng một lần.` };
  if (error) return { error };
  revalidatePath("/", "layout");
  return { nextId: randomUUID() };
}

export async function retune(change: TuningChange): Promise<{ error: string } | undefined> {
  const { status, error } = await call("/tuning", change);
  if (status === 401) redirect("/dang-nhap");
  if (error) return { error };
  revalidatePath("/chi-so");
}

export async function changeSetting(change: SettingChange): Promise<{ error: string } | undefined> {
  const { status, error } = await call("/settings", change);
  if (status === 401) redirect("/dang-nhap");
  if (error) return { error };
  revalidatePath("/may-chu");
}

export async function openWorld(): Promise<{ error: string } | { world: number }> {
  const { status, data, error } = await call<{ world: number }>("/the-gioi", {});
  if (status === 401) redirect("/dang-nhap");
  if (!data) return { error: error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
  revalidatePath("/", "layout");
  return data;
}

export async function skipToDay(world: number, day: number): Promise<{ error: string } | undefined> {
  const { status, error } = await call("/tua-ngay", { day }, "POST", world);
  if (status === 401) redirect("/dang-nhap");
  if (error) return { error };
  revalidatePath("/", "layout");
}

/** Khóa, cấm chat, gỡ phạt hoặc cấp mã. code: mã khôi phục vừa cấp, chỉ thấy một lần. */
export async function act(playerId: string, order: PlayerAct): Promise<{ error: string } | { code: string | null }> {
  const body = PlayerAct.safeParse(order);
  if (!body.success) return { error: body.error.issues[0]!.message };
  const { status, data, error } = await call<{ code: string | null }>(`/players/${encodeURIComponent(playerId)}/acts`, body.data);
  if (status === 401) redirect("/dang-nhap");
  if (!data) return { error: error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
  revalidatePath("/", "layout");
  return data;
}

export async function answerReport(line: string, answer: ReportAnswer): Promise<{ error: string } | undefined> {
  const body = ReportAnswer.safeParse(answer);
  if (!body.success) return { error: body.error.issues[0]!.message };
  return close(`/reports/${encodeURIComponent(line)}`, body.data);
}

export async function answerFeedback(id: string, answer: FeedbackAnswer): Promise<{ error: string } | undefined> {
  const body = FeedbackAnswer.safeParse(answer);
  if (!body.success) return { error: body.error.issues[0]!.message };
  return close(`/feedback/${encodeURIComponent(id)}`, body.data);
}

async function close(path: string, body: object): Promise<{ error: string } | undefined> {
  const { status, error } = await call(path, body);
  if (status === 401) redirect("/dang-nhap");
  if (error) return { error };
  revalidatePath("/", "layout");
}

export async function newCoupon(coupon: CouponCreate): Promise<{ error: string } | { code: string }> {
  const { status, data, error } = await call<{ code: string }>("/coupons", coupon);
  if (status === 401) redirect("/dang-nhap");
  if (!data) return { error: error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
  revalidatePath("/ma-qua");
  return data;
}

export async function switchCoupon(code: string, active: boolean): Promise<{ error: string } | undefined> {
  const { status, error } = await call(`/coupons/${encodeURIComponent(code)}`, { active });
  if (status === 401) redirect("/dang-nhap");
  if (error) return { error };
  revalidatePath("/ma-qua");
}

export async function newInvites(body: InviteCreate): Promise<{ error: string } | { codes: string[] }> {
  const { status, data, error } = await call<{ codes: string[] }>("/moi", body);
  if (status === 401) redirect("/dang-nhap");
  if (!data) return { error: error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
  revalidatePath("/ma-moi");
  return data;
}

async function changeInvite(path: string, body: object): Promise<{ error: string } | undefined> {
  const { status, error } = await call(path, body);
  if (status === 401) redirect("/dang-nhap");
  if (error) return { error };
  revalidatePath("/ma-moi");
}
export async function switchInvite(code: string, active: boolean) {
  return changeInvite(`/moi/${encodeURIComponent(code)}`, { active });
}
export async function switchInviteGate(required: boolean) {
  return changeInvite("/moi/cong-tac", { required });
}

/** Gửi thông báo hệ thống tới người chơi ở mọi thế giới. */
export async function announce(body: AnnouncementBody): Promise<{ error: string } | AnnouncementResult> {
  const checked = AnnouncementBody.safeParse(body);
  if (!checked.success) return { error: checked.error.issues[0]!.message };
  const { status, data, error } = await call<AnnouncementResult>("/thong-bao", checked.data);
  if (status === 401) redirect("/dang-nhap");
  if (!data) return { error: error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
  revalidatePath("/thong-bao");
  return data;
}

export async function retract(id: string): Promise<{ error: string } | AnnouncementResult> {
  const { status, data, error } = await call<AnnouncementResult>(`/thong-bao/${encodeURIComponent(id)}/go`, undefined, "POST");
  if (status === 401) redirect("/dang-nhap");
  if (!data) return { error: error ?? "Máy chủ game trả lời lạ. Thử lại sau." };
  revalidatePath("/thong-bao");
  return data;
}
