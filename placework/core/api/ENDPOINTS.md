# PlaceWork Insights API Endpoints

## Base URL
```
http://localhost:3001/api/v1
```

## Authentication
All endpoints require the `x-user-id` header:
```
x-user-id: user-123
```

## Endpoints

### 1. Get User Insights
**GET** `/insights/me`

Get the current user's personal risk assessment and insights.

**Headers:**
- `x-user-id`: Required user ID

**Success Response (200):**
```json
{
  "data": {
    "user_id": "user-123",
    "risk_level": "medium",
    "risk_type": "burnout",
    "details": {
      "totalHours": 47,
      "afterHours": 12
    },
    "updated_at": "2024-01-01T00:00:00.000Z"
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Missing x-user-id header
- `403 Forbidden`: Access denied
- `404 Not Found`: No insights available or consent not given
- `429 Too Many Requests`: Rate limit exceeded

### 2. Get Team Insights
**GET** `/insights/team`

Get risk summary for the user's team.

**Headers:**
- `x-user-id`: Required user ID

**Success Response (200):**
```json
{
  "data": {
    "team_id": "team-alpha",
    "risk_summary": {
      "low": 8,
      "medium": 3,
      "high": 1
    },
    "total_users": 12
  }
}
```

**Error Responses:**
- `401 Unauthorized`: Missing x-user-id header
- `403 Forbidden`: Access denied
- `404 Not Found`: User not assigned to any team
- `429 Too Many Requests`: Rate limit exceeded

### 3. Opt Out of Insights
**POST** `/insights/opt-out`

Allow users to opt out of insights processing.

**Headers:**
- `x-user-id`: Required user ID

**Request Body:**
```json
{
  "user_id": "user-123",
  "reason": "privacy_concerns"
}
```

**Success Response (200):**
```json
{
  "data": {
    "user_id": "user-123",
    "consent_insights": false,
    "message": "Successfully opted out of insights"
  }
}
```

**Error Responses:**
- `400 Bad Request`: Invalid request body
- `401 Unauthorized`: Missing x-user-id header
- `403 Forbidden`: Can only opt out your own insights
- `404 Not Found`: User not found
- `429 Too Many Requests`: Rate limit exceeded

## Rate Limiting
All endpoints are rate-limited to **10 requests per minute** per IP address.

When rate limit is exceeded, returns:
```json
{
  "error": "Too many requests",
  "message": "Rate limit exceeded. Maximum 10 requests per minute."
}
```

## Error Response Format
All error responses follow this format:
```json
{
  "error": "Error Type",
  "message": "Detailed error message"
}
```

## Example Usage

### cURL Examples

```bash
# Get user insights
curl -H "x-user-id: user-123" \
     http://localhost:3001/api/v1/insights/me

# Get team insights
curl -H "x-user-id: user-123" \
     http://localhost:3001/api/v1/insights/team

# Opt out of insights
curl -X POST \
     -H "x-user-id: user-123" \
     -H "Content-Type: application/json" \
     -d '{"user_id": "user-123", "reason": "privacy_concerns"}' \
     http://localhost:3001/api/v1/insights/opt-out
```

### JavaScript Examples

```javascript
// Get user insights
const response = await fetch('http://localhost:3001/api/v1/insights/me', {
  headers: {
    'x-user-id': 'user-123'
  }
});
const data = await response.json();

// Get team insights
const teamResponse = await fetch('http://localhost:3001/api/v1/insights/team', {
  headers: {
    'x-user-id': 'user-123'
  }
});
const teamData = await teamResponse.json();

// Opt out of insights
const optOutResponse = await fetch('http://localhost:3001/api/v1/insights/opt-out', {
  method: 'POST',
  headers: {
    'x-user-id': 'user-123',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    user_id: 'user-123',
    reason: 'privacy_concerns'
  })
});
const optOutData = await optOutResponse.json();
```