import type { StaticImageData } from "next/image";
import type { Resource } from "@game/shared";
import da from "../../../assets/svg/icon_da.svg";
import go from "../../../assets/svg/icon_go.svg";
import luong from "../../../assets/svg/icon_luong.svg";
import quang from "../../../assets/svg/icon_quang.svg";
import minutes from "../../../assets/svg/icon_thoi_gian.svg";

export const ICON: Record<Resource | "minutes", StaticImageData> = { luong, go, da, quang, minutes };
