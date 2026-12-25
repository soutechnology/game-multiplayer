FROM node:26.15.1-slim AS build
WORKDIR /game
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci
COPY assets assets
COPY shared shared
COPY client client
RUN npm run build

FROM node:26.15.1-slim
WORKDIR /game
ENV NODE_ENV=production
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev -w server -w shared
COPY shared shared
COPY server server
COPY --from=build /game/client/dist client/dist
USER node
EXPOSE 8080
CMD ["node", "server/src/main.ts"]
