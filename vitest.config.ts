import { statSync } from "node:fs";
import { defineConfig } from "vitest/config";
import { BaseSequencer, type TestSpecification } from "vitest/node";

/**
 * Khi chia cho nhiều máy (--shard=1/3), bài máy chủ chiếm gần hết thời gian, và tệp càng dài thì chạy càng lâu.
 * Xếp tệp nặng nhất vào máy đang nhẹ nhất, để các máy xong gần như cùng lúc. Bài luật chung chỉ mất vài mili giây.
 */
class Balanced extends BaseSequencer {
  override async shard(files: TestSpecification[]): Promise<TestSpecification[]> {
    const { index, count } = this.ctx.config.shard!;
    const weight = ({ moduleId }: TestSpecification) => (moduleId.includes("/server/") ? statSync(moduleId).size : 1);
    const machines = Array.from({ length: count }, () => ({ load: 0, files: [] as TestSpecification[] }));
    // Xếp theo cả tên khi bằng nhau, vì mỗi máy tự chia và phải ra cùng một kết quả.
    for (const file of files.toSorted((a, b) => weight(b) - weight(a) || (a.moduleId < b.moduleId ? -1 : 1))) {
      const lightest = machines.reduce((a, b) => (b.load < a.load ? b : a));
      lightest.load += weight(file);
      lightest.files.push(file);
    }
    return machines[index - 1]!.files;
  }
}

export default defineConfig({
  test: {
    include: ["{shared,server,client}/test/**/*.test.ts"],
    setupFiles: "server/test/setup.ts",
    // Bài máy chủ phần lớn thời gian là chờ trận đánh, nên chạy được nhiều tệp hơn số nhân. Đông quá thì các bài canh giờ bị trễ.
    maxWorkers: 3,
    sequence: { sequencer: Balanced },
    // Chỉ là mức chặn khi treo. Để rộng, vì máy CI có lúc chậm gấp đôi.
    testTimeout: 60_000,
    hookTimeout: 30_000,
  },
});
