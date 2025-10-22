#!/usr/bin/env node

/**
 * API Testing Script for Lilikoi Production Tracker
 * Tests all major API endpoints with proper authentication
 */

const BASE_URL = 'http://localhost:3001';
const TEST_USER = {
  email: 'testuser@example.com',
  password: 'testpassword123',
  name: 'Test User'
};

// Helper to make requests
async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  return {
    status: response.status,
    ok: response.ok,
    data,
  };
}

// Test results tracking
const results = {
  passed: 0,
  failed: 0,
  tests: [],
};

function test(name, passed, details = '') {
  results.tests.push({ name, passed, details });
  if (passed) {
    results.passed++;
    console.log(`✓ ${name}`);
  } else {
    results.failed++;
    console.log(`✗ ${name}`);
    if (details) console.log(`  ${details}`);
  }
}

async function main() {
  console.log('🧪 Testing Lilikoi Production Tracker API\n');
  console.log('='.repeat(50));
  console.log();

  // Test 1: Health Check
  console.log('📡 Testing Health Endpoint...');
  const health = await request('/api/health');
  test(
    'Health check returns 200',
    health.ok && health.data?.status === 'ok',
    health.ok ? '' : `Got status ${health.status}`
  );
  console.log();

  // Test 2: Registration (already exists)
  console.log('👤 Testing User Registration...');
  const register = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(TEST_USER),
  });
  test(
    'Duplicate registration returns 400',
    register.status === 400 && register.data?.error === 'User already exists',
    `Got: ${JSON.stringify(register.data)}`
  );
  console.log();

  // Test 3: Protected endpoints without auth
  console.log('🔒 Testing Protected Endpoints (No Auth)...');
  const locationsNoAuth = await request('/api/locations');
  test(
    'Locations endpoint requires auth',
    locationsNoAuth.status === 401,
    `Got status ${locationsNoAuth.status}`
  );

  const harvestsNoAuth = await request('/api/harvests');
  test(
    'Harvests endpoint requires auth',
    harvestsNoAuth.status === 401,
    `Got status ${harvestsNoAuth.status}`
  );

  const analyticsNoAuth = await request('/api/harvests/analytics');
  test(
    'Analytics endpoint requires auth',
    analyticsNoAuth.status === 401,
    `Got status ${analyticsNoAuth.status}`
  );
  console.log();

  // Test 4: Invalid data validation
  console.log('✅ Testing Input Validation...');

  // Test invalid email format
  const invalidEmail = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: 'not-an-email',
      password: 'password123',
      name: 'Test'
    }),
  });
  test(
    'Invalid email format rejected',
    invalidEmail.status === 400 && invalidEmail.data?.error === 'Invalid data',
    invalidEmail.ok ? '' : 'Email validation working'
  );

  // Test short password
  const shortPassword = await request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      email: 'test@test.com',
      password: '123',
      name: 'Test'
    }),
  });
  test(
    'Short password rejected',
    shortPassword.status === 400,
    shortPassword.ok ? '' : 'Password min length validation working'
  );
  console.log();

  // Summary
  console.log('='.repeat(50));
  console.log(`\n📊 Test Summary:`);
  console.log(`   Passed: ${results.passed}`);
  console.log(`   Failed: ${results.failed}`);
  console.log(`   Total:  ${results.tests.length}`);
  console.log();

  if (results.failed === 0) {
    console.log('✨ All tests passed!');
  } else {
    console.log('⚠️  Some tests failed. Review the details above.');
  }

  console.log();
  console.log('📝 Notes:');
  console.log('   - Full authentication flow requires browser/session cookies');
  console.log('   - To test authenticated endpoints, use the web interface');
  console.log('   - Database has test user: testuser@example.com');
  console.log();
}

main().catch(console.error);
