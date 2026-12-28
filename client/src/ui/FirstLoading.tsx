/** Màn chờ trước khi vào thế giới. */
export function FirstLoading({ text }: { text: string }) {
  return <div className="loading first" role="status"><img src="/web/ten.webp" alt="Kỷ Nguyên Bá Chủ" width={1200} height={902} /><p>{text}</p><i /></div>;
}
