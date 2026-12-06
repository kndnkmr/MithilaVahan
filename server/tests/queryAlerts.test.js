const test = require('node:test');
const assert = require('node:assert');
const { enquiryEmail, complaintEmail, contactButtons } = require('../utils/queryAlerts');

test('enquiry email names the type and person, and has call and WhatsApp links', () => {
  const m = enquiryEmail({ type: 'wedding', name: 'Sunita Devi', phone: '+91 98765 43210', city: 'Darbhanga', details: '2 cars on 12 Feb' });
  assert.match(m.subject, /new wedding enquiry from Sunita Devi/);
  assert.ok(m.html.includes('tel:+919876543210'));
  assert.ok(m.html.includes('https://wa.me/919876543210'));
  assert.match(m.push.title, /wedding enquiry/);
});
test('visitor-supplied text is escaped in the email', () => {
  const m = enquiryEmail({ type: 'other', name: '<img src=x onerror=1>', phone: '9876543210', details: '<script>alert(1)</script>' });
  assert.ok(!m.html.includes('<script>alert(1)</script>'));
  assert.ok(!m.html.includes('<img src=x'));
});
test('no call buttons for a phone number that is not 10 digits', () => {
  assert.strictEqual(contactButtons('A', '123', 'x'), '');
});
test('complaint email shows who sent it and the message', () => {
  const m = complaintEmail({ subject: 'Driver did not arrive', message: 'Waited 40 min' }, { name: 'Ravi', role: 'rider', phone: '+919811111111' });
  assert.match(m.subject, /new complaint, Driver did not arrive/);
  assert.ok(m.html.includes('Ravi (rider)') && m.html.includes('Waited 40 min'));
});
test('a very long enquiry is shortened for the phone notification', () => {
  const m = enquiryEmail({ type: 'tour', name: 'A', phone: '9876543210', details: 'x'.repeat(500) });
  assert.ok(m.push.body.length <= 140);
});
