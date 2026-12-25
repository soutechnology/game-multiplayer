import type { StaticImageData } from "next/image";
import type { Resource } from "@game/shared";
import da from "../../../assets/bieu_tuong/da.webp";
import go from "../../../assets/bieu_tuong/go.webp";
import luong from "../../../assets/bieu_tuong/luong.webp";
import quang from "../../../assets/bieu_tuong/quang.webp";
import minutes from "../../../assets/bieu_tuong/thoi_gian.webp";

export const ICON: Record<Resource | "minutes", StaticImageData> = { luong, go, da, quang, minutes };
