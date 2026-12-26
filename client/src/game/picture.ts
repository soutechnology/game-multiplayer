import { SHIP, isFlyer, isShip, type Troop } from "@game/shared";

/** Loại thuyền chưa có hình riêng thì mượn hình chiếc cơ bản cùng vai, quân bay thì mượn trinh sát cưỡi thú cánh da. Thêm gói vào assets/quan_khoi và assets/hinh là game tự đổi sang hình riêng. */
export const pictureOf = (code: string): string =>
  __MODELLED__.includes(code) ? code : isShip(code as Troop) ? SHIP[code as keyof typeof SHIP].role : isFlyer(code as Troop) ? "trinh_sat" : code;
