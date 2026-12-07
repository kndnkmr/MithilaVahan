// A backup really restores: snapshot a real (in-memory) database, encrypt it like the nightly job,
// then run the restore tool into a fresh database and compare. Also: it refuses to overwrite data.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const b = require('../utils/backup');

const run = promisify(execFile);
const KEY_HEX = 'a'.repeat(64);
const TOOL = path.join(__dirname, '../scripts/restore-backup.js');
let mongo; let dir;

test.before(async () => {
  mongo = await MongoMemoryServer.create();
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-restore-'));
});
test.after(async () => {
  await mongo.stop();
  fs.rmSync(dir, { recursive: true, force: true });
});

test('backup and restore round trip keeps every document, id and date', async () => {
  const src = await mongoose.createConnection(mongo.getUri(), { dbName: 'mithilavahan' }).asPromise();
  const userId = new mongoose.Types.ObjectId();
  const when = new Date('2026-06-01T10:30:00.123Z');
  await src.db.collection('users').insertMany([
    { _id: userId, name: 'Ravi', phone: '+919800000000', createdAt: when },
    { name: 'Sita', phone: '+919811111111', createdAt: when },
  ]);
  await src.db.collection('trips').insertOne({ rider: userId, status: 'completed', finalFare: 1900, createdAt: when });

  const snap = await b.buildSnapshot(src.db);
  const file = path.join(dir, 'backup.mvbak');
  fs.writeFileSync(file, b.pack(snap, b.keyFrom(KEY_HEX)));
  await src.close();

  const env = { ...process.env, BACKUP_KEY: KEY_HEX };
  const out = await run(process.execPath, [TOOL, file, '--to', mongo.getUri(), '--db', 'restored'], { env });
  assert.match(out.stdout, /restored users: 2/);
  assert.match(out.stdout, /restored trips: 1/);

  const dst = await mongoose.createConnection(mongo.getUri(), { dbName: 'restored' }).asPromise();
  const ravi = await dst.db.collection('users').findOne({ _id: userId });
  assert.equal(ravi.name, 'Ravi');
  assert.ok(ravi.createdAt instanceof Date);
  assert.equal(ravi.createdAt.toISOString(), when.toISOString());
  const trip = await dst.db.collection('trips').findOne({});
  assert.equal(String(trip.rider), String(userId));
  assert.equal(trip.finalFare, 1900);
  await dst.close();

  // Running it again into the same database is refused, so a slip cannot wipe data.
  await assert.rejects(run(process.execPath, [TOOL, file, '--to', mongo.getUri(), '--db', 'restored'], { env }), /already has data/);
});
