import { Text } from "@mantine/core";
import { PageHead, TextLink } from "../lib/ui.tsx";

export default function NotFound() {
  return <main className="page lone"><PageHead title="Không có trang này" lead="Địa chỉ vừa mở không đúng hoặc đã đổi chỗ." /><Text><TextLink href="/">Về trang Tổng quan</TextLink></Text></main>;
}
