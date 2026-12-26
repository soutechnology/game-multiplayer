-- Up Migration
-- Năm quân vùng thành lính riêng của năm phe và có máu riêng. Bộ chỉ số quản trị viên đã lưu ghi sẵn máu cũ, nên phải đổi theo.
-- Ô nào quản trị viên đã tự chỉnh khác số cũ thì giữ nguyên.
UPDATE tunings SET body = jsonb_set(body, '{branch}', (
  SELECT jsonb_object_agg(quan, CASE WHEN m.moi IS NULL THEN chi_so ELSE jsonb_set(chi_so, '{hp}', to_jsonb(m.moi)) END)
  FROM jsonb_each(body->'branch') AS e(quan, chi_so)
  LEFT JOIN (VALUES ('leo_tan', 230, 215), ('lan_da', 280, 275), ('tha_luoi', 290, 280), ('lua_bay', 270, 290), ('vui_cat', 300, 290)) AS m(ma, cu, moi)
    ON m.ma = quan AND (chi_so->>'hp')::numeric = m.cu
)) WHERE jsonb_typeof(body->'branch') = 'object' AND body->'branch' <> '{}'::jsonb;

-- Down Migration
UPDATE tunings SET body = jsonb_set(body #- '{land,own}', '{branch}', (
  SELECT jsonb_object_agg(quan, CASE WHEN m.cu IS NULL THEN chi_so ELSE jsonb_set(chi_so, '{hp}', to_jsonb(m.cu)) END)
  FROM jsonb_each(body->'branch') AS e(quan, chi_so)
  LEFT JOIN (VALUES ('leo_tan', 230, 215), ('lan_da', 280, 275), ('tha_luoi', 290, 280), ('lua_bay', 270, 290), ('vui_cat', 300, 290)) AS m(ma, cu, moi)
    ON m.ma = quan AND (chi_so->>'hp')::numeric = m.moi
)) WHERE jsonb_typeof(body->'branch') = 'object' AND body->'branch' <> '{}'::jsonb;
