# PlaceWork Burnout Scorer

An intelligent burnout risk assessment service that analyzes user activity patterns to identify potential burnout and attrition risks using AI-powered scoring algorithms.

## Features

- **AI-Powered Risk Assessment**: Advanced algorithms to detect burnout and attrition patterns
- **Activity Pattern Analysis**: Analyzes work hours, after-hours activity, and engagement gaps
- **Real-time Alerts**: NATS-based alert system for high-risk users
- **Scheduled Processing**: Daily automated risk scoring via Kubernetes CronJob
- **Health Monitoring**: Built-in health check endpoint for service monitoring
- **PostgreSQL Integration**: Efficient storage of risk insights and historical data
- **TypeScript**: Full type safety with comprehensive error handling

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   PostgreSQL    │    │  Burnout        │    │   NATS JetStream│
│                 │◀───│  Scorer         │───▶│                 │
│ user_activity   │    │  Service        │    │ alert.risk      │
│ insights_summary│    │                 │    │   stream        │
│ users           │    │                 │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                               │
                               ▼
                       ┌─────────────────┐
                       │  Health Check   │
                       │  Endpoint       │
                       │  :3002/health   │
                       └─────────────────┘
```

## Risk Assessment Algorithm

The service evaluates multiple factors to determine burnout and attrition risk:

### Burnout Risk Factors
- **Total Work Hours**: >50 hours/week triggers high risk
- **After-Hours Work**: >10 hours outside 9-6 with >45 total hours
- **Work Pattern Intensity**: Frequency and timing of activities

### Attrition Risk Factors
- **Activity Gaps**: 3+ days without activity (excluding vacation)
- **Engagement Drop**: Sudden decrease in activity levels
- **Status Check**: Cross-references with vacation/sick leave status

### Risk Levels
- **Low**: Normal work patterns, no concerning indicators
- **Medium**: Elevated work hours or after-hours activity
- **High**: Excessive work hours, activity gaps, or combination of factors

## Installation

```bash
# Install dependencies
npm install

# Build the service
npm run build

# Run in development
npm run dev

# Run in production
npm start
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_PORT` | PostgreSQL port | `5432` |
| `DB_USER` | PostgreSQL username | `placework` |
| `DB_PASS` | PostgreSQL password | `securepass` |
| `DB_NAME` | PostgreSQL database name | `placework_insights` |
| `NATS_URL` | NATS server URL | `nats://localhost:4222` |

## API Endpoints

### Health Check
```
GET /health
```

Response:
```json
{
  "status": "ok",
  "service": "burnout-scorer",
  "nats_connected": true,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Database Schema

The service automatically creates the following tables:

### insights_summary
```sql
CREATE TABLE insights_summary (
  user_id VARCHAR PRIMARY KEY,
  risk_level ENUM('low', 'medium', 'high') NOT NULL,
  risk_type ENUM('none', 'burnout', 'attrition') DEFAULT 'none',
  details JSONB NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Required Tables (must exist)
```sql
-- User activity data (from tracker service)
CREATE TABLE user_activity (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR NOT NULL,
  activity_type VARCHAR NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

-- User information
CREATE TABLE users (
  id VARCHAR PRIMARY KEY,
  active BOOLEAN DEFAULT true,
  -- Additional user fields
);

-- User status for vacation/sick leave
CREATE TABLE user_status (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR NOT NULL,
  status ENUM('vacation', 'sick', 'other') NOT NULL,
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL
);
```

## Alert System

High-risk alerts are published to NATS JetStream:

```json
{
  "user_id": "user123",
  "type": "risk_alert",
  "severity": "high",
  "risk_type": "burnout",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Docker Deployment

```bash
# Build the Docker image
docker build -t placework/scorer:1.0 .

# Run the container
docker run -d \
  -p 3002:3002 \
  -e DB_HOST=postgres \
  -e DB_USER=placework \
  -e DB_PASS=securepass \
  -e DB_NAME=placework_insights \
  -e NATS_URL=nats://nats:4222 \
  placework/scorer:1.0
```

## Kubernetes Deployment

The service is designed to run as a CronJob for daily execution:

```bash
# Deploy using Helm
helm install placework ./infra/helm/placework

# Check CronJob status
kubectl get cronjob placework-scorer

# View job history
kubectl get jobs --selector=job-name=placework-scorer
```

### CronJob Schedule
- **Schedule**: `0 2 * * *` (Daily at 2:00 AM)
- **Concurrency Policy**: `Forbid` (prevent overlapping runs)
- **Restart Policy**: `OnFailure` (retry on failures)

## Development

### Running Tests

```bash
# Type checking
npm run lint

# Build
npm run build
```

### Manual Execution

For testing purposes, the service runs immediately on startup. In production, it should be triggered by the CronJob schedule.

```bash
# Run once for testing
npm run dev
```

## Monitoring

The service provides structured logging through Winston:

```json
{
  "level": "info",
  "message": "Scored user",
  "userId": "user123",
  "riskLevel": "medium",
  "riskType": "burnout",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Performance Considerations

- **Batch Processing**: Processes all users in a single job execution
- **Database Optimization**: Uses indexes on user_id and timestamp
- **Memory Management**: Processes users sequentially to avoid memory overload
- **Error Handling**: Continues processing even if individual user scoring fails

## Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Check PostgreSQL server is running
   - Verify database credentials
   - Ensure required tables exist

2. **NATS Connection Failed**
   - Check NATS server is running
   - Verify NATS_URL environment variable
   - Alerts will be skipped but scoring continues

3. **Missing User Data**
   - Verify users table exists and has active users
   - Check user_activity table has recent data
   - Ensure user_status table is populated for vacation tracking

### Logs

Check service logs for detailed error information:

```bash
# Docker logs
docker logs <container-id>

# Kubernetes logs
kubectl logs -l app=placework-scorer
```

## Configuration

### Risk Thresholds
The service uses hardcoded thresholds that can be modified in the source code:

- `totalHours > 50`: High burnout risk
- `totalHours > 45 && afterHours > 10`: Medium burnout risk
- `gapDays >= 3`: High attrition risk (when not on vacation)

### Customization
To customize risk assessment logic, modify the `calculateBurnoutRisk` function in `burnout-scorer.ts`.

## License

This project is part of the PlaceWork platform.