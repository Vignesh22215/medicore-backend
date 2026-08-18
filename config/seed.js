/**
 * Seed script — run once to populate the database with default data.
 *
 *   cd backend
 *   node config/seed.js
 *
 * Safe to re-run: uses upsert so it won't duplicate records.
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose    = require('mongoose');
const connectDB   = require('./db');
const User        = require('../models/User');
const Patient     = require('../models/Patient');
const Doctor      = require('../models/Doctor');
const Appointment = require('../models/Appointment');

const PATIENTS = [
  { id: 'P001', name: 'Sarah Johnson',  age: 34, gender: 'Female', blood: 'A+',  condition: 'Hypertension',       doctor: 'Dr. Ravi Kumar',    status: 'Active'     },
  { id: 'P002', name: 'Michael Chen',   age: 58, gender: 'Male',   blood: 'B+',  condition: 'Diabetes Type 2',    doctor: 'Dr. Priya Mehta',   status: 'Admitted'   },
  { id: 'P003', name: 'Aisha Patel',    age: 27, gender: 'Female', blood: 'O+',  condition: 'Asthma',             doctor: 'Dr. John Williams', status: 'Active'     },
  { id: 'P004', name: 'Robert Davis',   age: 71, gender: 'Male',   blood: 'AB-', condition: 'Cardiac Arrhythmia', doctor: 'Dr. Ravi Kumar',    status: 'Critical'   },
  { id: 'P005', name: 'Meera Sharma',   age: 45, gender: 'Female', blood: 'A-',  condition: 'Thyroid Disorder',   doctor: 'Dr. Priya Mehta',   status: 'Discharged' },
];

const DOCTORS = [
  { id: 'D001', name: 'Dr. Ravi Kumar',    specialization: 'Cardiology',    dept: 'Cardiology Dept.',   phone: '+91 98765 43210', email: 'ravi@medicore.in',      availability: 'Available' },
  { id: 'D002', name: 'Dr. Priya Mehta',   specialization: 'Endocrinology', dept: 'Internal Medicine',  phone: '+91 98765 12345', email: 'priya@medicore.in',     availability: 'Busy'      },
  { id: 'D003', name: 'Dr. John Williams', specialization: 'Pulmonology',   dept: 'Respiratory Dept.',  phone: '+91 99887 76543', email: 'jwilliams@medicore.in', availability: 'Available' },
  { id: 'D004', name: 'Dr. Ananya Singh',  specialization: 'Neurology',     dept: 'Neuroscience Dept.', phone: '+91 97654 32109', email: 'ananya@medicore.in',    availability: 'On Leave'  },
];

const APPOINTMENTS = [
  { id: 'A001', patient: 'Sarah Johnson',  doctor: 'Dr. Ravi Kumar',    date: '2026-05-31', time: '09:00', type: 'Consultation', status: 'Confirmed'  },
  { id: 'A002', patient: 'Michael Chen',   doctor: 'Dr. Priya Mehta',   date: '2026-05-31', time: '10:30', type: 'Follow-up',    status: 'Scheduled'  },
  { id: 'A003', patient: 'Robert Davis',   doctor: 'Dr. Ravi Kumar',    date: '2026-05-31', time: '11:00', type: 'Emergency',    status: 'Confirmed'  },
  { id: 'A004', patient: 'Aisha Patel',    doctor: 'Dr. John Williams', date: '2026-06-02', time: '14:00', type: 'Checkup',      status: 'Scheduled'  },
  { id: 'A005', patient: 'Meera Sharma',   doctor: 'Dr. Priya Mehta',   date: '2026-06-04', time: '15:30', type: 'Consultation', status: 'Completed'  },
];

const USERS = [
  { username: 'admin',   password: 'admin123', role: 'admin',   displayName: 'Admin',             linkedId: null   },
  { username: 'ravi',    password: 'doc123',   role: 'doctor',  displayName: 'Dr. Ravi Kumar',    linkedId: 'D001' },
  { username: 'priya',   password: 'doc123',   role: 'doctor',  displayName: 'Dr. Priya Mehta',   linkedId: 'D002' },
  { username: 'john',    password: 'doc123',   role: 'doctor',  displayName: 'Dr. John Williams', linkedId: 'D003' },
  { username: 'ananya',  password: 'doc123',   role: 'doctor',  displayName: 'Dr. Ananya Singh',  linkedId: 'D004' },
  { username: 'sarah',   password: 'pat123',   role: 'patient', displayName: 'Sarah Johnson',     linkedId: 'P001' },
  { username: 'michael', password: 'pat123',   role: 'patient', displayName: 'Michael Chen',      linkedId: 'P002' },
  { username: 'aisha',   password: 'pat123',   role: 'patient', displayName: 'Aisha Patel',       linkedId: 'P003' },
  { username: 'robert',  password: 'pat123',   role: 'patient', displayName: 'Robert Davis',      linkedId: 'P004' },
  { username: 'meera',   password: 'pat123',   role: 'patient', displayName: 'Meera Sharma',      linkedId: 'P005' },
];

async function seed() {
  await connectDB();
  console.log('\n🌱 Seeding database…\n');

  // Seed patients
  for (const p of PATIENTS) {
    await Patient.findOneAndUpdate({ id: p.id }, p, { upsert: true, new: true });
    process.stdout.write(`  ✔ Patient  ${p.id}  ${p.name}\n`);
  }

  // Seed doctors
  for (const d of DOCTORS) {
    await Doctor.findOneAndUpdate({ id: d.id }, d, { upsert: true, new: true });
    process.stdout.write(`  ✔ Doctor   ${d.id}  ${d.name}\n`);
  }

  // Seed appointments
  for (const a of APPOINTMENTS) {
    await Appointment.findOneAndUpdate({ id: a.id }, a, { upsert: true, new: true });
    process.stdout.write(`  ✔ Appt     ${a.id}  ${a.patient}\n`);
  }

  // Seed users (hash passwords)
  for (const u of USERS) {
    const hashed = User.hashPassword(u.password);
    await User.findOneAndUpdate(
      { username: u.username },
      { ...u, password: hashed },
      { upsert: true, new: true }
    );
    process.stdout.write(`  ✔ User     @${u.username}  (${u.role})\n`);
  }

  // Set counters so new IDs don't collide with seeded data
  const Counter = mongoose.model('Counter');
  await Counter.findByIdAndUpdate('P', { seq: PATIENTS.length }, { upsert: true });
  await Counter.findByIdAndUpdate('D', { seq: DOCTORS.length },  { upsert: true });
  await Counter.findByIdAndUpdate('A', { seq: APPOINTMENTS.length }, { upsert: true });

  console.log('\n✅ Seed complete!\n');
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
