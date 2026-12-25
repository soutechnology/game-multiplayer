-- Up Migration
-- Mỗi lần áp dụng chỉ số trận là một dòng mới, số lớn nhất là bản đang dùng. Không có dòng nào thì dùng số trong balance.ts.
CREATE TABLE tunings (
  id integer PRIMARY KEY CHECK (id > 0),
  admin_id uuid REFERENCES admins ON DELETE SET NULL,
  admin_name text NOT NULL,
  note text NOT NULL,
  body jsonb NOT NULL,
  at timestamptz NOT NULL
);

-- Down Migration
DROP TABLE tunings;
