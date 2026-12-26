import { GENERAL, type General } from "@game/shared";

/** chon: được chọn. xuat_quan: rời trại. ra_lenh: ra lệnh tướng giữa trận. */
export const LEADER_MOMENTS = ["chon", "xuat_quan", "ra_lenh", "thang", "thua"] as const;
export type LeaderMoment = (typeof LEADER_MOMENTS)[number];
/** hien: trùm lộ diện. danh: vào trận. yeu: gần hết máu. thang: quân người chơi thua hoặc hết giờ. guc: trùm bị hạ. */
export const BOSS_MOMENTS = ["hien", "danh", "yeu", "thang", "guc"] as const;
export type BossMoment = (typeof BOSS_MOMENTS)[number];
export const BOSS_VOICES = ["tuong_canh_nut", "co_muoi", "cua_ganh_cho", "song_tuong_bun", "nguoi_giu_day"] as const;
export type BossVoice = (typeof BOSS_VOICES)[number];

/**
 * Một câu nói. code là mã riêng của câu, dạng <ai>.<lúc>.<số>, ví dụ kieu_thanh_moc.thang.2. Tệp lồng tiếng đặt tên theo mã này.
 * Sửa chữ thì giữ nguyên chỗ của câu, thêm câu thì thêm vào cuối, để mã cũ không trỏ sang câu khác.
 */
export interface Line { code: string; name: string; portrait: string | null; text: string }

