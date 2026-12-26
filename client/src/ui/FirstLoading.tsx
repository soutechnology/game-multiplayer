/** Màn chờ trước khi vào thế giới. */
export function FirstLoading({ text }: { text: string }) {
  return <div className="loading first" role="status"><h1>Kỷ Nguyên Bá Chủ</h1><p>{text}</p><i /></div>;
}
