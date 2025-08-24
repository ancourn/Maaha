import { Request, Response } from 'express';
import knex from 'knex';
import { z } from 'zod';
import Router from 'express';
import insightsRateLimit from './middleware/rateLimiter';

// Database configuration
const db = knex({
  client: 'pg',
  connection: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'placework',
    password: process.env.DB_PASS || 'securepass',
    database: process.env.DB_NAME || 'placework_insights'
  },
  pool: { min: 1, max: 5 }
});

// Validation schemas
const optOutSchema = z.object({
  user_id: z.string().min(1),
});

// Helper function to check user consent
async function checkUserConsent(userId: string): Promise<boolean> {
  try {
    const user = await db('users')
      .where('id', userId)
      .select('consent_insights')
      .first();
    
    return user?.consent_insights !== false;
  } catch (error) {
    console.error('Error checking user consent:', error);
    return false;
  }
}

// Helper function to check OpenFGA authorization (simplified for now)
async function checkAuthorization(userId: string, resource: string, action: string): Promise<boolean> {
  // TODO: Implement proper OpenFGA integration
  // For now, allow access if user is accessing their own data
  if (resource.includes(userId)) {
    return true;
  }
  
  // For team access, we would check if user has permission to view team insights
  if (resource.startsWith('team:')) {
    // Extract team ID and check if user belongs to team
    const teamId = resource.replace('team:', '');
    try {
      const user = await db('users')
        .where('id', userId)
        .where('team_id', teamId)
        .first();
      
      return !!user;
    } catch (error) {
      console.error('Error checking team membership:', error);
      return false;
    }
  }
  
  return false;
}

// Helper function to get user's team ID
async function getUserTeam(userId: string): Promise<string | null> {
  try {
    const user = await db('users')
      .where('id', userId)
      .select('team_id')
      .first();
    
    return user?.team_id || null;
  } catch (error) {
    console.error('Error getting user team:', error);
    return null;
  }
}

// GET /insights/me - Get user's risk score
async function getUserInsights(req: Request, res: Response) {
  try {
    const userId = req.headers['x-user-id'] as string;
    
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'User ID required'
      });
    }

    // Check user consent
    const hasConsent = await checkUserConsent(userId);
    if (!hasConsent) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No insights available or consent not given'
      });
    }

    // Check authorization (user can access own data)
    const isAuthorized = await checkAuthorization(userId, `insights:${userId}`, 'view');
    if (!isAuthorized) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied'
      });
    }

    // Get user's risk score
    const insight = await db('insights_summary')
      .where('user_id', userId)
      .select('user_id', 'risk_level', 'risk_type', 'details', 'updated_at')
      .first();

    if (!insight) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'No insights found for user'
      });
    }

    res.json({
      data: {
        user_id: insight.user_id,
        risk_level: insight.risk_level,
        risk_type: insight.risk_type,
        details: typeof insight.details === 'string' ? JSON.parse(insight.details) : insight.details,
        updated_at: insight.updated_at
      }
    });

  } catch (error) {
    console.error('Error getting user insights:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve user insights'
    });
  }
}

// GET /insights/team - Get team risk summary
async function getTeamInsights(req: Request, res: Response) {
  try {
    const userId = req.headers['x-user-id'] as string;
    
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'User ID required'
      });
    }

    // Get user's team
    const teamId = await getUserTeam(userId);
    if (!teamId) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not assigned to any team'
      });
    }

    // Check authorization (user can access team data)
    const isAuthorized = await checkAuthorization(userId, `team:${teamId}`, 'view_insights');
    if (!isAuthorized) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Access denied'
      });
    }

    // Get team risk summary
    const teamSummary = await db('insights_summary')
      .join('users', 'insights_summary.user_id', 'users.id')
      .where('users.team_id', teamId)
      .where('users.consent_insights', true)
      .select('risk_level')
      .groupBy('risk_level')
      .count('* as count')
      .orderBy('risk_level');

    // Format response
    const summary = {
      low: 0,
      medium: 0,
      high: 0
    };

    teamSummary.forEach(row => {
      if (row.risk_level in summary) {
        summary[row.risk_level as keyof typeof summary] = parseInt(row.count as string);
      }
    });

    res.json({
      data: {
        team_id: teamId,
        risk_summary: summary,
        total_users: Object.values(summary).reduce((sum, count) => sum + count, 0)
      }
    });

  } catch (error) {
    console.error('Error getting team insights:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve team insights'
    });
  }
}

// POST /insights/opt-out - Opt out of insights
async function optOutInsights(req: Request, res: Response) {
  try {
    const userId = req.headers['x-user-id'] as string;
    
    if (!userId) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'User ID required'
      });
    }

    // Validate request body
    const validationResult = optOutSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid request body',
        details: validationResult.error.issues
      });
    }

    const { user_id: requestedUserId } = validationResult.data;

    // Check authorization (user can only opt-out themselves)
    const isAuthorized = await checkAuthorization(userId, `user:${requestedUserId}`, 'update');
    if (!isAuthorized || userId !== requestedUserId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Can only opt out your own insights'
      });
    }

    // Update user consent
    const updated = await db('users')
      .where('id', requestedUserId)
      .update({ consent_insights: false })
      .returning(['id', 'consent_insights']);

    if (updated.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found'
      });
    }

    res.json({
      data: {
        user_id: updated[0].id,
        consent_insights: updated[0].consent_insights,
        message: 'Successfully opted out of insights'
      }
    });

  } catch (error) {
    console.error('Error opting out of insights:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to opt out of insights'
    });
  }
}

// Create and configure the insights router
export function createInsightsRouter() {
  const router = Router();
  
  // Apply rate limiting to all insights routes
  router.use(insightsRateLimit);

  // Insights routes
  router.get('/insights/me', getUserInsights);
  router.get('/insights/team', getTeamInsights);
  router.post('/insights/opt-out', optOutInsights);

  return router;
}

// Apply insights routes to the main app
export function applyInsightsRoutes(app: any) {
  const insightsRouter = createInsightsRouter();
  app.use('/api/v1', insightsRouter);
}