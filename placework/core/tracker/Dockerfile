# Stage 1: Builder
FROM node:20-slim as builder
WORKDIR /app
COPY package.json .
RUN yarn install --frozen-lockfile

# Stage 2: Production
FROM node:20-slim as production

# Create non-root user
RUN groupadd --gid 1001 placework && \
    useradd --uid 1001 --gid placework --shell /bin/bash --system placework

WORKDIR /app

# Copy production deps and app
COPY --from=builder --chown=placework:placework /app/node_modules ./node_modules
COPY --chown=placework:placework . .

USER placework

EXPOSE 3000 3001

# Health Check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -f http://localhost:3001/health || exit 1

CMD ["yarn", "start"]