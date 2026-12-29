# Trang quản trị, chỉ dựng khi được gọi bằng --target admin.
FROM node:26.15.1-slim AS build-admin
WORKDIR /game
ENV NEXT_TELEMETRY_DISABLED=1 ADMIN_STANDALONE=1
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
COPY admin/package.json admin/
RUN npm ci -w admin -w shared --include-workspace-root
COPY assets/bieu_tuong assets/bieu_tuong
COPY shared shared
COPY admin admin
RUN npm run build -w admin

FROM node:26.15.1-slim AS admin
WORKDIR /game
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build-admin /game/admin/.next/standalone ./
COPY --from=build-admin /game/admin/.next/static admin/.next/static
USER node
EXPOSE 3000
CMD ["node", "admin/server.js"]

FROM node:26.15.1-slim AS build
WORKDIR /game
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
COPY admin/package.json admin/
# npm bỏ qua gói phụ tải hỏng (như libvips của sharp) mà vẫn báo thành công, rồi Docker nhớ luôn lớp thiếu đó.
# Nạp thử sharp ngay ở đây để bước này hỏng hẳn, lần chạy sau tải lại.
RUN npm ci -w client -w shared --include-workspace-root --fetch-retries=5 \
 && node -e 'import("sharp")'
COPY assets assets
COPY shared shared
COPY client client
RUN npm run build -w client

FROM node:26.15.1-slim AS game
WORKDIR /game
ENV NODE_ENV=production
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
COPY admin/package.json admin/
RUN npm ci --omit=dev -w server -w shared
COPY shared shared
COPY server server
COPY --from=build /game/client/dist client/dist
USER node
EXPOSE 8080
CMD ["node", "server/src/main.ts"]
