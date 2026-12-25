-- Up Migration
-- Trại lớn lên theo năm nghề thay cho cấp Lều Thủ Lĩnh. Trại đang có được đổi sang, không trại nào yếu đi:
--   cấp Lều cao nhất từng đạt đổi ra Bậc Trại theo bảng trong docs/phat-trien-trai.md, chia đều cho năm nghề;
--   mỗi nhà nhận cỡ nhỏ nhất mà công suất không thua cấp cũ; việc nâng cấp đang chạy dở thì tính là xong.
ALTER TABLE camps ADD COLUMN craft jsonb;

-- Bảng cỡ trại 1 đến 25: Bậc Trại cần có, sức chứa, điểm mỗi chuyến, sản lượng. Giống MAIN_ROWS và SCALE_MARKS trong shared.
CREATE OR REPLACE FUNCTION pg_temp.scale_row(level int, OUT marks int, OUT capacity int, OUT trip int, OUT output int) LANGUAGE sql IMMUTABLE AS $$
  SELECT (ARRAY[0,2,4,6,8,10,12,14,16,18,20,22,24,27,30,33,36,39,42,45,48,51,54,57,60])[level],
    (ARRAY[300,400,500,650,800,1000,1200,1450,1700,2000,2300,2650,3000,3400,3800,4300,4800,5300,5900,6500,7200,7900,8600,9300,10000])[level],
    (ARRAY[3000,3600,4200,5000,5900,7000,8300,9800,12000,14000,16000,19000,23000,27000,32000,38000,45000,54000,64000,75000,89000,110000,130000,150000,180000])[level],
    (ARRAY[150,180,210,250,290,340,400,480,560,670,790,930,1100,1300,1500,1800,2100,2500,3000,3500,4100,4800,5700,6800,8000])[level]
$$;

-- Cỡ nhà thay cho một cấp nhà cũ, trong trại từng có Lều cấp main.
CREATE OR REPLACE FUNCTION pg_temp.size_of(building text, level int, main int) RETURNS int LANGUAGE plpgsql IMMUTABLE AS $$
DECLARE
  was record;
  now_ record;
  share numeric;
BEGIN
  IF level <= 0 THEN RETURN 0; END IF;
  IF building IN ('nha_chinh', 'nha_lien_minh', 'dai_tuong') THEN RETURN 1; END IF;
  IF building = 'hoc_vien' THEN RETURN 3; END IF;
  SELECT * INTO was FROM pg_temp.scale_row(level);
  SELECT * INTO now_ FROM pg_temp.scale_row(main);
  share := CASE
    WHEN building IN ('ruong', 'xuong_go', 'mo_da', 'mo_quang') THEN was.output::numeric / now_.output
    WHEN building = 'kho' THEN was.trip::numeric / now_.trip
    ELSE was.capacity::numeric / now_.capacity END;
  RETURN CASE WHEN share <= 0.5 THEN 1 WHEN share <= 0.75 THEN 2 ELSE 3 END;
END $$;

DO $$
DECLARE
  crafts constant text[] := ARRAY['hai_luom', 'san_danh', 'che_tac', 'do_duong', 'quay_quan'];
  weight constant jsonb := '{"nha_chinh":1,"tuong":0.4,"ruong":0.1,"xuong_go":0.1,"mo_da":0.1,"mo_quang":0.1,"trai_bo":0.25,"trai_cung":0.25,"trai_ky":0.25,"benh_xa":0.2,"kho":0.15,"hoc_vien":0.5,"nha_lien_minh":0.15,"dai_tuong":0.15}';
  nothing constant jsonb := '{"hai_luom":0,"san_danh":0,"che_tac":0,"do_duong":0,"quay_quan":0}';
  -- Nhận hết thưởng một chương cũ thì chương mới cùng số cũng coi như đã nhận.
  old_chapters constant jsonb := '[
    ["ruong_1","xuong_go_1","tuong_1","nha_chinh_2","trai_bo_1","trained_20","wins_1","trips_1"],
    ["trai_bo_2","tuong_2","nha_chinh_3","benh_xa_1","healed_1","mo_da_1","scouted_60","benh_xa_3","nha_chinh_4","armiesOut_2","nha_lien_minh_1","wins_5","nha_lien_minh_3","nha_chinh_5"],
    ["hoc_vien_1","hoc_vien_5","nha_chinh_6","tier_2","trainedTier2_200","trai_cung_1","trai_cung_3","nha_chinh_7","kho_1","bestBeast_5","nha_chinh_8","both_devices"],
    ["trai_ky_1","nha_chinh_9","dai_tuong_1","nha_chinh_10","mo_quang_1"]]';
  new_chapters constant jsonb := '[
    ["ruong_1","xuong_go_1","trai_bo_1","trained_20","wins_1","trips_1","marks_1","marks_2"],
    ["tidied_1","benh_xa_1","healed_1","scouted_60","marks_4","mo_da_1","nha_lien_minh_1","friends_1","wins_3","quirks_1","marks_6","armiesOut_2"],
    ["hoc_vien_1","trai_cung_1","tuong_1","marks_10","tier_2","trainedTier2_200","kho_1","bestBeast_5","both_devices"],
    ["craft_5","size_2","trai_ky_1","dai_tuong_1","leaders_2","marks_16","quirks_2"]]';
  camp record;
  job jsonb;
  house text;
  best jsonb;
  level int;
  size int;
  main int;
  marks int;
  learned int;
  ranks int[];
  least int;
  houses jsonb;
  work jsonb;
  kept jsonb;
  quests jsonb;
  power_was numeric;
  power_now numeric;
