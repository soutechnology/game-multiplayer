import type { StaticImageData } from "next/image";
import type { Disaster, Resource } from "@game/shared";
import da from "../../../assets/bieu_tuong/da.webp";
import go from "../../../assets/bieu_tuong/go.webp";
import luong from "../../../assets/bieu_tuong/luong.webp";
import quang from "../../../assets/bieu_tuong/quang.webp";
import minutes from "../../../assets/bieu_tuong/thoi_gian.webp";
import giongSet from "../../../assets/bieu_tuong/tt_giong_set.webp";
import luTuyetTan from "../../../assets/bieu_tuong/tt_lu_tuyet_tan.webp";
import muaDam from "../../../assets/bieu_tuong/tt_mua_dam.webp";
import retMuon from "../../../assets/bieu_tuong/tt_ret_muon.webp";
import satLo from "../../../assets/bieu_tuong/tt_sat_lo.webp";
import map from "../../../assets/bieu_tuong/ban_do.webp";
import boss from "../../../assets/bieu_tuong/trum.webp";

export const ICON: Record<Resource | "minutes", StaticImageData> = { luong, go, da, quang, minutes };
export const DISASTER_ICON: Record<Disaster, StaticImageData> = { giong_set: giongSet, lu_tuyet_tan: luTuyetTan, mua_dam: muaDam, ret_muon: retMuon, sat_lo: satLo };
export const BOSS_ICON = boss;
export const MAP_ICON = map;
