import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { RecoverBody, hashHead, plainCode, showCode, solve, solves } from "../src/index.ts";

describe("bài toán lúc đăng ký", () => {
  it("băm giống hệt SHA-256 chuẩn", () => {
    for (const text of ["", "abc", "xYz_-09:123456", "a".repeat(55)]) {
      expect(hashHead(text), text).toBe(createHash("sha256").update(text).digest().readUInt32BE(0));
    }
  });

  it("lời giải tìm ra thì đúng, số đứng trước nó thì không", () => {
    const { answer } = solve({ seed: "thu-nghiem", bits: 10, until: 0, mac: "" });
    expect(solves({ seed: "thu-nghiem", bits: 10 }, answer)).toBe(true);
    for (let i = 0; i < answer; i++) expect(solves({ seed: "thu-nghiem", bits: 10 }, i)).toBe(false);
  });
});

describe("mã khôi phục", () => {
  it("chép tay sai kiểu chữ, thiếu gạch hay nhầm O với 0 vẫn nhận", () => {
    expect(showCode("01AB23CD45EF67GH")).toBe("01AB-23CD-45EF-67GH");
    expect(plainCode(" oiab-23cd 45ef-67gh ")).toBe("01AB23CD45EF67GH");
    expect(RecoverBody.parse({ name: "An Nhiên", code: "olAB-23cd-45ef-67gh", password: "mat-khau-dai" }).code).toBe("01AB23CD45EF67GH");
    expect(RecoverBody.safeParse({ name: "An Nhiên", code: "01AB", password: "mat-khau-dai" }).success).toBe(false);
  });
});
