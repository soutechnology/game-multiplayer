-- Up Migration
-- Tiền khai thác trên đất liên minh, ghi cùng giao dịch với chuyến đi rồi chuyển vào kho sau.
CREATE TABLE alliance_income (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  alliance_id uuid NOT NULL REFERENCES alliances (id) ON DELETE CASCADE,
  bag jsonb NOT NULL
);

-- Down Migration
DROP TABLE alliance_income;
