/**
 * Mọi hình nhân vật trên trang giới thiệu đi qua đây, nên đổi hình thì chỉ cần thay tệp trong assets/web/nv
 * (dựng bằng art/khoi/trang_dau/nhan_vat_web.py). `id` là mã tướng, loại quân, thú, hoặc trùm có tiền tố trum_.
 */
export const figure = (id: string) => `/web/nv/${id}.webp`;
export const thumb = (id: string) => `/web/nv/${id}_nho.webp`;
/** Song Tướng Bùn là hai tướng nên có hai hình. */
export const bossFigures = (boss: string): string[] => (boss === "song_tuong_bun" ? ["trum_song_tuong_bun_0", "trum_song_tuong_bun_1"] : [`trum_${boss}`]);
