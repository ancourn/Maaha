# Stage 1: Builder
FROM node:20-slim as builder
WORKDIR /app
COPY package.json .
RUN npm install --frozen-lockfile

# Stage 2: Build TypeScript
FROM builder as builder-ts
COPY . .
RUN npm run build

# Stage 3: Production
FROM node:20-slim as production

# Create non-root user
RUN groupadd --gid 1001 placework && \
    useradd --uid 1001 --gid placework --shell /bin/bash --system placework

WORKDIR /app

# Copy built app
COPY --from=builder-ts --chown=placework:placework /app/dist ./dist
COPY --from=builder --chown=placework:placework /app/node_modules ./node_modules
COPY --chown=placework:placework package.json .

USER placework

EXPOSE 3002

# Health Check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3002/health || exit 1

CMD ["node", "dist/burnout-scorer.js"]