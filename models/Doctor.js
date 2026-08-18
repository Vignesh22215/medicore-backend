const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
});
// Reuse existing Counter model if already registered
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

async function nextId(prefix) {
  const counter = await Counter.findByIdAndUpdate(
    prefix,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return prefix + String(counter.seq).padStart(3, '0');
}

const doctorSchema = new mongoose.Schema(
  {
    id:             { type: String, unique: true },   // "D001"
    name:           { type: String, required: true },
    specialization: { type: String, default: '' },
    dept:           { type: String, default: '' },
    phone:          { type: String, default: '' },
    email:          { type: String, default: '' },
    availability:   {
      type: String,
      enum: ['Available', 'Busy', 'On Leave'],
      default: 'Available',
    },
  },
  { timestamps: true }
);

doctorSchema.pre('validate', async function (next) {
  if (!this.id) {
    this.id = await nextId('D');
  }
  next();
});

module.exports = mongoose.model('Doctor', doctorSchema);
