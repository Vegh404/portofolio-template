FROM node:26-trixie-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 STANDALONE=1
COPY package.json package-lock.json ./
RUN npm ci
COPY next.config.ts tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:26-trixie-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 DATA_DIR=/data
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# For creating the admin account: node scripts/admin.ts <username>
COPY scripts/admin.ts ./scripts/
COPY src/server/password.ts src/server/schema.ts ./src/server/
RUN install -d -o node -g node -m 700 /data
USER node
EXPOSE 3000
CMD ["node", "server.js"]
