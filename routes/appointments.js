const router      = require('express').Router();
const Appointment = require('../models/Appointment');
const Patient     = require('../models/Patient');
const requireAuth = require('../middleware/auth');

// GET /api/appointments
router.get('/', requireAuth, async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ id: req.user.linkedId }).lean();
      if (!patient) return res.json([]);
      query = { patient: patient.name };
    } else if (req.user.role === 'doctor') {
      query = { doctor: req.user.displayName };
    }
    const appointments = await Appointment.find(query).sort({ date: 1, time: 1 }).lean();
    res.json(appointments);
  } catch (err) { next(err); }
});

// POST /api/appointments
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { patient, doctor, date, time, type, status } = req.body;
    if (!patient || !doctor || !date || !time)
      return res.status(400).json({ error: 'Patient, doctor, date, and time are required.' });

    const appt = await Appointment.create({ patient, doctor, date, time, type, status });
    res.status(201).json(appt);
  } catch (err) { next(err); }
});

// PUT /api/appointments/:id
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const appt = await Appointment.findOne({ id: req.params.id });
    if (!appt) return res.status(404).json({ error: 'Appointment not found.' });

    // Patients may only cancel their own scheduled appointments
    if (req.user.role === 'patient') {
      const patient = await Patient.findOne({ id: req.user.linkedId }).lean();
      if (!patient || appt.patient !== patient.name)
        return res.status(403).json({ error: 'Forbidden' });
      if (req.body.status !== 'Cancelled')
        return res.status(403).json({ error: 'Patients can only cancel appointments.' });
      appt.status = 'Cancelled';
      await appt.save();
      return res.json(appt);
    }

    const { patient, doctor, date, time, type, status } = req.body;
    Object.assign(appt, { patient, doctor, date, time, type, status });
    await appt.save();
    res.json(appt);
  } catch (err) { next(err); }
});

// DELETE /api/appointments/:id
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'patient') return res.status(403).json({ error: 'Forbidden' });
    await Appointment.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
