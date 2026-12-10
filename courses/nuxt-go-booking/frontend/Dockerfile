# syntax=docker/dockerfile:1
# ---- ขั้น build: ติดตั้ง dependency ทั้งหมดแล้ว build เป็น .output ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ---- ขั้น runtime: .output มีทุกอย่างที่ต้องใช้แล้ว ไม่ต้องมี node_modules ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 NUXT_API_BASE=http://api:8088
COPY --from=build --chown=1000:1000 /app/.output ./.output
# ใช้เลข UID (1000 = user node) Kubernetes ตรวจ runAsNonRoot จากชื่อไม่ได้
USER 1000:1000
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=4s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", ".output/server/index.mjs"]
