import { SHIP, isFlyer, isShip, type Troop } from "@game/shared";

/** Loại thuyền chưa có hình riêng thì mượn hình chiếc cơ bản cùng vai, quân bay thì mượn trinh sát cưỡi thú cánh da. Trên bản đồ, đạo quân thuộc các loại này vẽ bằng hình riêng trong assets/hinh (xem actor.ts), thêm gói vào assets/quan_khoi thì có đủ hoạt cảnh. */
export const pictureOf = (code: string): string =>
  __MODELLED__.includes(code) || __RIGGED__.includes(code) ? code : isShip(code as Troop) ? SHIP[code as keyof typeof SHIP].role : isFlyer(code as Troop) ? "trinh_sat" : code;
