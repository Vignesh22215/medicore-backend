const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    username:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:    { type: String, required: true },           // SHA-256 hex
    role:        { type: String, enum: ['admin', 'doctor', 'patient'], required: true },
    displayName: { type: String, required: true },
    linkedId:    { type: String, default: null },            // patientId or doctorId
  },
  { timestamps: true }
);

// Static helper – hash a plaintext password
userSchema.statics.hashPassword = function (plain) {
  return crypto.createHash('sha256').update(plain).digest('hex');
};

// Instance helper – check a plaintext password
userSchema.methods.checkPassword = function (plain) {
  return this.password === crypto.createHash('sha256').update(plain).digest('hex');
};

module.exports = mongoose.model('User', userSchema);
