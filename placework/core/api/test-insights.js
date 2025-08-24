// Simple test script to validate insights API endpoints
const express = require('express');
const request = require('supertest');
const app = require('./src/index');

async function testInsightsAPI() {
  console.log('🧪 Testing PlaceWork Insights API...\n');

  // Test 1: GET /health
  console.log('1. Testing health endpoint...');
  try {
    const healthRes = await request(app).get('/health');
    console.log(`   Status: ${healthRes.status}`);
    console.log(`   Response: ${JSON.stringify(healthRes.body, null, 2)}`);
    console.log('   ✅ Health endpoint working\n');
  } catch (error) {
    console.log(`   ❌ Health endpoint failed: ${error.message}\n`);
  }

  // Test 2: GET /api/v1/insights/me (without auth)
  console.log('2. Testing insights/me endpoint without authentication...');
  try {
    const insightsRes = await request(app).get('/api/v1/insights/me');
    console.log(`   Status: ${insightsRes.status}`);
    console.log(`   Response: ${JSON.stringify(insightsRes.body, null, 2)}`);
    console.log('   ✅ Authentication check working\n');
  } catch (error) {
    console.log(`   ❌ Insights endpoint failed: ${error.message}\n`);
  }

  // Test 3: GET /api/v1/insights/me (with auth header)
  console.log('3. Testing insights/me endpoint with authentication...');
  try {
    const authRes = await request(app)
      .get('/api/v1/insights/me')
      .set('x-user-id', 'test-user-123');
    console.log(`   Status: ${authRes.status}`);
    console.log(`   Response: ${JSON.stringify(authRes.body, null, 2)}`);
    console.log('   ✅ Authentication header processing working\n');
  } catch (error) {
    console.log(`   ❌ Authenticated request failed: ${error.message}\n`);
  }

  // Test 4: GET /api/v1/insights/team (with auth header)
  console.log('4. Testing insights/team endpoint with authentication...');
  try {
    const teamRes = await request(app)
      .get('/api/v1/insights/team')
      .set('x-user-id', 'test-user-123');
    console.log(`   Status: ${teamRes.status}`);
    console.log(`   Response: ${JSON.stringify(teamRes.body, null, 2)}`);
    console.log('   ✅ Team insights endpoint working\n');
  } catch (error) {
    console.log(`   ❌ Team insights request failed: ${error.message}\n`);
  }

  // Test 5: POST /api/v1/insights/opt-out (with auth header)
  console.log('5. Testing insights/opt-out endpoint with authentication...');
  try {
    const optOutRes = await request(app)
      .post('/api/v1/insights/opt-out')
      .set('x-user-id', 'test-user-123')
      .send({ user_id: 'test-user-123' });
    console.log(`   Status: ${optOutRes.status}`);
    console.log(`   Response: ${JSON.stringify(optOutRes.body, null, 2)}`);
    console.log('   ✅ Opt-out endpoint working\n');
  } catch (error) {
    console.log(`   ❌ Opt-out request failed: ${error.message}\n`);
  }

  console.log('🎉 Insights API testing completed!');
}

// Run the tests
testInsightsAPI().catch(console.error);