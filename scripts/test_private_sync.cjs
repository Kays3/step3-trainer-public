const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const storeCode = html.slice(html.indexOf('function b64e('), html.indexOf('function ghFill('));

test('every progress upload checks current visibility before transmitting progress', async () => {
  let visibility = 'private';
  let writes = 0;
  const fetch = async (url, options) => {
    if (url === 'https://api.github.com/repos/learner/history')
      return {ok: true, json: async () => ({visibility})};
    assert.equal(options.method, 'PUT');
    writes++;
    return {ok: true, json: async () => ({content: {sha: 'fixture'}})};
  };
  const env = {fetch, TextEncoder, btoa, S: {days: {}}, ymd: () => '2030-01-01'};
  const create = vm.runInNewContext(storeCode + '\nghDB', env);
  const store = create({owner: 'learner', repo: 'history', token: 'test-only'});
  const progress = store.doc('progress/main');
  await store.checkPrivate();
  await progress.set({updated: 1});
  assert.equal(writes, 1);
  for (visibility of ['public', 'internal', undefined]) {
    await assert.rejects(progress.set({updated: 2}), /Private repository required/);
    assert.equal(writes, 1);
  }
});
