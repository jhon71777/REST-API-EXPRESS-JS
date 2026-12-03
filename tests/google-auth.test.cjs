const assert = require('node:assert/strict');
const { randomBytes, randomUUID, createHash } = require('node:crypto');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const { readGoogleOAuthConfig } = require('../dist/src/auth/google-config');
const { GoogleOidcProvider } = require('../dist/src/auth/google-provider');
const { verifyAccessToken } = require('../dist/src/auth/jwt');
const { globalErrorHandler } = require('../dist/src/middlewares/errorHandler.middleware');
const { createGoogleAuthRouter } = require('../dist/src/routes/google-auth.routes');
const { GoogleAuthService } = require('../dist/src/services/google-auth.service');

process.env.JWT_SECRET = randomBytes(32).toString('base64url');

const testEmail = 'controllabs.demo@gmail.com';
const endpoint = '/api/v1/auth/google';
const env = {
  GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'local-test-client-secret',
  GOOGLE_REDIRECT_URI: 'http://127.0.0.1:5000' + endpoint + '/callback',
  GOOGLE_WORKSPACE_DOMAIN: 'example.edu',
  GOOGLE_TEST_EMAILS: testEmail
};

const withApp = async (router, callback) => {
  const app = express();
  app.use(endpoint, router);
  app.use(globalErrorHandler);
  const server = app.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    await callback('http://127.0.0.1:' + server.address().port + endpoint);
  } finally {
    server.close();
    await once(server, 'close');
  }
};

test('Google inactivo conserva la API y devuelve 503 en su ruta de inicio', async () => {
  const config = readGoogleOAuthConfig({});
  assert.equal(config, null);
  await withApp(createGoogleAuthRouter(config), async (url) => {
    assert.equal((await fetch(url)).status, 503);
  });
});

test('el dominio Workspace se comprueba con la identidad verificada y no con el sufijo del correo', async () => {
  const config = readGoogleOAuthConfig(env);
  const identity = { subject: 'example-subject', email: 'docente@example.edu', name: 'Docente' };
  const repository = {
    async findOrLinkGoogleUser() {
      return { id: randomUUID(), email: identity.email, rol: 'INSTRUCTOR' };
    }
  };
  const service = new GoogleAuthService(repository, config);
  await assert.rejects(service.login(identity), { code: 'FORBIDDEN' });
  await assert.rejects(service.login({ ...identity, hostedDomain: 'otro.edu' }), { code: 'FORBIDDEN' });
  const { accessToken } = await service.login({ ...identity, hostedDomain: 'example.edu' });
  assert.equal(verifyAccessToken(accessToken).rol, 'INSTRUCTOR');
  assert.throws(() => readGoogleOAuthConfig({
    ...env,
    GOOGLE_REDIRECT_URI: 'https://api.example.edu' + endpoint + '/callback'
  }), /demostración local/);
});

test('el callback valida la cookie, el estado y PKCE antes de emitir el JWT', async () => {
  const config = readGoogleOAuthConfig(env);
  const oidc = new GoogleOidcProvider(config);
  let exchangeCount = 0;
  let sentChallenge;
  let sentNonce;
  const provider = {
    authorizationUrl(state, challenge) {
      sentChallenge = challenge;
      sentNonce = state.nonce;
      return oidc.authorizationUrl(state, challenge);
    },
    async exchangeCode(code, request) {
      exchangeCount += 1;
      assert.equal(code, 'code-from-google');
      assert.equal(request.nonce, sentNonce);
      assert.equal(createHash('sha256').update(request.codeVerifier).digest('base64url'), sentChallenge);
      return { subject: 'google-subject', email: testEmail, name: 'Demostración' };
    }
  };
  const user = { id: randomUUID(), email: testEmail, rol: 'INSTRUCTOR' };
  const service = new GoogleAuthService({ async findOrLinkGoogleUser() { return user; } }, config);

  await withApp(createGoogleAuthRouter(config, provider, service), async (url) => {
    const start = await fetch(url, { redirect: 'manual' });
    assert.equal(start.status, 302);
    const location = new URL(start.headers.get('location'));
    assert.equal(location.hostname, 'accounts.google.com');
    assert.equal(location.searchParams.get('code_challenge_method'), 'S256');
    assert.equal(location.searchParams.get('code_challenge'), sentChallenge);
    assert.equal(location.searchParams.get('nonce'), sentNonce);
    const cookie = start.headers.get('set-cookie');
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    const cookiePair = cookie.split(';')[0];
    const state = location.searchParams.get('state');
    const callback = url + '/callback?code=code-from-google&state=';

    assert.equal((await fetch(callback + state)).status, 401);
    assert.equal((await fetch(callback + 'different-state', { headers: { cookie: cookiePair } })).status, 401);
    assert.equal(exchangeCount, 0);
    const result = await fetch(callback + state, { headers: { cookie: cookiePair } });
    assert.equal(result.status, 200);
    assert.equal(result.headers.get('cache-control'), 'no-store');
    assert.match(result.headers.get('set-cookie'), /^controllabs_google_state=;/);
    const { data } = await result.json();
    assert.deepEqual(verifyAccessToken(data.accessToken), user);
    assert.equal(exchangeCount, 1);
  });
});
