-- Up Migration
-- Cửa ải: hội đang giữ, phe nào đã qua được, và trận công đang diễn ra.
CREATE TABLE passes (
  gate text NOT NULL,
  ring text NOT NULL,
  body jsonb NOT NULL,
  PRIMARY KEY (gate, ring)
);
