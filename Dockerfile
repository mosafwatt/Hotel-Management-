# ---------- 1) Base Builder Stage ----------
FROM node:20-alpine AS builder

WORKDIR /app

RUN apk add --no-cache python3 make g++

COPY package*.json ./

RUN npm config set legacy-peer-deps true
RUN npm install --omit=dev --legacy-peer-deps

COPY . .

RUN npm run build

RUN npm prune --production


# ---------- 2) Production Image ----------
FROM node:20-alpine AS production

WORKDIR /app
ENV NODE_ENV=production

RUN apk add --no-cache tzdata

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

EXPOSE 3000
CMD ["node", "dist/app.js"]

