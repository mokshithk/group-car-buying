import { test, expect } from '@playwright/test';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { EventEmitter } from 'node:events';
import smtpStatusHandler from '../api/auth/smtp-status.js';
import sendOtpHandler from '../api/auth/send-otp.js';
import verifyOtpHandler from '../api/auth/verify-otp.js';
import resetPasswordHandler from '../api/auth/reset-password.js';
import { sealToken } from '../api/_lib/otpToken.js';
import { getServerConfig } from '../api/_lib/otpService.js';

/**
 * Creates a mock ServerResponse that captures status, headers, and body.
 */
function createMockResponse() {
  const res = new EventEmitter() as unknown as ServerResponse & {
    _status: number;
    _headers: Record<string, string | string[]>;
    _body: string;
    statusCode: number;
    setHeader: (name: string, val: string | string[]) => void;
    getHeader: (name: string) => string | string[] | undefined;
    end: (chunk?: unknown) => void;
  };

  res._status = 200;
  res.statusCode = 200;
  res._headers = {};
  res._body = '';

  res.setHeader = (name: string, val: string | string[]) => {
    res._headers[name.toLowerCase()] = val;
  };

  res.getHeader = (name: string) => {
    return res._headers[name.toLowerCase()];
  };

  res.end = (chunk?: unknown) => {
    if (chunk) {
      res._body += String(chunk);
    }
    res._status = res.statusCode;
    res.emit('finish');
  };

  return res;
}

