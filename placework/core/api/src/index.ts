import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import winston from 'winston';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'placework-api',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// Root Endpoint
app.get('/', (req, res) => {
  res.json({
    message: "Welcome to PlaceWork 🏡💼",
    tagline: "Where work supports life, not consumes it.",
    links: [
      { rel: "health", href: "/health" },
      { rel: "insights", href: "/api/v1/insights" }
    ]
  });
});

// Import and apply insights routes
import { applyInsightsRoutes } from './insights';
applyInsightsRoutes(app);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found'
  });
});

// Only start server if this file is run directly
if (require.main === module) {
  // Start Server
  app.listen(PORT, () => {
    logger.info(`PlaceWork API is running on http://localhost:${PORT}`);
  });
}

export default app;