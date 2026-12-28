import { createHash, timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";

/** Máy đứng trước (Caddy) kèm khóa bí mật vào đây trong mọi yêu cầu nó chuyển vào. Trình duyệt và app không bao giờ thấy khóa này. */
export const GATE_HEADER = "x-khoa-cua";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** So khóa mà không để lộ đúng được tới đâu qua thời gian trả lời. */
export const sameKey = (given: unknown, key: string): boolean => typeof given === "string" && timingSafeEqual(digest(given), digest(key));

/** Chỉ nhận yêu cầu có đúng khóa, kể cả lúc bắt tay WebSocket. Gọi sau khi gắn phần WebSocket, không thì đường nối bị từ chối sẽ không được đóng. */
export function guardGate(app: FastifyInstance, key: string): void {
  app.addHook("onRequest", async (request, reply) => {
    const given = request.headers[GATE_HEADER];
    // Bỏ khóa ngay, để nó không theo yêu cầu sang thế giới khác hay lọt vào nhật ký.
    delete request.headers[GATE_HEADER];
    if (!sameKey(given, key)) return reply.code(403).send();
  });
}