BEGIN
  FOR camp IN SELECT * FROM camps LOOP
    best := coalesce(camp.war->'best', '{}');
    houses := camp.buildings;
    learned := camp.economy;
    work := '[]';
    power_was := camp.economy * 600;
    power_now := 0;
    FOR house IN SELECT jsonb_object_keys(houses) LOOP
      power_was := power_was + 40 * (houses#>>ARRAY[house, 'level'])::numeric ^ 2 * (weight->>house)::numeric;
    END LOOP;

    FOR job IN SELECT * FROM jsonb_array_elements(camp.jobs) LOOP
      IF job->>'kind' = 'build' AND (houses#>>ARRAY[job->>'building', 'level'])::int > 0 THEN
        houses := jsonb_set(houses, ARRAY[job->>'building', 'level'], to_jsonb((houses#>>ARRAY[job->>'building', 'level'])::int + 1));
      ELSIF job->>'kind' = 'study' AND job->>'study' = 'doi_song' THEN
        learned := learned + 1;
      ELSE
        work := work || jsonb_build_array(job - 'study');
      END IF;
    END LOOP;

    main := greatest((houses#>>'{nha_chinh,level}')::int, coalesce((best->>'nha_chinh')::int, 1), 1);
    -- Mỗi bậc nghiên cứu đời sống là 3% thu thập, bằng hai cấp Hái lượm. Phần còn lại lần lượt cho nghề đang thấp nhất.
    SELECT greatest(r.marks, least(20, 2 * learned)) INTO marks FROM pg_temp.scale_row(main) r;
    ranks := ARRAY[least(marks, 20, 2 * learned), 0, 0, 0, 0];
    FOR i IN 1..marks - ranks[1] LOOP
      least := 1;
      FOR c IN 2..5 LOOP IF ranks[c] < ranks[least] THEN least := c; END IF; END LOOP;
      ranks[least] := ranks[least] + 1;
    END LOOP;

    kept := '{}';
    FOR house IN SELECT jsonb_object_keys(houses) LOOP
      level := (houses#>>ARRAY[house, 'level'])::int;
      IF best ? house AND house <> 'nha_chinh' THEN
        kept := kept || jsonb_build_object(house, pg_temp.size_of(house, (best->>house)::int, main));
      END IF;
      size := pg_temp.size_of(house, level, main);
      houses := jsonb_set(houses, ARRAY[house, 'level'], to_jsonb(size));
      power_now := power_now + 40 * main ^ 2 * (weight->>house)::numeric * CASE WHEN house = 'nha_chinh' THEN 1 ELSE (ARRAY[0, 0.5, 0.75, 1])[size + 1] END;
    END LOOP;

    quests := camp.claimed;
    FOR i IN 0..3 LOOP
      IF camp.claimed @> (old_chapters->i) THEN quests := quests || (new_chapters->i); END IF;
    END LOOP;
    SELECT coalesce(jsonb_agg(DISTINCT q), '[]') INTO quests FROM jsonb_array_elements(quests) q
      WHERE EXISTS (SELECT FROM jsonb_array_elements(new_chapters) c WHERE c @> jsonb_build_array(q));

    UPDATE camps SET
      buildings = houses, jobs = work, claimed = quests,
      war = (camp.war - 'command') || jsonb_build_object('best', kept),
      stats = camp.stats || jsonb_build_object('tidied', 0, 'friends', (SELECT count(*) FROM alliance_members m WHERE m.player_id = camp.player_id)),
      craft = jsonb_build_object(
        'ranks', (SELECT jsonb_object_agg(c, ranks[i]) FROM unnest(crafts) WITH ORDINALITY AS t(c, i)), 'points', nothing, 'today', nothing, 'day', 0, 'once', '[]'::jsonb, 'helps', 0,
        'quirks', '[]'::jsonb, 'swapped', false, 'resplit', marks > 0, 'found', '[]'::jsonb, 'doubleUntil', 0)
      WHERE player_id = camp.player_id;

    -- Bảng tăng trưởng tuần này so với lực chiến đầu tuần, nên phần chênh do đổi cách tính phải cộng vào mốc.
    UPDATE rank_weeks SET base = greatest(1, base + round(power_now - power_was)), peak = greatest(1, peak + round(power_now - power_was)) WHERE player_id = camp.player_id;
  END LOOP;
END $$;

ALTER TABLE camps ALTER COLUMN craft SET NOT NULL, DROP COLUMN economy;

-- Điều kiện gửi viện trợ mà quản trị viên đã đặt: cấp Lều đổi ra Bậc Trại, cả trong nhật ký.
CREATE OR REPLACE FUNCTION pg_temp.aid_rule(value jsonb) RETURNS jsonb LANGUAGE sql AS $$
  SELECT CASE WHEN value ? 'level' THEN (value - 'level') || jsonb_build_object('marks', (pg_temp.scale_row((value->>'level')::int)).marks) ELSE value END
$$;
UPDATE server_settings SET value = pg_temp.aid_rule(value) WHERE key = 'vien_tro';
UPDATE setting_changes SET before = pg_temp.aid_rule(before), after = pg_temp.aid_rule(after) WHERE key = 'vien_tro';

-- Down Migration
-- Quay về cấp Lều gần đúng: nhà nhận cấp theo cỡ trại, cỡ nhỏ và vừa thì thấp hơn. Bậc đời sống tính lại từ nghề Hái lượm.
ALTER TABLE camps ADD COLUMN economy integer NOT NULL DEFAULT 0;
UPDATE camps SET
  economy = least(10, (craft#>>'{ranks,hai_luom}')::int / 2),
  buildings = (
    SELECT jsonb_object_agg(key, value || jsonb_build_object('level', CASE
      WHEN key = 'nha_chinh' THEN main.level WHEN (value->>'level')::int = 0 THEN 0
      ELSE greatest(1, main.level * (1 + (value->>'level')::int) / 4) END))
    FROM jsonb_each(buildings)),
  war = (war - 'best') || '{"best": {}, "command": null}',
  jobs = (SELECT coalesce(jsonb_agg(CASE WHEN job->>'kind' = 'study' THEN job || '{"study": "bac_linh"}' ELSE job END), '[]') FROM jsonb_array_elements(jobs) job)
FROM (
  SELECT player_id AS id, (SELECT count(*) FROM unnest(ARRAY[0,2,4,6,8,10,12,14,16,18,20,22,24,27,30,33,36,39,42,45,48,51,54,57,60]) need
    WHERE need <= (SELECT sum(value::int) FROM jsonb_each_text(craft->'ranks')))::int AS level FROM camps
) main WHERE main.id = player_id;
ALTER TABLE camps DROP COLUMN craft, ALTER COLUMN economy DROP DEFAULT;
UPDATE server_settings SET value = (value - 'marks') || jsonb_build_object('level', least(25, greatest(1, (value->>'marks')::int / 2 + 1))) WHERE key = 'vien_tro' AND value ? 'marks';
UPDATE setting_changes SET
  before = (before - 'marks') || jsonb_build_object('level', least(25, greatest(1, (before->>'marks')::int / 2 + 1))),
  after = (after - 'marks') || jsonb_build_object('level', least(25, greatest(1, (after->>'marks')::int / 2 + 1)))
WHERE key = 'vien_tro' AND before ? 'marks' AND after ? 'marks';
DELETE FROM server_settings WHERE key = 'nghe';
DELETE FROM setting_changes WHERE key = 'nghe';