export const LEADER_LINES: Record<General, Record<LeaderMoment, readonly string[]>> = {
  kieu_thanh_moc: {
    chon: ["Suỵt. Nghe kìa, rừng đang thở.", "Cung đã căng dây. Cần tôi bắn gì nào?"],
    xuat_quan: ["Đi nhẹ thôi, đừng giẫm gãy mầm non.", "Rừng mở lối rồi. Theo tôi!"],
    ra_lenh: ["Mưa Lá! Bắn cho trời tối sầm lại!", "Buông dây! Lá rơi tới đâu, giặc ngã tới đó!"],
    thang: ["Rồi cây sẽ lại mọc ở chỗ này.", "Xong rồi. Nhặt tên về, đừng bỏ phí mũi nào."],
    thua: ["Gãy cành thôi, gốc vẫn còn.", "Tôi bắn vội quá. Lần tới tôi sẽ đợi."],
  },
  do_thach_kien: {
    chon: ["Gọi lão à? Lão vẫn đứng đây, có đi đâu đâu.", "Búa này nhiều tuổi hơn cả trại đấy. Xây hay đập nào?"],
    xuat_quan: ["Bước chậm mà chắc. Đá có bao giờ phải chạy đâu.", "Vác khiên lên! Lão đi đầu."],
    ra_lenh: ["Dựng Vách! Một bước cũng không lùi!", "Ghép khiên lại! Cho chúng húc vào đá!"],
    thang: ["Thấy chưa? Xếp cho kỹ thì chẳng ai xô nổi.", "Đặt một hòn đá ở đây, cho con cháu còn nhớ."],
    thua: ["Vách đổ thì lão xếp lại. Xếp cả đời, quen tay rồi.", "Lưng lão còn thẳng. Về trại, mai dựng tiếp."],
  },
  le_hai_trieu: {
    chon: ["Đèn còn sáng là còn người đợi. Ta đi đâu đây?", "Tôi đếm đủ người rồi. Đi bao nhiêu, về bấy nhiêu."],
    xuat_quan: ["Ngoái lại nhìn ngọn đèn một cái, rồi đi thôi.", "Lên đường! Con nước không đợi ai đâu."],
    ra_lenh: ["Đèn Về! Ai ngã, cứ nhìn ánh đèn mà đứng dậy!", "Giơ đèn lên! Không bỏ ai lại hết!"],
    thang: ["Thắng rồi. Điểm danh đi, tôi muốn nghe đủ tên.", "Nâng đèn cao lên, cho ở nhà biết mình sắp về."],
    thua: ["Dìu nhau về. Đèn tôi vẫn thắp.", "Thua một con sóng, chưa thua cả biển."],
  },
  ma_phi_van: {
    chon: ["Đứng yên thêm chút nữa là tôi mọc rễ mất!", "Nói nhanh lên, gió sắp đổi chiều rồi."],
    xuat_quan: ["Thúc Gió! Ai tới sau thì ăn bụi nhé!", "Lên yên! Chân trời kia, tôi lấy trước!"],
    ra_lenh: ["Đừng dừng lại! Lao thẳng qua chúng!", "Nhanh nữa lên! Cho chúng chém vào gió!"],
    thang: ["Xong rồi à? Tôi còn chưa kịp thở gấp.", "Giặc tan rồi, gió vẫn thổi. Đi tiếp chứ?"],
    thua: ["Ngã thì leo lên lại. Có gì đâu!", "Lần này chúng nhanh hơn. Không có lần hai đâu."],
  },
  sa_nhuoc_lan: {
    chon: ["Cát vừa kể tôi nghe một chuyện. Muốn nghe không?", "Cẩn thận, bầu này đựng lửa chứ không đựng nước."],
    xuat_quan: ["Đi lúc cát còn nguội. Tới trưa là bỏng chân đấy.", "Dưới đường này có chuyện cũ. Vừa đi vừa tìm."],
    ra_lenh: ["Bầu Lửa! Ném vào chỗ đông nhất!", "Cháy lên! Cháy cho cát cũng phải chảy ra!"],
    thang: ["Tro nguội rồi. Để xem bên dưới có gì.", "Cát sẽ nhớ trận này. Tôi cũng vậy."],
    thua: ["Cát vùi được dấu chân, không vùi được tôi.", "Lửa tắt nhưng than còn đỏ. Cứ đợi đấy."],
  },
  lam_truc_vi: {
    chon: ["Sào có thẳng thì lòng mới yên. Ta nghe đây.", "Đợi ta vót xong cây này. Rồi, đi được rồi."],
    xuat_quan: ["Giữ hàng. Một cây thì gãy, một rừng thì không.", "Mũi sào hướng về phía trước. Tiến!"],
    ra_lenh: ["Rừng Sào! Để xem con thú nào dám nhảy vào!", "Hạ sào, chống gót! Cho chúng tự lao vào mũi nhọn!"],
    thang: ["Rừng vẫn đứng. Kẻ lao vào thì không.", "Thu sào. Cây nào cong thì vót lại."],
    thua: ["Tre rạp xuống là để bật dậy.", "Hàng ta hở một chỗ. Ta nhớ chỗ đó rồi."],
  },
  ho_ne_sinh: {
    chon: ["Hề hề, rửa mặt làm gì, lát nữa lại lấm.", "Bùn mát lắm. Xuống đây nói chuyện."],
    xuat_quan: ["Cởi giày ra! Đường này đi giày chỉ tổ vướng.", "Cứ nhìn bọt bùn mà đi, đừng nhìn đường."],
    ra_lenh: ["Kéo Lún! Mời các vị xuống đây với ta!", "Giậm mạnh vào! Cho đất nuốt chân chúng!"],
    thang: ["Bùn no rồi. Hề hề, về thôi.", "Đứng cao hay đứng thấp, lún rồi cũng như nhau."],
    thua: ["Mới lấm đầu thôi, chưa chìm. Kéo ta lên nào!", "Chậc, hôm nay bùn hơi khô."],
  },
  trinh_bach_lang: {
    chon: ["Dây chão của ta chưa để tuột con mồi nào.", "Biển dạy ta hai điều: biết đợi và biết giữ."],
    xuat_quan: ["Nhổ neo! Con nước này là của ta.", "Buộc dây cho chắc. Chuyến này cá lớn đấy."],
    ra_lenh: ["Thả Neo! Không kẻ nào được rời khỏi đây!", "Phóng lao! Ghì dây! Giữ chúng lại!"],
    thang: ["Kéo lưới lên. Hôm nay đầy khoang.", "Sóng lặng rồi. Cuộn dây lại, anh em."],
    thua: ["Đứt một sợi thôi. Ta còn cả cuộn.", "Biển đánh ngã ta nhiều lần rồi. Lần nào ta cũng quay lại."],
  },
  quach_mai: {
    chon: ["Ai gọi đấy? To lên, mai cua bịt tai ta rồi!", "Gõ thử vào mai này xem. Đau tay chưa?"],
    xuat_quan: ["Tránh đường! Đoàn này không biết rẽ đâu!", "Cua thì bò ngang, còn ta húc thẳng!"],
    ra_lenh: ["Húc Đổ! Một phát thôi, cho sập hết!", "Cúi đầu xuống! Húc!"],
    thang: ["Ha ha! Mai ta còn chưa xước!", "Đổ hết rồi à? Ta mới khởi động thôi mà!"],
    thua: ["Nứt mai thôi! Lột xác xong ta còn cứng hơn!", "Đau đấy. Nhưng chúng cũng đau, phải không?"],
  },
  cat_tham: {
    chon: ["Đừng bước sang trái.", "Ta đào. Chúng rơi. Đơn giản vậy thôi."],
    xuat_quan: ["Đi theo dấu chân ta. Đúng từng dấu một.", "Mang xẻng theo. Giáo thì tùy."],
    ra_lenh: ["Sập Hố!", "Bước thêm bước nữa đi. Đúng rồi, chỗ đó."],
    thang: ["Lấp hố lại. Đừng để thú hoang ngã vào.", "Chúng cứ nhìn trời. Đáng ra phải nhìn đất."],
    thua: ["Hố nông quá. Lần sau ta đào sâu hơn.", "Cứ để chúng tưởng ta đi rồi."],
  },
  vong_trieu: {
    chon: ["Ta nghe tiếng nước trước khi nghe tiếng ngươi.", "Triều lên rồi triều rút. Ngươi muốn đi con nước nào?"],
    xuat_quan: ["Nước đã chuyển. Ta đi cùng nó.", "Đừng đánh với mùa. Hãy để mùa đánh cùng ta."],
    ra_lenh: ["Thuận Mùa! Mưa nắng gì cũng về phe ta!", "Hãy để con nước cuốn các ngươi đi!"],
    thang: ["Nước rút, để lại những gì đáng ở lại.", "Lặng rồi. Nghe không? Biển đang hát đấy."],
    thua: ["Triều nào cũng có lúc rút.", "Nước lùi một bước là để lấy đà."],
  },
  mac_ung_phong: {
    chon: ["Suỵt. Con cắt của ta đang nghe gió.", "Từ trên kia nhìn xuống, ai cũng bé như nhau."],
    xuat_quan: ["Thả dây chân! Để chúng tự bay lên!", "Bám lấy cột khí nóng mà lên. Đừng đập cánh vội."],
    ra_lenh: ["Bổ Nhào! Lao thẳng vào mặt đám cung thủ!", "Khép cánh lại! Cho chúng khỏi kịp giương cung!"],
    thang: ["Gọi chim về tay. Hôm nay thưởng thịt tươi.", "Chúng ngẩng đầu lên thì đã muộn."],
    thua: ["Bay cao lên! Ra khỏi tầm tên ngay!", "Rụng mất nhiều lông rồi. Mùa sau lại mọc."],
  },
  dinh_lac_nham: {
    chon: ["Đá này ta chọn cả buổi sáng đấy.", "Muốn thả trúng thì phải kiên nhẫn. Ta có thừa."],
    xuat_quan: ["Quắp cho chắc! Rơi giữa đường là phí đá.", "Bay chậm thôi. Đá nặng, đường còn dài."],
    ra_lenh: ["Đá Dồn! Thả hết xuống cùng một chỗ!", "Buông vuốt! Cho chúng nghe núi đổ!"],
    thang: ["Nhặt đá lại. Hòn nào còn tròn thì dùng tiếp.", "Vách nào rồi cũng nứt."],
    thua: ["Bỏ đá lại, nhẹ cánh mà về!", "Hết đá rồi. Về núi đẽo thêm."],
  },
  ta_nhiet_van: {
    chon: ["Trời nóng thì cánh mới nhẹ. Ta thích nắng.", "Ai mỏi cánh thì cứ tựa vào ta."],
    xuat_quan: ["Đợi cát nóng lên đã. Rồi gió sẽ tự nâng mình.", "Bay sát nhau. Con khỏe chắn gió cho con yếu."],
    ra_lenh: ["Nâng Cánh! Không ai được rơi lúc này!", "Hơi nóng lên rồi, dang rộng cánh ra!"],
    thang: ["Đếm lại xem đủ đôi đủ cặp chưa.", "Đáp xuống chỗ râm. Cho chim uống trước."],
    thua: ["Dìu con bị thương về trước!", "Gió đổi rồi. Lượn về, đừng cố."],
  },
  dang_yen_ba: {
    chon: ["Gió đang thuận. Nói mau kẻo lỡ.", "Mũi thuyền ta mỏng, nhưng mắt ta sắc."],
    xuat_quan: ["Chèo nhẹ tay! Lướt như én, đừng quẫy như cá.", "Theo vệt nước của ta. Đừng để sóng kịp khép."],
    ra_lenh: ["Tạt Mạn! Áp sát sườn, đánh vào chỗ mỏng nhất!", "Cắt ngang! Mạn thuyền chúng không có giáp đâu!"],
    thang: ["Én đã qua, mặt nước lại phẳng.", "Chúng quay mũi chậm quá. Ta đợi mãi."],
    thua: ["Rút theo dòng xiết! Chúng không đuổi kịp đâu.", "Ướt cánh rồi. Hong khô lại bay."],
  },
  bui_cu_moc: {
    chon: ["Gỗ tốt thì nổi, người chắc thì đứng. Gọi ta có việc gì?", "Bè ta còn chỗ. Ai lên thì lên."],
    xuat_quan: ["Buộc chặt vào! Bè này đi chậm, nhưng không lật.", "Hạ bè! Để sóng tự tránh đường."],
    ra_lenh: ["Khóa Bè! Ghép lại, không cho chiếc nào lọt!", "Chặn mạn! Thuyền nhỏ chạy đâu cho thoát!"],
    thang: ["Bè vẫn nguyên. Đếm lại dây rồi về.", "Vớt gỗ của chúng lên. Còn dùng được khối."],
    thua: ["Đứt dây thôi, gỗ vẫn còn. Buộc lại.", "Bè vỡ thì ta ôm khúc gỗ mà về."],
  },
};

