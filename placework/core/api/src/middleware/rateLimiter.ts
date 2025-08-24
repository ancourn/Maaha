import rateLimit from 'express-rate-limit';

// Create the rate limiter with default memory store
const insightsRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // 10 requests per minute
  message: {
    error: 'Too many requests',
    message: 'Rate limit exceeded. Maximum 10 requests per minute.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Create a no-op rate limiter for testing
const noOpRateLimit = (req: any, res: any, next: any) => {
  next();
};

// Add reset method for testing
if (process.env.NODE_ENV === 'test') {
  (noOpRateLimit as any).reset = () => {
    // No-op for testing
  };
}

// Export the appropriate rate limiter based on environment
export default process.env.NODE_ENV === 'test' ? noOpRateLimit : insightsRateLimit;