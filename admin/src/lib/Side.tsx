"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icon.tsx";

type Item = [path: string, icon: IconName, name: string, waiting?: number];

/** Cột bên trái. Trên điện thoại thì thu lại sau nút Mục lục. */
export function Side({ reports, feedback, signs, children }: { reports: number; feedback: number; signs: number; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const item = ([to, icon, name, waiting = 0]: Item) => (
    <Link key={to} href={to} aria-current={(to === "/" ? path === to : path.startsWith(to)) ? "page" : undefined} onClick={() => setOpen(false)}>
      <Icon name={icon} />{name}{waiting > 0 && <span className="count">{waiting}<span className="sr"> việc chờ</span></span>}
    </Link>
  );
  return (
    <div className="side" data-open={open || undefined}>
      <div className="top">
        <div className="brand"><strong>Kỷ Nguyên Bá Chủ</strong><span>Trang quản trị</span></div>
        <button className="menu-button" aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="menu" />{open ? "Đóng" : "Mục lục"}{!open && reports + feedback + signs > 0 && <span className="count">{reports + feedback + signs}</span>}</button>
      </div>
      <nav className="menu" aria-label="Mục lục">
        {([["/", "tong_quan", "Tổng quan"], ["/nguoi-choi", "nguoi_choi", "Người chơi"], ["/suc-may", "suc_may", "Trực tuyến và sức máy"], ["/dieu-tra", "dieu_tra", "Điều tra gian lận", signs], ["/thong-ke", "thong_ke", "Thống kê của cải"], ["/bao-cao", "bao_cao", "Báo cáo chat", reports], ["/gop-y", "gop_y", "Góp ý, báo lỗi", feedback], ["/nhat-ky", "tang_qua", "Quà đã tặng"]] satisfies Item[]).map(item)}
        <h2>Chỉnh game</h2>
        {([["/may-chu", "cai_dat", "Cài đặt máy chủ"], ["/chi-so", "chi_so", "Chỉ số trận"]] satisfies Item[]).map(item)}
      </nav>
      {children}
    </div>
  );
}