export const BOSS_LINES: Record<BossVoice, { name: string; lines: Record<BossMoment, readonly string[]> }> = {
  tuong_canh_nut: { name: "Tượng Canh Nứt", lines: {
    hien: ["Dừng... lại. Ba trăm năm... chưa ai qua được đây.", "Khẩu lệnh. Nói... khẩu lệnh."],
    danh: ["Sai khẩu lệnh. Nghiền nát.", "Đá không biết đau. Các ngươi thì có."],
    yeu: ["Vết nứt... lan tới tim rồi. Vẫn... phải gác."],
    thang: ["Không ai qua. Lệnh... vẫn còn."],
    guc: ["Hết... phiên gác rồi sao? Ai... thay ta?"],
  } },
  co_muoi: { name: "Bầy Cò Muối", lines: {
    hien: ["Quác! Muối của bầy! Đất của bầy! Trời của bầy!", "Ngàn đôi cánh, một cơn đói. Chạy đi, lũ hai chân!"],
    danh: ["Mổ mắt trước! Mổ mắt trước!", "Bầy đổi hướng đây! Có theo kịp không? Quác!"],
    yeu: ["Cánh nặng quá... Muối đóng đầy cánh rồi..."],
    thang: ["Quác quác! Xương các ngươi sẽ trắng như muối!"],
    guc: ["Bầy tan rồi... Gió ơi, chở bọn ta về..."],
  } },
  cua_ganh_cho: { name: "Cua Gánh Chợ", lines: {
    hien: ["Chợ họp đây! Mua gì cũng được, trả bằng xương nhé!", "Ba trăm năm chưa có khách. Vào đi, đừng hòng ra!"],
    danh: ["Kẹp đứt một chân, tính rẻ cho nửa giá!", "Trèo lên mai à? Ta lắc cho rơi hết!"],
    yeu: ["Khoan, khoan! Gãy chân ta thì đổ cả chợ!"],
    thang: ["Cảm ơn quý khách! Giáo mác cứ để lại ở cửa nhé!"],
    guc: ["Dẹp... dẹp chợ thôi. Hàng đấy... lấy hết đi."],
  } },
  song_tuong_bun: { name: "Song Tướng Bùn", lines: {
    hien: ["Ta đầu này, nó đầu kia. Ngươi chạy đi đâu?", "Một kẻ ngã, một kẻ dựng dậy. Ngươi giết được mấy lần?"],
    danh: ["Cứ đánh ta đi! Nó sẽ nặn ta lại từ đầu!", "Bùn này từng là lính của cả năm phe đấy!"],
    yeu: ["Khoan ngã đã! Đợi ta với!"],
    thang: ["Chìm xuống đi. Dưới này còn rộng chỗ lắm."],
    guc: ["Lần này... cả hai cùng ngã. Cuối cùng... cũng được nghỉ."],
  } },
  nguoi_giu_day: { name: "Người Giữ Đáy", lines: {
    hien: ["Ta đã dìm cả thế gian này một lần. Cần thì ta sẽ làm lại.", "Quay về đi. Các ngươi không biết nước đang đè lên thứ gì đâu."],
    danh: ["Nước dâng! Đứng cho vững, nếu còn đứng được!", "Xoáy đi! Cuốn hết tiếng ồn này xuống đáy!"],
    yeu: ["Tay ta mỏi rồi... Nhưng ta buông ra thì nó lên mất."],
    thang: ["Ngủ đi. Dưới đáy yên hơn trên đó nhiều."],
    guc: ["Vậy thì... từ nay các ngươi giữ cửa."],
  } },
};

