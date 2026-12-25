/** Người chơi bật giảm chuyển động trong máy. Đọc lại mỗi lần vì có thể đổi khi đang chơi. */
export const reducedMotion = (): boolean => matchMedia("(prefers-reduced-motion: reduce)").matches;
