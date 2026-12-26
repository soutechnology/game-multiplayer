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

-- Phần kết: trận xong thì đạo quân thật sự còn gì. Mỗi đạo của người chơi một dòng, nên trận đánh người có hai dòng, đánh thú có một.
-- Không nối khóa ngoại tới battle_log: sổ thiếu dòng thì trận vẫn phải kết thúc được.
CREATE TABLE battle_ends (
  battle_id uuid NOT NULL,
  unit uuid NOT NULL,
  player uuid NOT NULL,
  at timestamptz NOT NULL,
  before jsonb NOT NULL,
  after jsonb,
  report jsonb,
  PRIMARY KEY (battle_id, unit)
);
CREATE INDEX battle_ends_player_idx ON battle_ends (player, at DESC);
CREATE INDEX battle_ends_at_idx ON battle_ends (at);

-- Diễn biến trận trùm, mỗi việc một dòng.
CREATE TABLE boss_log (
  seq bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  boss_id uuid NOT NULL,
  at timestamptz NOT NULL,
  event text NOT NULL,
  player uuid,
  unit uuid,
  data jsonb NOT NULL
);
CREATE INDEX boss_log_boss_idx ON boss_log (boss_id, at, seq);
CREATE INDEX boss_log_player_idx ON boss_log (player, at DESC) WHERE player IS NOT NULL;
CREATE INDEX boss_log_at_idx ON boss_log (at);

COMMENT ON TABLE battle_ends IS 'Phần kết của từng đạo sau trận, ghi cùng giao dịch với việc trừ quân và trả thưởng. Quá ends_at khá lâu mà trận trong battle_log chưa có dòng ở đây là trận bị kẹt. Giữ 30 ngày';
COMMENT ON COLUMN battle_ends.battle_id IS 'battle_log.id';
COMMENT ON COLUMN battle_ends.unit IS 'units.id, trùng với attacker.unit hoặc defender.unit của trận';
COMMENT ON COLUMN battle_ends.player IS 'players.id';
COMMENT ON COLUMN battle_ends.at IS 'Lúc thật sự kết thúc, so với battle_log.ends_at để thấy trễ';
COMMENT ON COLUMN battle_ends.before IS 'Đạo quân ngay trước khi kết thúc: troops, wounded, load (hàng đang chở), leaders, task, food, vigor';
COMMENT ON COLUMN battle_ends.after IS 'Đạo quân ngay sau đó. Trống là đạo không còn trên bản đồ. troops giảm đúng bằng fallen trong battle_log; phần không vào wounded là chết hẳn';
COMMENT ON COLUMN battle_ends.report IS 'Báo cáo người chơi nhận được: thưởng, chết hẳn, hàng cướp hoặc bị cướp, tướng mất. Bỏ history và orders vì tính lại được từ battle_log';
COMMENT ON TABLE boss_log IS 'Mọi việc trong trận trùm. Đọc theo at rồi seq, vì vài việc được gom lại rồi mới ghi. Máy chủ tắt đột ngột thì mất tối đa vài giây cuối. Giữ 100 ngày. Kết quả chung của lượt nằm ở bảng bosses';
COMMENT ON COLUMN boss_log.boss_id IS 'bosses.id';
COMMENT ON COLUMN boss_log.event IS 'open: mở. join, leave: một đạo vào và rời trận. tick: mỗi phút một lần, máu trùm và sức của từng người. move: trùm dời chỗ. down: cua gục, bắt đầu cướp hàng. face: đổi mặt. rest: ngừng tay nghe kể. supply: gửi tiếp tế. grab: cướp hàng. result: kết thúc, kèm phần góp của mọi người. reward: trả thưởng cho một người';
COMMENT ON COLUMN boss_log.player IS 'players.id, trống khi việc không của riêng ai';
COMMENT ON COLUMN boss_log.unit IS 'units.id, chỉ có ở join, leave và face';
COMMENT ON COLUMN boss_log.data IS 'Số liệu của việc đó. fight: trạng thái trùm, trong đó hp là máu từng phần. squads: từng đạo với face (mặt), rate (sức góp sau khi áp mức trần). before, after: đạo quân trước và sau khi rời trận';

COMMENT ON TABLE battle_log IS 'Mỗi trận đánh người hoặc đánh thú là một dòng, giữ 100 ngày. Trận trùm nằm ở boss_log. Kết quả tính xong ngay lúc vào trận và không có may rủi, nên chạy lại fight() với số liệu của dòng này và đúng bản tuning phải ra cùng kết quả';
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
DROP TABLE boss_log;
DROP TABLE battle_ends;
DROP TABLE battle_log;