/** Mỗi người mỗi lúc nhớ đã nói tới câu nào, để các câu thay phiên nhau. */
const turns = new Map<string, number>();
function pick(who: string, moment: string, name: string, portrait: string | null, texts: readonly string[]): Line {
  const key = `${who}.${moment}`;
  const turn = turns.get(key) ?? 0;
  turns.set(key, (turn + 1) % texts.length);
  return { code: `${key}.${turn + 1}`, name, portrait, text: texts[turn]! };
}

export const leaderLine = (general: General, moment: LeaderMoment): Line =>
  pick(general, moment, GENERAL[general].name, `/tuong/${general}.webp`, LEADER_LINES[general][moment]);
export const bossLine = (boss: BossVoice, moment: BossMoment): Line =>
  pick(boss, moment, BOSS_LINES[boss].name, null, BOSS_LINES[boss].lines[moment]);

/** Mọi câu trong game, để đem đi lồng tiếng. */
export function allLines(): { code: string; name: string; moment: string; text: string }[] {
  const list = (who: string, name: string, lines: Record<string, readonly string[]>) =>
    Object.entries(lines).flatMap(([moment, texts]) => texts.map((text, i) => ({ code: `${who}.${moment}.${i + 1}`, name, moment, text })));
  return [
    ...Object.entries(LEADER_LINES).flatMap(([id, lines]) => list(id, GENERAL[id as General].name, lines)),
    ...Object.entries(BOSS_LINES).flatMap(([id, { name, lines }]) => list(id, name, lines)),
  ];
}
