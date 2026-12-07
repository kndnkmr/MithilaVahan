const test = require('node:test');
const assert = require('node:assert/strict');
const { decideCancel, NO_SHOW, NO_SHOW_WAIT_MS } = require('../utils/cancelRules');

const now = Date.parse('2026-06-10T10:00:00Z');
const trip = (over = {}) => ({ status: 'accepted', scheduledAt: new Date(now - 60 * 60000), acceptedAt: new Date(now - 70 * 60000), ...over });

test('a request nobody accepted: the rider cancels freely, a driver cannot', () => {
  assert.deepEqual(decideCancel({ trip: trip({ status: 'requested' }), actor: 'rider', now }), { action: 'cancel' });
  assert.equal(decideCancel({ trip: trip({ status: 'requested' }), actor: 'driver', reason: 'busy now', now }).action, 'refuse');
});

test('after a driver accepts, a reason is required', () => {
  assert.equal(decideCancel({ trip: trip(), actor: 'rider', reason: '', now }).action, 'refuse');
  assert.equal(decideCancel({ trip: trip(), actor: 'rider', reason: ' a ', now }).action, 'refuse');
  assert.deepEqual(decideCancel({ trip: trip(), actor: 'rider', reason: 'Plan changed', now }), { action: 'cancel', late: true });
});

test('a driver dropping out puts the request back for other drivers', () => {
  assert.deepEqual(decideCancel({ trip: trip(), actor: 'driver', reason: 'Vehicle broke down', now }), { action: 'reopen', late: true });
});

test('no-show only after waiting 15 minutes past the pickup time', () => {
  const soon = trip({ scheduledAt: new Date(now - 5 * 60000), acceptedAt: new Date(now - 30 * 60000) });
  const r = decideCancel({ trip: soon, actor: 'driver', reason: NO_SHOW, now });
  assert.equal(r.action, 'refuse'); assert.match(r.message, /in 10 min/);
  assert.deepEqual(decideCancel({ trip: trip(), actor: 'driver', reason: NO_SHOW, now }), { action: 'cancel', noShow: true });
  // accepted late (after the pickup time): the wait counts from acceptance
  const lateAccept = trip({ scheduledAt: new Date(now - 60 * 60000), acceptedAt: new Date(now - 2 * 60000) });
  assert.equal(decideCancel({ trip: lateAccept, actor: 'driver', reason: NO_SHOW, now }).action, 'refuse');
  assert.equal(decideCancel({ trip: lateAccept, actor: 'driver', reason: NO_SHOW, now: now + NO_SHOW_WAIT_MS }).action, 'cancel');
});

test('a started trip can be cancelled with a reason, and the admin is told', () => {
  assert.deepEqual(decideCancel({ trip: trip({ status: 'started' }), actor: 'driver', reason: 'Accident', now }), { action: 'cancel', late: true, alertAdmin: true });
  assert.equal(decideCancel({ trip: trip({ status: 'started' }), actor: 'rider', now }).action, 'refuse');
});

test('admin can always cancel; finished trips cannot be cancelled', () => {
  assert.deepEqual(decideCancel({ trip: trip({ status: 'started' }), actor: 'admin', now }), { action: 'cancel' });
  assert.equal(decideCancel({ trip: trip({ status: 'completed' }), actor: 'admin', now }).action, 'refuse');
});
