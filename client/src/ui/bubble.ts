/** Chỗ đặt bong bóng lời thoại. Đuôi chỉ vào đầu người nói (head), bong bóng tự lùi vào khi sát mép màn hình. */
export const placeBubble = (head: { x: number; y: number }, size: { width: number; height: number }, screen: number, edge = 6) => {
  const left = Math.min(Math.max(head.x - size.width / 2, edge), Math.max(edge, screen - size.width - edge));
  const top = Math.max(edge, head.y - size.height);
  return { left, top, tail: Math.min(Math.max(head.x - left, 14), size.width - 14) };
};
