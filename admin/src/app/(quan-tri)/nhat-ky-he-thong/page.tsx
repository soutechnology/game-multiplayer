import { Text } from "@mantine/core";
import type { Metadata } from "next";
import { NOTICE_NAME, type Notices } from "@game/shared";
import { load } from "../../../lib/api.ts";
import { when } from "../../../lib/format.ts";
import { Empty, PageHead, Panel, Say, Tag } from "../../../lib/ui.tsx";

export const metadata: Metadata = { title: "Nhật ký hệ thống" };

export default async function Page() {
  const { data, error } = await load<Notices>("/notices");
  // Quà, xử phạt, dấu hiệu gian lận và quá tải đã có trang riêng.
  const rows = data?.rows.filter((r) => r.kind === "he_thong" || r.kind === "dang_nhap" || (r.kind === "bao_mat" && r.to === "/nhat-ky-he-thong")) ?? [];
  return (
    <>
      <PageHead title="Nhật ký hệ thống" lead="Máy chủ bật, lỗi và đăng nhập trang quản trị trong 14 ngày gần đây, mới nhất đứng đầu." />
      {!data ? <Say tone="bad">{error}</Say> : (
        <Panel>
          {rows.length === 0 ? <Empty>Chưa có gì.</Empty> : (
            <ul className="list">
              {rows.map((r) => (
                <li key={r.id} className="row">
                  <Tag level={r.level}>{NOTICE_NAME[r.kind]}</Tag>
                  <div><b>{r.title}</b>{r.detail && <Text c="dimmed">{r.detail}</Text>}</div>
                  <Text c="dimmed" className="meta">{when(r.at)}</Text>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}
    </>
  );
}
