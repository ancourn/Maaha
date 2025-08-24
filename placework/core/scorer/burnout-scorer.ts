import { connect, JetStreamClient } from 'nats';
import Knex from 'knex';
import express from 'express';
import winston from 'winston';

// Logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [new winston.transports.Console()]
});

// PostgreSQL with Knex
const knex = Knex({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'placework',
    password: process.env.DB_PASS || 'securepass',
    database: process.env.DB_NAME || 'placework_insights'
  },
  pool: { min: 1, max: 5 }
});

// NATS Connection
let nc: any;
let js: JetStreamClient;

// Express Health Server
const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  const isConnected = nc && !nc.isClosed();
  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'ok' : 'error',
    service: 'burnout-scorer',
    nats_connected: isConnected,
    timestamp: new Date().toISOString()
  });
});

const healthServer = app.listen(3002, () => {
  logger.info('Health server running on http://localhost:3002/health');
});

// Risk calculation
async function calculateBurnoutRisk(userId: string) {
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  
  try {
    // Get user activity
    const activities = await knex('user_activity')
      .where('user_id', userId)
      .where('timestamp', '>=', oneWeekAgo)
      .select('timestamp', 'activity_type');
    
    const totalHours = activities.length;
    const afterHours = activities.filter(act => {
      const hour = new Date(act.timestamp).getHours();
      return hour < 9 || hour >= 18; // Outside 9–6
    }).length;
    
    // Check for 3+ day gap
    const sorted = activities.map(a => new Date(a.timestamp)).sort((a, b) => a.getTime() - b.getTime());
    let hasGap = false;
    
    if (sorted.length > 0) {
      const now = new Date();
      const lastActive = sorted[sorted.length - 1];
      const gapDays = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      
      const onVacation = await knex('user_status')
        .where('user_id', userId)
        .where('status', 'vacation')
        .where('start_date', '<=', now)
        .where('end_date', '>=', now)
        .first();
      
      if (gapDays >= 3 && !onVacation) {
        hasGap = true;
      }
    }
    
    // Determine risk
    let riskLevel = 'low';
    let riskType = 'none';
    
    if (totalHours > 50) {
      riskLevel = 'high';
      riskType = 'burnout';
    } else if (totalHours > 45 && afterHours > 10) {
      riskLevel = 'medium';
      riskType = 'burnout';
    }
    
    if (hasGap) {
      riskLevel = 'high';
      riskType = 'attrition'; // 離職
    }
    
    return {
      user_id: userId,
      risk_level: riskLevel,
      risk_type: riskType,
      details: { totalHours, afterHours, hasGap },
      calculated_at: new Date().toISOString()
    };
  } catch (err: any) {
    logger.error('Error calculating risk', { userId, error: err.message });
    throw err;
  }
}

// Save to insights_summary
async function saveRiskResult(result: any) {
  await knex('insights_summary')
    .insert({
      user_id: result.user_id,
      risk_level: result.risk_level,
      risk_type: result.risk_type,
      details: JSON.stringify(result.details),
      updated_at: result.calculated_at
    })
    .onConflict('user_id')
    .merge();
}

// Emit alert via NATS
async function emitAlert(result: any) {
  if (result.risk_level === 'high' && nc && !nc.isClosed()) {
    const alert = {
      user_id: result.user_id,
      type: 'risk_alert',
      severity: 'high',
      risk_type: result.risk_type,
      timestamp: new Date().toISOString()
    };
    await nc.publish('alert.risk', Buffer.from(JSON.stringify(alert)));
    logger.info('High-risk alert emitted', { userId: result.user_id, riskType: result.risk_type });
  }
}

// Main execution
async function runScorer() {
  logger.info('Starting daily burnout risk scoring job...');
  
  try {
    // Get all active users
    const users = await knex('users').where('active', true).select('id');
    logger.info(`Processing risk for ${users.length} users`);
    
    for (const user of users) {
      const result = await calculateBurnoutRisk(user.id);
      await saveRiskResult(result);
      await emitAlert(result);
      logger.info('Scored user', { userId: user.id, riskLevel: result.risk_level, riskType: result.risk_type });
    }
    
    logger.info('Daily scoring job completed.');
  } catch (err: any) {
    logger.error('Scorer job failed', { error: err.message });
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  logger.info('Shutting down gracefully...');
  if (nc && !nc.isClosed()) await nc.close();
  healthServer.close();
  await knex.destroy();
  process.exit(0);
});

// Initialize
(async () => {
  try {
    // Ensure insights_summary table exists
    const exists = await knex.schema.hasTable('insights_summary');
    if (!exists) {
      await knex.schema.createTable('insights_summary', table => {
        table.string('user_id').primary();
        table.enu('risk_level', ['low', 'medium', 'high']).notNullable();
        table.enu('risk_type', ['none', 'burnout', 'attrition']).defaultTo('none');
        table.jsonb('details').notNullable();
        table.timestamp('updated_at').defaultTo(knex.fn.now());
      });
      logger.info('Created insights_summary table');
    }
    
    // Connect to NATS (optional for alerts)
    try {
      nc = await connect({ servers: process.env.NATS_URL || 'nats://localhost:4222' });
      js = nc.jetstream();
      logger.info('Connected to NATS');
    } catch (err) {
      logger.warn('NATS connection failed, alerts will not be sent', { error: (err as any).message });
    }
    
    // Run now (for testing) - in production, this will be triggered by CronJob
    await runScorer();
  } catch (err: any) {
    logger.error('Startup failed', { error: err.message });
    process.exit(1);
  }
})();