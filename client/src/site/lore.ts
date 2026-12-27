import { BRANCH, BRANCHES, FLYER_ROLE_NAME, GENERAL, GENERALS, GROUND_NAME, HOME, HOME_LAND, FACTIONS, LAND_BONUS, REGION, RESOURCES, SHIP_ROLE_NAME, SIGNATURE, isFlyerRole, isShipRole, type Faction, type General, type Ground, type Leader, type Resource, type Role, type Troop } from "@game/shared";

/** Thủ lĩnh biểu tượng của từng phe, chọn sẵn khi người chơi chọn phe. */
export const LEADER_OF: Record<Faction, Leader> = { lam_uoc: "kieu_thanh_moc", thach_tran: "do_thach_kien", hai_dang: "le_hai_trieu", ky_nguyen: "ma_phi_van", sa_lu: "sa_nhuoc_lan" };
/** Thứ tự đứng trong cảnh mở đầu, trái sang phải. */
export const LINE_UP: readonly Faction[] = ["lam_uoc", "ky_nguyen", "hai_dang", "thach_tran", "sa_lu"];

/** Lời của phe, và người chơi kiểu nào thì hợp. Ý phải đúng với HOME_LAND, REGION và luật chơi. */
export const CREED: Record<Faction, { call: string; suits: string }> = {
  lam_uoc: { call: "Kẻ lạc vào rừng chẳng kịp thấy ai buông tên.", suits: "Hợp người mới, vì lúc đầu xây gì cũng cần thức ăn và gỗ." },
  thach_tran: { call: "Núi không biết lùi. Ta cũng vậy.", suits: "Hợp người chơi đường dài, vì muốn luyện lính bậc 3 trở lên thì cần đá lửa." },
  hai_dang: { call: "Đèn còn cháy thì không ai bị bỏ lại giữa sóng.", suits: "Hợp người mê sông nước, nhà ở sát bờ và sẵn gỗ để đóng thuyền." },
  ky_nguyen: { call: "Lúc nghe thấy tiếng vó thì đã muộn.", suits: "Hợp người thích đạo quân đông, vì lính ăn mỗi ngày mà nhà thì dư thức ăn." },
  sa_lu: { call: "Sa mạc nuốt kẻ vội vàng. Ta nằm dưới cát mà chờ.", suits: "Hợp người lì và thích phục kích. Đá dồi dào để nâng trại, đổi lại phải lo cái ăn." },
};

export interface Land {
  name: string; ground: Ground; strong: Resource; weak: Resource;
  /** Hái 100 phần thì được chừng này, ở thứ nhiều nhất và thứ hiếm nhất. */
  gain: number; loss: number;
  /** Độ dễ kiếm của từng thứ quanh nhà: số bãi của vùng nhân với phần cộng trừ. level: 1 là hiếm, 5 là nhiều; hơn cả bốn phe kia thì ghi "Nhiều nhất". */
  plenty: readonly { resource: Resource; amount: number; level: number; word: string }[];
  /** Lính riêng của phe, rồi tới quân chung đánh khỏe trên đất này. */
  local: Troop; fitting: readonly Troop[]; generals: readonly General[];
}
const WORDS = [[45, "Rất nhiều"], [25, "Khá nhiều"], [15, "Vừa đủ"], [10, "Ít"], [0, "Rất hiếm"]] as const;
const amountsOf = (faction: Faction): number[] => {
  const { strong, weak } = HOME_LAND[faction];
  return RESOURCES.map((resource, r) => REGION[HOME[FACTIONS.indexOf(faction)]!].mix[r]! * (1 + (resource === strong ? LAND_BONUS.strong : resource === weak ? LAND_BONUS.weak : 0)));
};
/** Lượng nhiều nhất của từng thứ trong năm vùng nhà. */
const MOST = RESOURCES.map((_, r) => Math.max(...FACTIONS.map((f) => amountsOf(f)[r]!)));
export const LAND_OF = Object.fromEntries(FACTIONS.map((faction, i): [Faction, Land] => {
  const { land } = REGION[HOME[i]!];
  const { name, strong, weak } = HOME_LAND[faction];
  return [faction, {
    name, ground: land, strong, weak, gain: Math.round(100 * (1 + LAND_BONUS.strong)), loss: Math.round(100 * (1 + LAND_BONUS.weak)),
    plenty: amountsOf(faction).map((amount, r) => {
      const rank = WORDS.findIndex(([least]) => amount >= least);
      const most = amount === MOST[r];
      return { resource: RESOURCES[r]!, amount, level: most ? 5 : 5 - rank, word: most ? "Nhiều nhất" : WORDS[rank]![1] };
    }),
    local: SIGNATURE[faction],
    fitting: BRANCHES.filter((b) => BRANCH[b].strong.includes(land)),
    generals: GENERALS.filter((g) => GENERAL[g].faction === faction),
  }];
})) as Record<Faction, Land>;
export const groundName = (ground: Ground) => GROUND_NAME[ground];

/** Sức của một loại quân bậc 1 trên thang 1 đến 5, so với mười loại quân chung. */
const HITS = { "Sức đánh": (t: Troop) => BRANCH[t].attack * BRANCH[t].rate, "Chịu đòn": (t: Troop) => BRANCH[t].hp * (1 + BRANCH[t].armor / 28), "Đi nhanh": (t: Troop) => BRANCH[t].speed };
export const strengthOf = (troop: Troop): [name: string, level: number][] => Object.entries(HITS).map(([name, of]) => {
  const all = BRANCHES.map(of);
  const least = Math.min(...all);
  return [name, 1 + Math.round((4 * (of(troop) - least)) / (Math.max(...all) - least))];
});

export const roleText = (role: Role) => (isShipRole(role) ? `thuyền ${SHIP_ROLE_NAME[role].toLowerCase()}` : isFlyerRole(role) ? `quân bay ${FLYER_ROLE_NAME[role].toLowerCase()}` : BRANCH[role].name);
/** Lệnh tướng lúc mới nhận, kỹ năng cấp 1 mạnh bằng một nửa mức tối đa. Cùng con số với màn xuất quân. */
export const orderText = (g: General) => {
  const { text, power, beats } = GENERAL[g];
  const at = (scale: number) => String(Math.round(power * scale * 100));
  const line = text.replaceAll("{p}", at(0.5)).replace("{b} nhịp", `${beats} nhịp`);
  return text.includes("{p}") ? `${line} Tối đa ${at(1)}% khi kỹ năng cấp 5.` : line;
};
