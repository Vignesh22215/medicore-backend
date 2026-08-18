const mongoose = require('mongoose');

// Auto-increment counter for readable IDs (P001, P002 …)
const counterSchema = new mongoose.Schema({
  _id:  String,
  seq:  { type: Number, default: 0 },
});
const Counter = mongoose.model('Counter', counterSchema);

async function nextId(prefix) {
  const counter = await Counter.findByIdAndUpdate(
    prefix,
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return prefix + String(counter.seq).padStart(3, '0');
}

const patientSchema = new mongoose.Schema(
  {
    id:        { type: String, unique: true },        // "P001"
    name:      { type: String, required: true },
    age:       { type: Number, required: true, min: 0, max: 130 },
    gender:    { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    blood:     { type: String, default: 'A+' },
    condition: { type: String, default: '' },
    doctor:    { type: String, default: '' },
    status:    {
      type: String,
      enum: ['Active', 'Admitted', 'Discharged', 'Critical'],
      default: 'Active',
    },
  },
  { timestamps: true }
);

// Generate readable ID before saving
patientSchema.pre('validate', async function (next) {
  if (!this.id) {
    this.id = await nextId('P');
  }
  next();
});

module.exports = mongoose.model('Patient', patientSchema);
