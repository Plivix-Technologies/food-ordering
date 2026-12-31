FROM node:22-bookworm-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm install -g pnpm@10.28.0
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile
COPY . .
# Placeholders for the build only. The real values are created on the server, see deploy/start.sh.
RUN AUTH_SECRET=build-only-placeholder-not-used-at-runtime DATABASE_URL=postgres://build:build@127.0.0.1:1/build pnpm build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "deploy/start.sh"]
