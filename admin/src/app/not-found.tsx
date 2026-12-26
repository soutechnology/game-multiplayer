import Link from "next/link";

export default function NotFound() {
  return <main className="page"><h1>Không có trang này</h1><p>Địa chỉ vừa mở không đúng hoặc đã đổi chỗ.</p><p><Link href="/">Về trang Tổng quan</Link></p></main>;
}
