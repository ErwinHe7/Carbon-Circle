FROM node:22-alpine

WORKDIR /workspace
RUN corepack enable

COPY . .

RUN pnpm install --no-frozen-lockfile

EXPOSE 3000

CMD ["sh", "-lc", "cd /workspace/apps/web && pnpm exec next dev -H 0.0.0.0 -p 3000"]
