import { z } from "zod";

/** Mã mời để vào game khi đang chơi thử kín. */
export const INVITE = { maxBatch: 100, maxUses: 1_000, noteLength: 100 } as const;
export const INVITE_NEEDED = "Game đang chơi thử kín. Bạn nhập mã mời được cấp nhé.";
export const INVITE_WRONG = "Mã mời không đúng hoặc đã dùng hết.";

/** Lời chào tạm biệt cho người đang chơi mà mã vừa bị tắt, hoặc cổng vừa bật. */
export const INVITE_GONE = "Game đang chơi thử kín. Bạn đăng nhập lại và nhập mã mời được cấp nhé.";

export const InviteCreate = z.object({
  count: z.number().int().min(1, "Tạo ít nhất 1 mã.").max(INVITE.maxBatch, "Mỗi lần tạo tối đa 100 mã."),
  maxUses: z.number().int().min(1, "Mỗi mã dùng được ít nhất 1 lần.").max(INVITE.maxUses, "Mỗi mã dùng được tối đa 1.000 lần."),
  note: z.string().trim().max(INVITE.noteLength, "Ghi chú dài tối đa 100 ký tự."),
});
export type InviteCreate = z.infer<typeof InviteCreate>;
export const InviteSwitch = z.object({ active: z.boolean() });
export const InviteGateSwitch = z.object({ required: z.boolean() });

export interface InviteLine {
  code: string; note: string; maxUses: number; active: boolean; admin: string; createdAt: number;
  /** Tên đăng nhập của những người đang giữ mã này, người trước đứng trước. */
  usedBy: string[];
}
export interface Invites { required: boolean; codes: InviteLine[] }
