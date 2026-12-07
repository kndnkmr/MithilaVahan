import test from 'node:test';
import assert from 'node:assert';
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
const { pickLang } = await import('../src/services/i18n.js');

test('pickLang returns the half for the chosen language', () => {
  store.mv_lang = 'en';
  assert.strictEqual(pickLang('Rate for each km. / प्रति किलोमीटर दर।'), 'Rate for each km.');
  store.mv_lang = 'hi';
  assert.strictEqual(pickLang('Rate for each km. / प्रति किलोमीटर दर।'), 'प्रति किलोमीटर दर।');
  assert.strictEqual(pickLang('Tempo / Van'), 'Tempo / Van'); // no Hindi half: unchanged
  assert.strictEqual(pickLang('PhonePe/GPay / फ़ोनपे'), 'फ़ोनपे');
});
