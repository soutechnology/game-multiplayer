"use client";

import { usePathname } from "next/navigation";
import { useLinkStatus } from "next/link";

export function Progress({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return <span className="load-track" role="status"><span className="load-label">{label}</span></span>;
}

export function LinkProgress() {
  return useLinkStatus().pending ? <Progress /> : null;
}

function Cards() {
  return <div className="load-cards">
    {[1, 2, 3, 4].map(i => <div className="load-box" key={i}><i /><i /><i /></div>)}
  </div>;
}

function Rows() {
  return <div className="load-box">
    {Array.from({ length: 8 }, (_, i) => <div className="load-row" key={i}><i /><i /><i /><i /><i /></div>)}
  </div>;
}

export function TableLoading() {
  return <><Progress /><div aria-hidden="true"><Rows /></div></>;
}

export default function Loading() {
  const path = usePathname();
  const charts = ["/suc-may", "/thong-ke", "/chi-so/thong-ke"].includes(path);
  return <>
    <Progress />
    <div className="page load-page" aria-hidden="true">
      <div className="load-title"><i /><i /></div>
      {(charts || path === "/" || path === "/may-chu") && <Cards />}
      {charts && <div className="load-box"><i className="load-chart" /></div>}
      {path.startsWith("/may-chu/") ?
        <div className="load-box load-fields">{[1, 2, 3, 4].map(i => <div key={i}><i /><i /></div>)}</div>
        : <Rows />}
    </div>
  </>;
}
