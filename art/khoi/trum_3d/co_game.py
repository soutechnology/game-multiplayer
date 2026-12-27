"""Cỡ và độ nhẹ của từng con khi đưa vào game.
cao: mét ứng với chiều cao 1 của mô hình; hoang: không theo phe nào nên không để màu xanh lam; tep: tên tệp cử động nếu khác mã;
mat, mat_do: số mặt của thân và của đồ; len: nâng khỏi đất bấy nhiêu mét; trung: giật mình lấy ở giây thứ mấy của cú ngã; dich: đòn đánh chạm đất ở giây thứ mấy."""
TRUM = dict(hoang=1, mat=40000, mat_do=12000)
CO = dict(
    **{ma: dict(cao=1.75) for ma in ('leo_tan', 'lan_da', 'tha_luoi', 'lua_bay', 'vui_cat', 'thoi_ong', 'vo_oc', 'goi_trieu', 'nguoi_lam')},
    cuop=dict(cao=1.75, hoang=1), cuop_duoc=dict(cao=1.75, hoang=1), chay_doi_me=dict(cao=1.65, hoang=1), chay_doi_ganh=dict(cao=1.7, hoang=1),
    cuoi_gio=dict(cao=2.35, mat=20000, mat_do=9000), cuoi_mai=dict(cao=2.1, mat=20000, mat_do=9000), trinh_sat=dict(cao=3.4, mat=20000, mat_do=9000),
    thu_gio=dict(cao=2.2, hoang=1, tep='thu_gio_game'), cua_dat=dict(cao=2.2, hoang=1), oc_bun=dict(cao=2.2, hoang=1), quan_reu=dict(cao=1.9, hoang=1),
    trum_tuong_canh_nut=dict(cao=5.4, tep='canh_nut', dich=0.94, **TRUM), trum_nguoi_giu_day=dict(cao=6.0, tep='giuday', dich=0.84, **TRUM), trum_co_muoi=dict(cao=9.0, dich=0.86, **TRUM),
    trum_cua_ganh_cho=dict(cao=6.4, dich=0.76, **TRUM), trum_song_tuong_bun_0=dict(cao=5.2, tep='bun0', dich=0.84, **TRUM), trum_song_tuong_bun_1=dict(cao=5.2, tep='bun1', dich=0.84, **TRUM),
)
