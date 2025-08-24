# Stage 1: Builder
FROM node:20-slim as builder
WORKDIR /app
COPY package.json .
RUN yarn install --frozen-lockfile
COPY . .
RUN npm run build

# Stage 2: Production
FROM node:20-slim as production
# Install curl for health checks
RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*
# Create non-root user
RUN groupadd --gid 1001 placework && \
    useradd --uid 1001 --gid placework --shell /bin/bash --system placework
WORKDIR /app
# Copy production dependencies
COPY --from=builder --chown=placework:placework /app/node_modules ./node_modules
COPY --from=builder --chown=placework:placework /app/dist ./dist
COPY --from=builder --chown=placework:placework /app/package.json ./package.json
USER placework
EXPOSE 3001
# Health Check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1
CMD ["node", "dist/index.js"]