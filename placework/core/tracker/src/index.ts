import { connect, NatsConnection, JetStreamManager } from 'nats';
import { Client } from 'pg';
import express from 'express';
import winston from 'winston';
import knex from 'knex';

// Logger configuration
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()]
});

// Database configuration
const db = knex({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'placework',
    password: process.env.DB_PASS || 'securepass',
    database: process.env.DB_NAME || 'placework_events'
  },
  pool: { min: 1, max: 5 }
});

// NATS connection
let nc: NatsConnection;
let js: any;

// Activity buffer for batch processing
const activityBuffer: any[] = [];
let batchTimer: NodeJS.Timeout | null = null;

// Express health server
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  const isConnected = nc && !nc.isClosed();
  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'ok' : 'error',
    service: 'activity-tracker',
    nats_connected: isConnected,
    buffered_events: activityBuffer.length,
    timestamp: new Date().toISOString()
  });
});

const healthServer = app.listen(3001, () => {
  logger.info('Health server running on http://localhost:3001/health');
});

// Batch write to database
async function flushBuffer(): Promise<void> {
  if (activityBuffer.length === 0) return;
  
  const batch = [...activityBuffer];
  activityBuffer.length = 0;
  
  try {
    await db('user_activity').insert(batch);
    logger.info(`Batch inserted: ${batch.length} events`);
  } catch (err) {
    logger.error('Failed to insert batch', { error: (err as Error).message });
    // Re-add to buffer on failure
    activityBuffer.push(...batch);
  }
}

// Start batch timer
function startBatchTimer(): void {
  if (batchTimer) clearInterval(batchTimer);
  batchTimer = setInterval(flushBuffer, 10000); // Every 10 seconds
}

// Connect to NATS
async function connectNats(): Promise<void> {
  try {
    nc = await connect({
      servers: process.env.NATS_URL || 'nats://localhost:4222',
      reconnect: true,
      maxReconnectAttempts: 10,
      reconnectTimeWait: 2000
    });
    
    js = nc.jetstream();
    logger.info('Connected to NATS JetStream');
    
    // Create stream if it doesn't exist
    try {
      await js.streams.add({ name: 'ACTIVITY', subjects: ['user.activity'] });
      logger.info('Created ACTIVITY stream');
    } catch (err) {
      // Stream might already exist
      logger.info('ACTIVITY stream already exists or creation failed');
    }
    
    // Subscribe to user activity
    const sub = await js.subscribe('user.activity', {
      ackPolicy: 'explicit',
      durableName: 'activity-tracker'
    });
    
    (async () => {
      for await (const msg of sub) {
        try {
          const data = JSON.parse(msg.string());
          activityBuffer.push({
            user_id: data.user_id,
            activity_type: data.type,
            timestamp: new Date(data.timestamp || Date.now()),
            metadata: data.metadata || {}
          });
          await msg.ack();
        } catch (err) {
          logger.error('Invalid message format', { 
            error: (err as Error).message, 
            raw: msg.string() 
          });
          await msg.nak();
        }
      }
    })();
  } catch (err) {
    logger.error('NATS connection failed', { error: (err as Error).message });
    setTimeout(connectNats, 5000);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  if (batchTimer) clearInterval(batchTimer);
  await flushBuffer();
  if (nc && !nc.isClosed()) await nc.close();
  healthServer.close();
  await db.destroy();
  process.exit(0);
});

// Initialize
(async () => {
  try {
    // Ensure table exists
    const exists = await db.schema.hasTable('user_activity');
    if (!exists) {
      await db.schema.createTable('user_activity', (table) => {
        table.increments('id').primary();
        table.string('user_id').notNullable();
        table.string('activity_type').notNullable();
        table.timestamp('timestamp').defaultTo(db.fn.now());
        table.jsonb('metadata').defaultTo('{}');
        table.index('user_id');
        table.index('timestamp');
      });
      logger.info('Created user_activity table');
    }
    
    startBatchTimer();
    await connectNats();
  } catch (err) {
    logger.error('Startup failed', { error: (err as Error).message });
    process.exit(1);
  }
})();