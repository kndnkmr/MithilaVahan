// A count of one kind of anonymous event on one day (no people, no per-visit rows).
// Feeds the admin "Funnel" view. See utils/funnel.js for the allowed event names.
const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  day: { type: String, required: true }, // YYYY-MM-DD, India time
  name: { type: String, required: true },
  count: { type: Number, default: 0 },
});
schema.index({ day: 1, name: 1 }, { unique: true });
module.exports = mongoose.model('DailyCount', schema);
