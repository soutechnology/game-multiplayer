-- Up Migration
-- Sổ trận để cân bằng quân: mỗi trận đánh người hay đánh thú là một dòng, ghi đủ hai bên lúc vào trận và kết quả.
-- Không nối khóa ngoại tới người chơi hay liên minh, để họ rời đi thì số liệu trận vẫn còn.
CREATE TABLE battle_log (
  id uuid PRIMARY KEY,
  at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  kind text NOT NULL CHECK (kind IN ('beast', 'field', 'siege')),
  tuning integer NOT NULL,
  x integer NOT NULL,
  y integer NOT NULL,
  ring text,
  ground text,
  won boolean NOT NULL,
  beats integer NOT NULL,
  attacker jsonb NOT NULL,
  defender jsonb NOT NULL
);
CREATE INDEX battle_log_at_idx ON battle_log (at);
-- Tra các trận của một người, dù là bên đánh hay bên giữ. Bên giữ là thú thì không có mã người chơi.
CREATE INDEX battle_log_attacker_idx ON battle_log ((attacker->>'player'), at DESC);
CREATE INDEX battle_log_defender_idx ON battle_log ((defender->>'player'), at DESC) WHERE defender ? 'player';

COMMENT ON TABLE battle_log IS 'Mỗi trận đánh người hoặc đánh thú là một dòng. Trận trùm không có ở đây. Kết quả tính xong ngay lúc vào trận và không có may rủi, nên chạy lại fight() với số liệu của dòng này và đúng bản tuning phải ra cùng kết quả';
COMMENT ON COLUMN battle_log.id IS 'Mã trận, trùng với army.battle.log của đạo quân trong lúc đánh';
COMMENT ON COLUMN battle_log.at IS 'Lúc vào trận';
COMMENT ON COLUMN battle_log.ends_at IS 'Lúc trận xong theo lịch. Quân gục bị trừ và thưởng được cộng từ lúc này, không phải lúc at';
COMMENT ON COLUMN battle_log.kind IS 'beast: đánh thú. field: gặp nhau ngoài đồng. siege: giành cờ hoặc vây trại';
COMMENT ON COLUMN battle_log.tuning IS 'tunings.id của bản chỉ số đang dùng, 0 là bộ số có sẵn của game';
COMMENT ON COLUMN battle_log.x IS 'Ô của bên giữ';
COMMENT ON COLUMN battle_log.y IS 'Ô của bên giữ';
COMMENT ON COLUMN battle_log.ring IS 'Vành của vùng giữa: bien_vien, day_can, ron_nuoc. Trống là vùng nhà, nơi không có ai chết hẳn';
COMMENT ON COLUMN battle_log.ground IS 'Địa hình tính vào sức đánh';
COMMENT ON COLUMN battle_log.won IS 'true là bên đánh (attacker) thắng';
COMMENT ON COLUMN battle_log.beats IS 'Số nhịp của trận';
COMMENT ON COLUMN battle_log.attacker IS 'Bên đánh. player: players.id. unit: units.id. alliance: liên minh lúc đó. troops, fallen: quân tham gia và quân gục, khóa là loại:bậc, gục gồm cả người bị thương lẫn người chết hẳn. start, left: tổng quân đầu và cuối trận. solo: tướng đi một mình. lead: chủ tướng, phó tướng, kỹ năng, nhịp ra lệnh. hungry: đang đói. vigor: sức quân 0-100. support: phần cộng nhờ quân bạn đậu gần. power: hệ số sức đánh cuối cùng, chưa gồm đói, tướng, địa hình. first: nhịp đầu mạnh thêm. hold: vỡ trận muộn hơn';
COMMENT ON COLUMN battle_log.defender IS 'Bên giữ. Là người chơi thì giống attacker. Là thú thì có beast, level, bandit (đám cướp), troops, start, left và không có player';

-- Down Migration
DROP TABLE battle_log;
