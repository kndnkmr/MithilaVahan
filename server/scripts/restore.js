// Restore a backup made by backup.js into the database in MONGODB_URI.
//   MONGODB_URI=... node scripts/restore.js backup-2025-01-01.ndjson.gz
// Safety: skips any collection that already has documents (so it cannot overwrite
// live data). Restore into an empty database, or pass --replace to clear the
// collections found in the backup first.
const fs = require('fs');
const zlib = require('zlib');
const readline = require('readline');
const mongoose = require('mongoose');
const { EJSON } = require('bson');

async function main() {
  const file = process.argv[2];
  const replace = process.argv.includes('--replace');
  if (!file || !process.env.MONGODB_URI) throw new Error('Usage: MONGODB_URI=... node scripts/restore.js <file.ndjson.gz> [--replace]');
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 20000 });
  const db = mongoose.connection.db;
  const rl = readline.createInterface({ input: fs.createReadStream(file).pipe(zlib.createGunzip()), crlfDelay: Infinity });

  const batches = {}; const skipped = new Set(); const inserted = {}; const checked = new Set();
  const flush = async (name) => {
    if (!batches[name]?.length) return;
    await db.collection(name).insertMany(batches[name], { ordered: false });
    inserted[name] = (inserted[name] || 0) + batches[name].length;
    batches[name] = [];
  };
  for await (const line of rl) {
    if (!line.trim()) continue;
    const { c, d } = JSON.parse(line);
    if (!checked.has(c)) {
      checked.add(c);
      if (replace) await db.collection(c).deleteMany({});
      else if (await db.collection(c).estimatedDocumentCount() > 0) { skipped.add(c); console.log(`Skipping "${c}": already has data (use --replace to overwrite)`); }
    }
    if (skipped.has(c)) continue;
    (batches[c] = batches[c] || []).push(EJSON.deserialize(d));
    if (batches[c].length >= 500) await flush(c);
  }
  for (const c of Object.keys(batches)) await flush(c);
  console.log('Restored:', inserted);
  await mongoose.disconnect();
}
main().catch((e) => { console.error('Restore failed:', e.message); process.exit(1); });
