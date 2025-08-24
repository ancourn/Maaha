# Placework Monorepo

A comprehensive workspace management platform built with a monorepo architecture.

## Structure

```
placework/
├── core/
│   ├── api/          # Backend API service
│   ├── tracker/      # Activity tracking service
│   ├── scorer/       # Scoring/evaluation service
│   └── web/          # Next.js web application
├── infra/
│   └── helm/         # Kubernetes Helm charts
└── docs/             # Documentation
```

## Services

### Core API (`@placework/api`)
- Express.js backend service
- Handles business logic and data management
- Port: 3001
- Health endpoint: `/health`

### Core Tracker (`@placework/tracker`)
- Activity and event tracking service
- NATS JetStream for message streaming
- PostgreSQL with batch processing
- Health endpoint: `/health` (port 3001)
- Features:
  - Real-time event processing
  - Batch database writes
  - Automatic table creation
  - Graceful shutdown handling

### Core Scorer (`@placework/scorer`)
- AI-powered burnout risk assessment service
- Advanced pattern analysis and risk detection
- NATS-based alert system
- Health endpoint: `/health` (port 3002)
- Features:
  - Burnout risk detection
  - Attrition risk analysis
  - Daily automated scoring
  - Real-time high-risk alerts
  - Vacation status integration

### Core Web (`@placework/web`)
- Next.js 15 web application
- Frontend interface with TypeScript and Tailwind CSS
- Includes shadcn/ui components
- Port: 3000
- Features:
  - Real-time API status monitoring
  - Responsive design
  - 40+ shadcn/ui components

## Development

### Prerequisites
- Node.js 18+
- npm package manager
- Docker (for infrastructure)
- PostgreSQL (for tracker and scorer services)
- NATS server (for tracker and scorer services)

### Setup

1. Install dependencies:
```bash
npm install
```

2. Start development servers:
```bash
# Start API service
cd core/api && npm run dev

# Start tracker service
cd core/tracker && npm run dev

# Start scorer service
cd core/scorer && npm run dev

# Start web application
cd core/web && npm run dev
```

### Building

```bash
# Build all packages
npm run build

# Build specific package
cd core/scorer && npm run build
```

## Service Details

### Tracker Service

The activity tracker service provides:
- **NATS JetStream Integration**: Subscribe to `user.activity` stream
- **PostgreSQL Storage**: Automatic schema creation with proper indexing
- **Batch Processing**: 10-second batch intervals for optimal performance
- **Health Monitoring**: Real-time service status and buffer monitoring

Environment Variables:
- `DB_HOST`: PostgreSQL host
- `DB_PORT`: PostgreSQL port
- `DB_USER`: PostgreSQL username
- `DB_PASS`: PostgreSQL password
- `DB_NAME`: PostgreSQL database name
- `NATS_URL`: NATS server URL

### Scorer Service

The burnout scorer service provides:
- **AI-Powered Risk Assessment**: Advanced algorithms for burnout detection
- **Pattern Analysis**: Work hours, after-hours activity, and engagement gaps
- **Automated Scoring**: Daily risk assessment via Kubernetes CronJob
- **Alert System**: NATS-based alerts for high-risk users

Risk Assessment:
- **Burnout Risk**: Based on total hours (>50) and after-hours work
- **Attrition Risk**: Based on activity gaps (3+ days) excluding vacation
- **Risk Levels**: Low, Medium, High with detailed metadata

Environment Variables:
- `DB_HOST`: PostgreSQL host
- `DB_PORT`: PostgreSQL port
- `DB_USER`: PostgreSQL username
- `DB_PASS`: PostgreSQL password
- `DB_NAME`: PostgreSQL database name (placework_insights)
- `NATS_URL`: NATS server URL

## Scripts

- `npm run dev:api` - Start API service in development mode
- `npm run dev:tracker` - Start tracker service in development mode
- `npm run dev:scorer` - Start scorer service in development mode
- `npm run dev:web` - Start web application in development mode
- `npm run build` - Build all packages
- `npm run lint` - Run code quality checks

## Technology Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4 with shadcn/ui
- **State Management**: Zustand and TanStack Query
- **Database**: Prisma ORM with SQLite (web), PostgreSQL (tracker/scorer)
- **Authentication**: NextAuth.js v4
- **AI Integration**: Z-AI Web Dev SDK
- **Real-time**: Socket.io
- **Message Queue**: NATS JetStream
- **Job Queue**: Bull with Redis
- **Infrastructure**: Kubernetes with Helm
- **Logging**: Winston structured logging
- **Alerting**: NATS-based alert system

## Deployment

### Docker
Each service includes a production-ready Dockerfile:

```bash
# Build scorer service
cd core/scorer && docker build -t placework/scorer:1.0 .

# Run with environment variables
docker run -d -p 3002:3002 \
  -e DB_HOST=postgres \
  -e DB_USER=placework \
  -e DB_PASS=securepass \
  -e DB_NAME=placework_insights \
  -e NATS_URL=nats://nats:4222 \
  placework/scorer:1.0
```

### Kubernetes
Complete Helm charts for all services:

```bash
# Deploy all services
helm install placework ./infra/helm/placework

# Check deployment status
kubectl get pods -l app=placework-scorer

# Check CronJob status
kubectl get cronjob placework-scorer
```

## Monitoring

All services include health check endpoints:
- API: `GET /health`
- Tracker: `GET /health`
- Scorer: `GET /health`
- Web: Built-in Next.js health checks

Health responses include service status, connection states, and performance metrics.

## Alert System

The scorer service provides real-time alerts for high-risk users:
- **Alert Channel**: NATS JetStream `alert.risk` stream
- **Alert Types**: Burnout risk, Attrition risk
- **Severity Levels**: High (triggers immediate alert)
- **Integration**: Can be consumed by notification systems, dashboards, or HR systems

## Data Flow

```
User Activity → Tracker → PostgreSQL → Scorer → Risk Analysis → Alerts
     ↓              ↓              ↓              ↓              ↓
  NATS Stream    Batch Write    Insights DB    Risk Scores    NATS Alerts
```