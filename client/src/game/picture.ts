import { SHIP, isFlyer, isShip, type Building, type Troop } from "@game/shared";

/** Loại thuyền chưa có hình riêng thì mượn hình chiếc cơ bản cùng vai, quân bay thì mượn trinh sát cưỡi thú cánh da. Thêm gói vào assets/quan_khoi và assets/hinh là game tự đổi sang hình riêng. */
export const pictureOf = (code: string): string =>
  __MODELLED__.includes(code) ? code : isShip(code as Troop) ? SHIP[code as keyof typeof SHIP].role : isFlyer(code as Troop) ? "trinh_sat" : code;

/** Vách Tổ chưa có hình riêng nên mượn hình một nhà khác. Có hình rồi thì xóa dòng này. */
const BORROWED: Partial<Record<Building, Building>> = { vach_to: "trai_cung" };
export const houseArt = (id: Building): Building => BORROWED[id] ?? id;