test.describe('API Endpoints Comprehensive Test Suite', () => {

  // ==========================================
  // 1. /api/auth/smtp-status
  // ==========================================
  test.describe('1. GET /api/auth/smtp-status', () => {
    test('returns 200 with SMTP configuration status', async ({ request }) => {
      const res = await request.get('/api/auth/smtp-status');
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toContain('application/json');

      const body = await res.json();
      expect(body).toHaveProperty('configured');
      expect(typeof body.configured).toBe('boolean');
      expect(body).toHaveProperty('email');
      expect(body).toHaveProperty('server');
      expect(body).toHaveProperty('port');
    });

    test('supports URL with trailing slash /api/auth/smtp-status/', async ({ request }) => {
      const res = await request.get('/api/auth/smtp-status/');
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty('configured');
    });

    test('responds to OPTIONS with 204 and Allow header', async ({ request }) => {
      const res = await request.fetch('/api/auth/smtp-status', { method: 'OPTIONS' });
      expect(res.status()).toBe(204);
      expect(res.headers()['allow']).toContain('GET');
    });

    test('rejects POST with 405 Method Not Allowed and Allow header', async ({ request }) => {
      const res = await request.post('/api/auth/smtp-status', { data: {} });
      expect(res.status()).toBe(405);
      expect(res.headers()['allow']).toContain('GET');
      const body = await res.json();
      expect(body.error).toContain('Method not allowed');
    });

    test('rejects DELETE with 405 Method Not Allowed', async ({ request }) => {
      const res = await request.delete('/api/auth/smtp-status');
      expect(res.status()).toBe(405);
    });
  });

  // ==========================================
  // 2. /api/auth/send-otp
  // ==========================================
  test.describe('2. POST /api/auth/send-otp', () => {
    test('responds to OPTIONS with 204 and Allow header', async ({ request }) => {
      const res = await request.fetch('/api/auth/send-otp', { method: 'OPTIONS' });
      expect(res.status()).toBe(204);
      expect(res.headers()['allow']).toContain('POST');
    });

    test('rejects GET with 405 Method Not Allowed and Allow header', async ({ request }) => {
      const res = await request.get('/api/auth/send-otp');
      expect(res.status()).toBe(405);
      expect(res.headers()['allow']).toContain('POST');
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toContain('Method not allowed');
    });

    test('rejects request with missing email (400)', async ({ request }) => {
      const res = await request.post('/api/auth/send-otp', {
        data: {},
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toContain('A valid email address is required');
    });

    test('rejects request with invalid email format (no @) (400)', async ({ request }) => {
      const res = await request.post('/api/auth/send-otp', {
        data: { email: 'notanemail' },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toContain('A valid email address is required');
    });

    test('rejects malformed JSON body with 400 Bad Request', async ({ request }) => {
      const res = await request.post('/api/auth/send-otp', {
        data: '{"email": "broken_json',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toContain('Invalid JSON payload');
    });

    test('successfully generates OTP challenge for signup', async ({ request }) => {
      const testEmail = `test_endpoint_${Date.now()}@autogroup.in`;
      const res = await request.post('/api/auth/send-otp', {
        data: { email: testEmail, type: 'signup', fullName: 'Endpoint Tester' },
        headers: { 'Content-Type': 'application/json' },
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body).toHaveProperty('challengeToken');
      expect(typeof body.challengeToken).toBe('string');
      expect(body.challengeToken.length).toBeGreaterThan(20);

      // Verify Set-Cookie header sets autogroup_otp_challenge
      const setCookie = res.headers()['set-cookie'] || '';
      expect(setCookie).toContain('autogroup_otp_challenge=');
    });

    test('successfully generates OTP challenge for recovery', async ({ request }) => {
      const testEmail = `test_recovery_${Date.now()}@autogroup.in`;
      const res = await request.post('/api/auth/send-otp', {
        data: { email: testEmail, type: 'recovery' },
        headers: { 'Content-Type': 'application/json' },
      });

      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.success).toBe(true);
      expect(body).toHaveProperty('challengeToken');
    });
  });

  // ==========================================
  // 3. /api/auth/verify-otp
  // ==========================================
  test.describe('3. POST /api/auth/verify-otp', () => {
    test('responds to OPTIONS with 204 and Allow header', async ({ request }) => {
      const res = await request.fetch('/api/auth/verify-otp', { method: 'OPTIONS' });
      expect(res.status()).toBe(204);
      expect(res.headers()['allow']).toContain('POST');
    });

    test('rejects GET with 405 Method Not Allowed', async ({ request }) => {
      const res = await request.get('/api/auth/verify-otp');
      expect(res.status()).toBe(405);
      expect(res.headers()['allow']).toContain('POST');
    });

    test('rejects missing email or missing code with 400', async ({ request }) => {
      const res1 = await request.post('/api/auth/verify-otp', {
        data: { email: 'user@test.com' },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res1.status()).toBe(400);

      const res2 = await request.post('/api/auth/verify-otp', {
        data: { code: '123456' },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res2.status()).toBe(400);
    });

    test('rejects malformed JSON body with 400', async ({ request }) => {
      const res = await request.post('/api/auth/verify-otp', {
        data: '{malformed_verify',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('Invalid JSON payload');
    });

    test('rejects tampered challenge token with 400', async ({ request }) => {
      const res = await request.post('/api/auth/verify-otp', {
        data: {
          email: 'user@test.com',
          code: '123456',
          challengeToken: 'fake.invalid.token',
        },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toContain('No matching verification challenge');
    });

    test('rejects email mismatch between challenge and verify request with 400', async () => {
      const config = getServerConfig();
      const challengeToken = sealToken(
        {
          kind: 'otp_challenge',
          email: 'original@autogroup.in',
          type: 'signup',
          code: '654321',
          attempts: 0,
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'different@autogroup.in',
          code: '654321',
          challengeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await verifyOtpHandler(reqMock, resMock);

      expect(resMock._status).toBe(400);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(false);
      expect(data.error).toContain('No matching verification challenge');
    });

    test('rejects type mismatch between challenge and verify request with 400', async () => {
      const config = getServerConfig();
      const challengeToken = sealToken(
        {
          kind: 'otp_challenge',
          email: 'user@autogroup.in',
          type: 'recovery',
          code: '888888',
          attempts: 0,
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'user@autogroup.in',
          code: '888888',
          type: 'signup',
          challengeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await verifyOtpHandler(reqMock, resMock);

      expect(resMock._status).toBe(400);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(false);
      expect(data.error).toContain('type mismatch');
    });

    test('rejects wrong verification code and returns nextChallengeToken', async () => {
      const config = getServerConfig();
      const challengeToken = sealToken(
        {
          kind: 'otp_challenge',
          email: 'tester@autogroup.in',
          type: 'signup',
          code: '123456',
          attempts: 0,
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'tester@autogroup.in',
          code: '999999',
          challengeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await verifyOtpHandler(reqMock, resMock);

      expect(resMock._status).toBe(400);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(false);
      expect(data.error).toContain('Incorrect verification code');
      expect(data).toHaveProperty('nextChallengeToken');
    });

    test('rate limits and returns 429 when max attempts reached', async () => {
      const config = getServerConfig();
      const challengeToken = sealToken(
        {
          kind: 'otp_challenge',
          email: 'bruteforce@autogroup.in',
          type: 'signup',
          code: '123456',
          attempts: 4, // 5th attempt will exceed limit
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'bruteforce@autogroup.in',
          code: '000000',
          challengeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await verifyOtpHandler(reqMock, resMock);

      expect(resMock._status).toBe(429);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(false);
      expect(data.error).toContain('Too many incorrect attempts');
    });

    test('verifies correct code and issues verified token with cookie', async () => {
      const config = getServerConfig();
      const challengeToken = sealToken(
        {
          kind: 'otp_challenge',
          email: 'successful_verify@autogroup.in',
          type: 'signup',
          code: '777888',
          attempts: 0,
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'successful_verify@autogroup.in',
          code: '777888',
          challengeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await verifyOtpHandler(reqMock, resMock);

      expect(resMock._status).toBe(200);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(true);
      expect(data).toHaveProperty('verificationToken');
      expect(typeof data.verificationToken).toBe('string');
      expect(data.verificationToken.length).toBeGreaterThan(20);

      // Check cookie was set
      const cookies = resMock._headers['set-cookie'];
      expect(cookies).toBeDefined();
    });
  });

  // ==========================================
  // 4. /api/auth/reset-password
  // ==========================================
  test.describe('4. POST /api/auth/reset-password', () => {
    test('responds to OPTIONS with 204 and Allow header', async ({ request }) => {
      const res = await request.fetch('/api/auth/reset-password', { method: 'OPTIONS' });
      expect(res.status()).toBe(204);
      expect(res.headers()['allow']).toContain('POST');
    });

    test('rejects GET with 405 Method Not Allowed and Allow header', async ({ request }) => {
      const res = await request.get('/api/auth/reset-password');
      expect(res.status()).toBe(405);
      expect(res.headers()['allow']).toContain('POST');
      const body = await res.json();
      expect(body.success).toBe(false);
      expect(body.error).toContain('Method not allowed');
    });

    test('rejects missing email with 400', async ({ request }) => {
      const res = await request.post('/api/auth/reset-password', {
        data: { newPassword: 'Password123!' },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('A valid email address is required');
    });

    test('rejects password < 8 characters with 400', async ({ request }) => {
      const res = await request.post('/api/auth/reset-password', {
        data: { email: 'user@test.com', newPassword: 'short' },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('Password must be at least 8 characters');
    });

    test('rejects malformed JSON body with 400', async ({ request }) => {
      const res = await request.post('/api/auth/reset-password', {
        data: '{malformed_reset',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(400);
      const body = await res.json();
      expect(body.error).toContain('Invalid JSON payload');
    });

    test('rejects missing or empty verification token with 401', async ({ request }) => {
      const res = await request.post('/api/auth/reset-password', {
        data: {
          email: 'user@test.com',
          newPassword: 'ValidPassword123!',
        },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(401);
      const body = await res.json();
      expect(body.error).toContain('Recovery OTP verification has expired or is missing');
    });

    test('rejects invalid or tampered verification token with 401', async ({ request }) => {
      const res = await request.post('/api/auth/reset-password', {
        data: {
          email: 'user@test.com',
          newPassword: 'ValidPassword123!',
          verificationToken: 'invalid.tampered.token',
        },
        headers: { 'Content-Type': 'application/json' },
      });
      expect(res.status()).toBe(401);
      const body = await res.json();
      expect(body.error).toContain('token is invalid or expired');
    });

    test('rejects token of wrong type (signup instead of recovery) with 401', async () => {
      const config = getServerConfig();
      const wrongTypeToken = sealToken(
        {
          kind: 'otp_verified',
          email: 'target@autogroup.in',
          type: 'signup', // Must be 'recovery' for password reset
          jti: 'test-jti-signup',
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'target@autogroup.in',
          newPassword: 'ValidPassword123!',
          verificationToken: wrongTypeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await resetPasswordHandler(reqMock, resMock);

      expect(resMock._status).toBe(401);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(false);
      expect(data.error).toContain('token is invalid or expired');
    });

    test('rejects expired recovery verification token with 401', async () => {
      const config = getServerConfig();
      const expiredToken = sealToken(
        {
          kind: 'otp_verified',
          email: 'target@autogroup.in',
          type: 'recovery',
          jti: 'test-jti-expired',
          exp: Date.now() - 1000, // Expired in past
        },
        config.otpSecret
      );

      const reqMock = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'target@autogroup.in',
          newPassword: 'ValidPassword123!',
          verificationToken: expiredToken,
        },
      } as unknown as IncomingMessage & { body: unknown };

      const resMock = createMockResponse();
      await resetPasswordHandler(reqMock, resMock);

      expect(resMock._status).toBe(401);
      const data = JSON.parse(resMock._body);
      expect(data.success).toBe(false);
      expect(data.error).toContain('token is invalid or expired');
    });
  });

  // ==========================================
  // 5. Serverless Handler Direct Invocation Tests
  // ==========================================
  test.describe('5. Direct Serverless Function Entrypoint Execution', () => {
    test('smtp-status handler executes as Vercel serverless function', async () => {
      const req = { method: 'GET', headers: {} } as unknown as IncomingMessage & { body: unknown };
      const res = createMockResponse();

      await smtpStatusHandler(req, res);
      expect(res._status).toBe(200);
      const body = JSON.parse(res._body);
      expect(body).toHaveProperty('configured');
    });

    test('send-otp handler executes as Vercel serverless function', async () => {
      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: { email: 'direct_handler@autogroup.in', type: 'signup' },
      } as unknown as IncomingMessage & { body: unknown };
      const res = createMockResponse();

      await sendOtpHandler(req, res);
      expect(res._status).toBe(200);
      const body = JSON.parse(res._body);
      expect(body.success).toBe(true);
      expect(body).toHaveProperty('challengeToken');
    });

    test('verify-otp handler executes as Vercel serverless function', async () => {
      const config = getServerConfig();
      const challengeToken = sealToken(
        {
          kind: 'otp_challenge',
          email: 'direct_verify@autogroup.in',
          type: 'signup',
          code: '333444',
          attempts: 0,
          exp: Date.now() + 600000,
        },
        config.otpSecret
      );

      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'direct_verify@autogroup.in',
          code: '333444',
          challengeToken,
        },
      } as unknown as IncomingMessage & { body: unknown };
      const res = createMockResponse();

      await verifyOtpHandler(req, res);
      expect(res._status).toBe(200);
      const body = JSON.parse(res._body);
      expect(body.success).toBe(true);
      expect(body).toHaveProperty('verificationToken');
    });

    test('reset-password handler executes as Vercel serverless function with proper guard', async () => {
      const req = {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: {
          email: 'direct_reset@autogroup.in',
          newPassword: 'SecurePassword123!',
          verificationToken: 'bad_token',
        },
      } as unknown as IncomingMessage & { body: unknown };
      const res = createMockResponse();

      await resetPasswordHandler(req, res);
      expect(res._status).toBe(401);
      const body = JSON.parse(res._body);
      expect(body.success).toBe(false);
    });
  });
});
