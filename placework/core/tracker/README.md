# PlaceWork Activity Tracker

A robust activity tracking service that processes user events from NATS JetStream and stores them in PostgreSQL with batch processing capabilities.

## Features

- **NATS JetStream Integration**: Subscribe to user activity events with durable subscriptions
- **PostgreSQL Storage**: Efficient storage with proper indexing for user activity data
- **Batch Processing**: Automatic batch writes every 10 seconds for optimal performance
- **Health Monitoring**: Built-in health check endpoint for monitoring service status
- **Graceful Shutdown**: Proper cleanup of resources on service termination
- **TypeScript**: Full TypeScript support with strict type checking
- **Docker Support**: Production-ready Docker container with multi-stage builds

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   NATS JetStream│───▶│  Activity       │───▶│   PostgreSQL    │
│                 │    │  Tracker        │    │                 │
│ user.activity   │    │  Service        │    │ user_activity   │
│   stream        │    │                 │    │   table         │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                               │
                               ▼
                       ┌─────────────────┐
                       │  Health Check   │
                       │  Endpoint       │
                       │  :3001/health   │
                       └─────────────────┘
```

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
| `DB_NAME` | PostgreSQL database name | `placework_events` |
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
  "service": "activity-tracker",
  "nats_connected": true,
  "buffered_events": 0,
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Event Format

The service expects events in the following format:

```json
{
  "user_id": "user123",
  "type": "page_view",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "metadata": {
    "page": "/dashboard",
    "referrer": "/login"
  }
}
```

## Database Schema

The service automatically creates the following table:

```sql
CREATE TABLE user_activity (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR NOT NULL,
  activity_type VARCHAR NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_user_activity_user_id ON user_activity(user_id);
CREATE INDEX idx_user_activity_timestamp ON user_activity(timestamp);
```

## Docker Deployment

```bash
# Build the Docker image
docker build -t placework/tracker:1.0 .

# Run the container
docker run -d \
  -p 3001:3001 \
  -e DB_HOST=postgres \
  -e DB_USER=placework \
  -e DB_PASS=securepass \
  -e DB_NAME=placework_events \
  -e NATS_URL=nats://nats:4222 \
  placework/tracker:1.0
```

## Kubernetes Deployment

The service includes Helm templates for Kubernetes deployment:

```bash
# Deploy using Helm
helm install placework ./infra/helm/placework

# Check deployment status
kubectl get pods -l app=placework-tracker
```

## Development

### Running Tests

```bash
# Type checking
npm run lint

# Build
npm run build
```

### Monitoring

The service provides structured logging through Winston:

```json
{
  "level": "info",
  "message": "Batch inserted: 100 events",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Performance Considerations

- **Batch Processing**: Events are buffered and written in batches every 10 seconds
- **Connection Pooling**: Database connections are pooled (1-5 connections)
- **Indexing**: Proper indexes on user_id and timestamp for query performance
- **Memory Management**: Buffer size is monitored and flushed on service shutdown

## Troubleshooting

### Common Issues

1. **NATS Connection Failed**
   - Check NATS server is running
   - Verify NATS_URL environment variable
   - Check network connectivity

2. **Database Connection Failed**
   - Check PostgreSQL server is running
   - Verify database credentials
   - Check database exists

3. **High Memory Usage**
   - Monitor buffer size in health endpoint
   - Check batch processing is working
   - Verify database writes are successful

### Logs

Check service logs for detailed error information:

```bash
# Docker logs
docker logs <container-id>

# Kubernetes logs
kubectl logs <pod-name>
```

## License

This project is part of the PlaceWork platform.