const { test } = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture(fetch) {
  const providers = load('shared/consumer/socialProviders');
  function load(name) {
    const source = fs.readFileSync(path.join(__dirname, '../src', name + '.ts'), 'utf8');
    const js = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
    }).outputText;
    const exports = {};
    vm.runInNewContext(js, { exports, require: () => providers, location: { pathname:'/login' },
      sessionStorage: { getItem: () => null }, fetch });
    return exports;
  }
  return load('lib/api');
}

test('concurrent requests share one token renewal and retry once', async () => {
  let refreshed = false, renewals = 0;
  const { request } = fixture(async url => {
    if (url.endsWith('/token/refresh')) {
      renewals++;
      await new Promise(resolve => setImmediate(resolve));
      refreshed = true;
      return new Response(null, {status:204});
    }
    return new Response('{}', {status:refreshed ? 200 : 401});
  });
  await Promise.all(['/owner/shop','/owner/profile','/owner/slots'].map(url => request(url)));
  assert.equal(renewals,1);
});

test('a failed renewal preserves server error status', async () => {
  const {api} = fixture(async url => new Response('{}',{status:url.endsWith('/refresh') ? 503 : 401}));
  await assert.rejects(api.auth.me(),{status:503});
});

test('never retry single-use login codes', async () => {
  let calls=0;
  const {api} = fixture(async () => { calls++;return new Response('{}',{status:401}); });
  await assert.rejects(api.auth.socialCode('naver','test','https://example.test'),{status:401});
  assert.equal(calls,1);
});

test('incomplete dashboard and slots are errors, not empty results', async () => {
  const {api} = fixture(async () => new Response('{}'));
  await assert.rejects(api.dashboard.get());
  await assert.rejects(api.slots.list());
});
