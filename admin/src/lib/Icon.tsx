const PATHS = {
  tong_quan: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z",
  nguoi_choi: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.2M18 14.8c2 .8 3.2 2.6 3.5 5.2",
  bao_cao: "M5 21V4M5 4h13l-2.5 4.5L18 13H5",
  gop_y: "M4 5h16v11H10l-5 4v-4H4z",
  tang_qua: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-4-6-4-6-1.500C6 7 9 7 12 7zM12 7c1.500-4 6-4 6-1.500C18 7 15 7 12 7z",
  dieu_tra: "M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21M10.500 7.500v3.500M10.500 13.500v.01",
  thong_ke: "M4 20h16M7 16v-5M12 16V6M17 16v-8",
  suc_may: "M3 12h4l3 7 4-14 3 7h4",
  cai_dat: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  chi_so: "M5 4l14 14M19 4L5 18M3.500 15.500l5 5M20.500 15.500l-5 5",
  loa: "M3 10v4h4l7 5V5l-7 5zM17 9a4 4 0 0 1 0 6M19.5 6.5a8 8 0 0 1 0 11",
  chuong: "M18 9a6 6 0 0 0-12 0c0 6-2 7-2 8h16c0-1-2-2-2-8zM10 20a2 2 0 0 0 4 0",
  quan_tri: "M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6z",
  thu_menu: "M4 5h16v14H4zM9 5v14M16 10l-2 2 2 2",
  mo_menu: "M4 5h16v14H4zM9 5v14M14 10l2 2-2 2",
  toi: "M9 5l7 7-7 7", lui: "M15 5l-7 7 7 7", xuong: "M5 9l7 7 7-7",
} as const;
export type IconName = keyof typeof PATHS;
export const Icon = ({ name, size = 16 }: { name: IconName; size?: number }) => <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;
