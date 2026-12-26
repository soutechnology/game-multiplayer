import { SHIP, isShip, type Troop } from "@game/shared";

/** Loại thuyền chưa có hình riêng thì mượn hình chiếc cơ bản cùng vai. Thêm gói vào assets/quan_khoi và assets/hinh là game tự đổi sang hình riêng. */
export const pictureOf = (code: string): string =>
  isShip(code as Troop) && !__MODELLED__.includes(code) ? SHIP[code as keyof typeof SHIP].role : code;
