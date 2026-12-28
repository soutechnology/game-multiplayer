-- Up Migration
-- Mỗi lần người chơi tự đổi tên là một dòng: để tính lúc được đổi tiếp, và để tra ra tên cũ khi có người tố cáo.
CREATE TABLE name_changes (
  account_id uuid NOT NULL REFERENCES accounts ON DELETE CASCADE,
  old_name text NOT NULL,
  new_name text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX name_changes_account_idx ON name_changes (account_id, at DESC);

-- Down Migration
DROP TABLE name_changes;
