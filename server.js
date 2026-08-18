require('dotenv').config();

const express     = require('express');
const cors        = require('cors');
const path        = require('path');
const connectDB   = require('./config/db');

// Route modules
const authRouter         = require('./routes/auth');
const patientsRouter     = require('./routes/patients');
const doctorsRouter      = require('./routes/doctors');
const appointmentsRouter = require('./routes/appointments');
const adminAccountsRouter = require('./routes/adminAccounts');

const app = express();

// ── MIDDLEWARE ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ── ROUTES ────────────────────────────────────────────────────────────────────
app.use('/api/auth',           authRouter);
app.use('/api/patients',       patientsRouter);
app.use('/api/doctors',        doctorsRouter);
app.use('/api/appointments',   appointmentsRouter);
app.use('/api/admin-accounts', adminAccountsRouter);
app.use(express.static(path.join(__dirname, '..', 'frontend', 'build')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'frontend', 'build', 'index.html')));
// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// ── GLOBAL ERROR HANDLER ──────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err);
  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message).join(', ');
    return res.status(400).json({ error: messages });
  }
  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(400).json({ error: `${field} already exists.` });
  }
  res.status(500).json({ error: 'Internal server error.' });
});

// ── START ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

connectDB().then(() => {
  app.listen(PORT, () =>
    console.log(`🚀 MediCore API running on http://localhost:${PORT}`)
  );
});
