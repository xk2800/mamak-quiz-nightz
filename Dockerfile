# One container: builds the React client, then runs the Bun server on one port.
FROM oven/bun:1.3.13 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM oven/bun:1.3.13
WORKDIR /app
ENV NODE_ENV=production PORT=3000 DATA_DIR=/app/data
COPY --from=build /app/dist ./dist
COPY server ./server
COPY shared ./shared
# The server reads the picture manifest; the pictures themselves are served from dist.
COPY public/ai-or-not/manifest.json ./public/ai-or-not/manifest.json
COPY package.json ./
# Custom question sets and their pictures are saved here. Mount a volume at /app/data to keep them.
RUN mkdir -p /app/data && chown bun:bun /app/data
USER bun
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD bun -e "fetch('http://localhost:'+(process.env.PORT||3000)+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["bun", "server/index.ts"]
