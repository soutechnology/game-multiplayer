-- Up Migration
-- Không dùng tên đăng nhập làm tên tạm, kể cả cho tài khoản cũ chưa chọn phe.
ALTER TABLE accounts ADD COLUMN nickname text NOT NULL DEFAULT ('Dân ' || right(gen_random_uuid()::text, 12));
CREATE UNIQUE INDEX accounts_nickname_key ON accounts (lower(nickname));

-- Những bản chụp cũ không tra lại người chơi khi hiển thị.
UPDATE ruins SET name = a.nickname FROM accounts a WHERE ruins.name = a.name;
UPDATE units SET army = jsonb_set(army, '{task,foe,name}', to_jsonb(a.nickname))
FROM accounts a WHERE army #>> '{task,foe,name}' = a.name;
UPDATE reports SET body = jsonb_set(body, '{foe,name}', to_jsonb(a.nickname))
FROM accounts a WHERE body #>> '{foe,name}' = a.name;
UPDATE reports SET body = jsonb_set(body, '{armies}', (
  SELECT jsonb_agg(jsonb_set(item, '{name}', to_jsonb(coalesce(a.nickname, 'Ẩn danh'))) ORDER BY n)
  FROM jsonb_array_elements(body->'armies') WITH ORDINALITY AS army(item, n)
  LEFT JOIN accounts a ON a.name = item->>'name'
)) WHERE body->>'kind' = 'recon' AND jsonb_array_length(body->'armies') > 0;
UPDATE season_boards SET rows = (
  SELECT jsonb_agg(jsonb_set(item, '{name}', to_jsonb(coalesce(a.nickname, 'Ẩn danh'))) ORDER BY n)
  FROM jsonb_array_elements(rows) WITH ORDINALITY AS ranks(item, n)
  LEFT JOIN accounts a ON a.id = (item->>'id')::uuid
) WHERE board <> 'lien_minh' AND jsonb_array_length(rows) > 0;

-- Thông báo hệ thống cũ có tên ghép vào câu. Không sửa nội dung chat của người chơi.
CREATE TEMP TABLE old_names ON COMMIT DROP AS SELECT name, nickname FROM accounts;
CREATE UNIQUE INDEX ON old_names (name);
CREATE TEMP TABLE legacy_names ON COMMIT DROP AS
  SELECT * FROM old_names WHERE name ~ '[^[:alnum:]]' ORDER BY length(name) DESC;
ANALYZE old_names;
CREATE FUNCTION pg_temp.public_names(msg text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE old record;
BEGIN
  -- Tên cũ trước khi giới hạn chữ và số có thể gồm nhiều từ.
  FOR old IN SELECT * FROM legacy_names WHERE strpos(msg, name) > 0 ORDER BY length(name) DESC LOOP
    msg := replace(msg, old.name, old.nickname);
  END LOOP;
  RETURN (SELECT string_agg(coalesce(a.nickname, part[1]), '' ORDER BY n)
    FROM regexp_matches(msg, '([[:alnum:]]+|[^[:alnum:]]+)', 'g') WITH ORDINALITY AS words(part, n)
    LEFT JOIN old_names a ON a.name = part[1]);
END $$;
UPDATE reports SET body = jsonb_set(body, '{text}', to_jsonb(pg_temp.public_names(body->>'text')))
WHERE body->>'kind' = 'note' AND body->>'text' <> '';
UPDATE alliance_news SET body = jsonb_set(body, '{text}', to_jsonb(pg_temp.public_names(body->>'text')))
WHERE body->>'kind' = 'text' AND body->>'text' <> '';
UPDATE alliance_news SET body = jsonb_set(body, '{attacker}', to_jsonb(pg_temp.public_names(body->>'attacker')))
WHERE body->>'attacker' <> '';
UPDATE alliance_news SET body = jsonb_set(body, '{victim}', to_jsonb(a.nickname))
FROM accounts a WHERE body->>'victim' = a.name;
DROP FUNCTION pg_temp.public_names(text);
