const mongoose = require('mongoose');
const crypto = require('crypto');

const userSchema = new mongoose.Schema(
  {
    username:    { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:    { type: String, required: true },          
    role:        { type: String, enum: ['admin', 'doctor', 'patient'], required: true },
    displayName: { type: String, required: true },
    linkedId:    { type: String, default: null },           
  },
  { timestamps: true }
);


userSchema.statics.hashPassword = function (plain) {
  return crypto.createHash('sha256').update(plain).digest('hex');
};


userSchema.methods.checkPassword = function (plain) {
  return this.password === crypto.createHash('sha256').update(plain).digest('hex');
};

module.exports = mongoose.model('User', userSchema);
