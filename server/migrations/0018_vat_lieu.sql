-- Up Migration
-- Đặc sản đặt tên theo vùng được gộp thành vật liệu theo loại đất. Đồ người chơi đang có cộng dồn sang tên mới, không mất món nào.
CREATE FUNCTION pg_temp.vat_lieu(vung text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN vung IN ('moc_khe', 'suong_lam') THEN 'nhua_cay'
    WHEN vung IN ('thach_ban', 'bua_roi', 'co_dong', 'gio_man') THEN 'da_phien'
    WHEN vung IN ('vinh_hai_dang', 'song_muoi', 'tau_dam', 'guong_sot') THEN 'go_noi'
    WHEN vung IN ('gio_ngua', 'vo_da', 'co_rach') THEN 'sung_thu'
    WHEN vung IN ('gio_kho', 'oc_dao_cam', 'cat_lun') THEN 'cat_min'
    WHEN vung IN ('co_thu', 'pho_chim') THEN 'bun_den'
    WHEN vung IN ('rung_san_ho', 'dong_vo_oc') THEN 'san_ho_nhon'
    WHEN vung = 'bien' THEN 'xuong_ca'
  END
$$;
CREATE FUNCTION pg_temp.gop(dac_san jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(jsonb_object_agg(ten, tong), '{}') FROM (
    SELECT pg_temp.vat_lieu(key) AS ten, sum(value::numeric) AS tong FROM jsonb_each_text(dac_san) WHERE pg_temp.vat_lieu(key) IS NOT NULL GROUP BY 1
  ) AS g
$$;
CREATE FUNCTION pg_temp.nhat_kem(dac_san jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_object('material', pg_temp.vat_lieu(dac_san->>'region'), 'count', dac_san->'count')
$$;

UPDATE camps SET lore = (lore - 'specials') || jsonb_build_object('materials', pg_temp.gop(lore->'specials')) WHERE lore ? 'specials';
-- Mẻ đang luyện hay học giữ số đã trả, để hủy giữa chừng thì trả lại đúng thứ.
UPDATE camps SET jobs = (
  SELECT jsonb_agg(CASE WHEN viec ? 'specials' THEN (viec - 'specials') || jsonb_build_object('materials', pg_temp.gop(viec->'specials')) ELSE viec END ORDER BY thu_tu)
  FROM jsonb_array_elements(jobs) WITH ORDINALITY AS j (viec, thu_tu)
) WHERE jsonb_path_exists(jobs, '$[*].specials');
-- Đạo quân đang mang đồ về, và nhật ký thu thập.
UPDATE units SET army = jsonb_set(army, '{load}', ((army->'load') - 'special') || jsonb_build_object('extra', pg_temp.nhat_kem(army#>'{load,special}'))) WHERE army#>'{load,special}' IS NOT NULL;
UPDATE reports SET body = (body - 'special') || jsonb_build_object('extra', pg_temp.nhat_kem(body->'special')) WHERE body ? 'special';

-- Down Migration
-- Không biết món nào từng lấy ở vùng nào, nên mỗi vật liệu quay về một vùng cùng loại đất.
CREATE FUNCTION pg_temp.vung(vat_lieu text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE vat_lieu
    WHEN 'nhua_cay' THEN 'moc_khe' WHEN 'da_phien' THEN 'thach_ban' WHEN 'go_noi' THEN 'vinh_hai_dang' WHEN 'sung_thu' THEN 'gio_ngua'
    WHEN 'cat_min' THEN 'gio_kho' WHEN 'bun_den' THEN 'co_thu' WHEN 'san_ho_nhon' THEN 'rung_san_ho' WHEN 'xuong_ca' THEN 'bien'
  END
$$;
CREATE FUNCTION pg_temp.tach(vat_lieu jsonb) RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(jsonb_object_agg(pg_temp.vung(key), value), '{}') FROM jsonb_each(vat_lieu) WHERE pg_temp.vung(key) IS NOT NULL
$$;
UPDATE camps SET lore = (lore - 'materials') || jsonb_build_object('specials', pg_temp.tach(lore->'materials')) WHERE lore ? 'materials';
UPDATE camps SET jobs = (
  SELECT jsonb_agg(CASE WHEN viec ? 'materials' THEN (viec - 'materials') || jsonb_build_object('specials', pg_temp.tach(viec->'materials')) ELSE viec END ORDER BY thu_tu)
  FROM jsonb_array_elements(jobs) WITH ORDINALITY AS j (viec, thu_tu)
) WHERE jsonb_path_exists(jobs, '$[*].materials');
UPDATE units SET army = jsonb_set(army, '{load}', ((army->'load') - 'extra') || jsonb_build_object('special', jsonb_build_object('region', pg_temp.vung(army#>>'{load,extra,material}'), 'count', army#>'{load,extra,count}'))) WHERE army#>'{load,extra}' IS NOT NULL;
UPDATE reports SET body = (body - 'extra') || jsonb_build_object('special', jsonb_build_object('region', pg_temp.vung(body#>>'{extra,material}'), 'count', body#>'{extra,count}')) WHERE body ? 'extra';
