"use client";

import { Paper, SimpleGrid, TextInput, Title } from "@mantine/core";
import { useState } from "react";
import { OUTPOST, RESOURCES, MARCH_SPEED, RESOURCE_NAME, VIGOR, SUPPLY_RANGE, WALK_RANGE, type Setting } from "@game/shared";
import { SaveBar } from "./SaveBar.tsx";
import { typed } from "./words.ts";

const shown = (n: number) => String(Math.round(n * 1_000) / 10);
const OTHERS = [
  ["khai_thac", "Đi mỏ, %", "Sức chở mỗi chuyến, cả vật liệu"],
  ["thuong", "Phần thưởng, %", "Đánh thú, trùm, việc hôm nay, thưởng chương"],
  ["khoi_dau", "Quà người mới, %", "Chỉ tính cho người vào sau"],
] as const;
const FIELD = [
  ["giuong_trai", "Giường mỗi doanh trại, %", `100% là thêm ${OUTPOST.beds * 100}% số giường Lều Lá Thuốc`],
  ["chua_trai", "Tốc độ lành, %", `100% là mỗi giờ lành ${OUTPOST.healPerHour * 100}% sức chứa của đạo`],
  ["met_di", "Mất sức khi đi, %", `100% là đi mỗi ô mất ${VIGOR.perTile} thể lực`],
  ["hoi_suc", "Tốc độ hồi sức, %", `100% là đứng yên hồi ${VIGOR.idlePerSecond}, ở doanh trại hồi ${VIGOR.restPerSecond} mỗi giây`],
  ["tam_cuu", "Tầm cứu người gục, %", `100% là ${OUTPOST.reach} ô quanh trại chính và mỗi doanh trại`],
] as const;

export function SupplyForm({ version, value }: { version: number; value: Setting<"tai_nguyen"> }) {
  const [made, setMade] = useState(() => Object.fromEntries(RESOURCES.map((r) => [r, shown(value.san_xuat[r])])));
  const [other, setOther] = useState(() => Object.fromEntries(OTHERS.map(([k]) => [k, shown(value[k])])));
  const [walk, setWalk] = useState(shown(value.di_duong));
  const [field, setField] = useState(() => Object.fromEntries(FIELD.map(([k]) => [k, shown(value[k])])));
  const share = (text: string) => typed(text) / 100;
  const draft = {
    san_xuat: Object.fromEntries(RESOURCES.map((r) => [r, share(made[r]!)])) as Setting<"tai_nguyen">["san_xuat"],
    khai_thac: share(other.khai_thac!), thuong: share(other.thuong!), khoi_dau: share(other.khoi_dau!), di_duong: share(walk),
    giuong_trai: share(field.giuong_trai!), chua_trai: share(field.chua_trai!), met_di: share(field.met_di!), hoi_suc: share(field.hoi_suc!), tam_cuu: share(field.tam_cuu!),
  };
  const box = { type: "number", min: SUPPLY_RANGE[0] * 100, max: SUPPLY_RANGE[1] * 100, step: "any" } as const;

  return (
    <>
      <Paper component="section" withBorder className="panel pad">
        <Title order={2} size="h5" mb="xs">Nhà và dân tự làm ra mỗi giờ</Title>
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
          {RESOURCES.map((r) => <TextInput key={r} {...box} label={`${RESOURCE_NAME[r]}, %`} value={made[r]} onChange={(e) => setMade({ ...made, [r]: e.target.value })} />)}
        </SimpleGrid>
        <Title order={2} size="h5" mt="md" mb="xs">Các nguồn khác</Title>
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          {OTHERS.map(([k, label, hint]) => <TextInput key={k} {...box} label={label} description={hint} value={other[k]} onChange={(e) => setOther({ ...other, [k]: e.target.value })} />)}
        </SimpleGrid>
        <Title order={2} size="h5" mt="md" mb="xs">Đi đường</Title>
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
          <TextInput {...box} max={WALK_RANGE[1] * 100} label="Tốc độ đi đường, %" value={walk} onChange={(e) => setWalk(e.target.value)}
            description={draft.di_duong > 0 ? `Đội tốc độ thường đi 1 ô mất ${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(1 / (MARCH_SPEED * draft.di_duong))} giây` : "Quân, trinh sát và xe hàng"} />
        </SimpleGrid>
        <Title order={2} size="h5" mt="md" mb="xs">Doanh trại ngoài và thể lực</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {FIELD.map(([k, label, hint]) => <TextInput key={k} {...box} label={label} description={hint} value={field[k]} onChange={(e) => setField({ ...field, [k]: e.target.value })} />)}
        </SimpleGrid>
      </Paper>
      <SaveBar name="tai_nguyen" version={version} value={value} draft={draft}
        warning={draft.san_xuat.luong < value.san_xuat.luong ? "Giảm thức ăn thì trại đông lính sẽ dễ đói hơn." : null} />
    </>
  );
}
