const mongoose = require('mongoose');

// Stores active bearer tokens with an expiry date.
// TTL index automatically deletes expired documents.
const sessionSchema = new mongoose.Schema({
  token:     { type: String, required: true, unique: true, index: true },
  username:  { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
});

module.exports = mongoose.model('Session', sessionSchema);
