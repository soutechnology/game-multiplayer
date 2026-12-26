/** Lỗi do người chơi, nội dung được hiện thẳng cho họ. */
export class CommandError extends Error {}

/** Phe này hết chỗ dựng trại ở thế giới này. Năm phe luôn gần bằng nhau, nên một phe hết chỗ nghĩa là cả thế giới sắp đầy. */
export class NoSeat extends CommandError {}

export const NAME_TAKEN = "Tên này đã có người dùng. Bạn chọn tên khác nhé.";
