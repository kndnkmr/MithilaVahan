// Full database export: every collection -> one gzipped file of EJSON lines
// ({"c":"<collection>","d":<document>}). EJSON keeps ObjectIds and Dates exact.
//   MONGODB_URI=... node scripts/backup.js [outFile]
// The output contains personal data and password hashes. Never commit or share it
// unencrypted (the GitHub workflow encrypts it before upload).
const fs = require('fs');
const zlib = require('zlib');
const mongoose = require('mongoose');
const { EJSON } = require('bson');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');
  const out = process.argv[2] || `backup-${new Date().toISOString().slice(0, 10)}.ndjson.gz`;
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 20000 });
  const db = mongoose.connection.db;
  const gz = zlib.createGzip();
  const file = fs.createWriteStream(out);
  gz.pipe(file);
  const finished = new Promise((res, rej) => { file.on('finish', res); file.on('error', rej); gz.on('error', rej); });

  const counts = {};
  const cols = (await db.listCollections({}, { nameOnly: true }).toArray())
    .map((c) => c.name).filter((n) => !n.startsWith('system.'));
  for (const name of cols) {
    counts[name] = 0;
    for await (const doc of db.collection(name).find({})) {
      if (!gz.write(JSON.stringify({ c: name, d: EJSON.serialize(doc) }) + '\n')) {
        await new Promise((r) => gz.once('drain', r));
      }
      counts[name] += 1;
    }
  }
  gz.end();
  await finished;
  await mongoose.disconnect();

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`Backup written to ${out}`);
  console.log(counts);
  // A backup with no users means something is wrong (wrong DB, empty DB): fail loudly.
  if (!counts.users) throw new Error('Backup has no users collection data. Refusing to treat this as a good backup.');
  console.log(`Total documents: ${total}`);
}
main().catch((e) => { console.error('Backup failed:', e.message); process.exit(1); });
