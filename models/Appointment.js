const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
});
const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);

async function nextId(prefix) {
  const counter = await Counter.findByIdAndUpdate(
    prefix,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return prefix + String(counter.seq).padStart(3, '0');
}

const appointmentSchema = new mongoose.Schema(
  {
    id:      { type: String, unique: true },   // "A001"
    patient: { type: String, required: true },
    doctor:  { type: String, required: true },
    date:    { type: String, required: true },  // "YYYY-MM-DD"
    time:    { type: String, required: true },  // "HH:MM"
    type:    {
      type: String,
      enum: ['Consultation', 'Follow-up', 'Emergency', 'Checkup', 'Procedure'],
      default: 'Consultation',
    },
    status:  {
      type: String,
      enum: ['Scheduled', 'Confirmed', 'Completed', 'Cancelled'],
      default: 'Scheduled',
    },
  },
  { timestamps: true }
);

appointmentSchema.pre('validate', async function (next) {
  if (!this.id) {
    this.id = await nextId('A');
  }
  next();
});

module.exports = mongoose.model('Appointment', appointmentSchema);
