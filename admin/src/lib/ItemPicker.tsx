"use client";

import { Checkbox, Fieldset, Group, NumberInput, SimpleGrid } from "@mantine/core";
import { COUPON_CHOICES, COUPON_GROUPS, ITEM_MAX, type CouponItem, type CouponItems } from "@game/shared";

/** Món đã tick và số lượng đang gõ. */
export type Picked = Partial<Record<CouponItem, number | string>>;
export const pickedItems = (picked: Picked): CouponItems => Object.fromEntries(Object.entries(picked).map(([id, n]) => [id, Number(n)]));

/** Danh sách mọi vật phẩm của game, tick món nào thì hiện ô số lượng. */
export function ItemPicker({ picked, onChange }: { picked: Picked; onChange: (change: (all: Picked) => Picked) => void }) {
  const tick = (id: CouponItem, on: boolean) => onChange((all) => {
    const { [id]: _, ...rest } = all;
    return on ? { ...rest, [id]: 1 } : rest;
  });
  return COUPON_GROUPS.map((group) => (
    <Fieldset key={group} legend={group}>
      <SimpleGrid type="container" cols={{ base: 1, "480px": 2, "800px": 3 }} spacing="xs">
        {COUPON_CHOICES.filter((c) => c.group === group).map((c) => (
          <Group key={c.id} gap="xs" justify="space-between" wrap="nowrap" mih={36}>
            <Checkbox label={c.name} checked={c.id in picked} onChange={(e) => tick(c.id, e.currentTarget.checked)} />
            {c.id in picked && <NumberInput aria-label={`Số ${c.name}`} w={140} min={1} max={ITEM_MAX} allowDecimal={false} allowNegative={false} thousandSeparator="." decimalSeparator="," value={picked[c.id]} onChange={(n) => onChange((all) => ({ ...all, [c.id]: n }))} />}
          </Group>
        ))}
      </SimpleGrid>
    </Fieldset>
  ));
}
