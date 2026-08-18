const router      = require('express').Router();
const Doctor      = require('../models/Doctor');
const Patient     = require('../models/Patient');
const User        = require('../models/User');
const requireAuth = require('../middleware/auth');

// GET /api/doctors  (all roles can read)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const doctors = await Doctor.find().sort({ id: 1 }).lean();
    res.json(doctors);
  } catch (err) { next(err); }
});

// POST /api/doctors
router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { name, specialization, dept, phone, email, availability, username, password } = req.body;

    if (!name)    return res.status(400).json({ error: 'Doctor name is required.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
                  return res.status(400).json({ error: 'Invalid email address.' });
    if (!username) return res.status(400).json({ error: 'Username and password required for new doctors.' });
    if (!password) return res.status(400).json({ error: 'Password is required.' });

    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(400).json({ error: `Username "${username}" is already taken.` });

    const doctor = await Doctor.create({ name, specialization, dept, phone, email, availability });

    await User.create({
      username: username.toLowerCase().replace(/\s+/g, ''),
      password: User.hashPassword(password),
      role: 'doctor',
      displayName: name,
      linkedId: doctor.id,
    });

    res.status(201).json(doctor);
  } catch (err) { next(err); }
});

// PUT /api/doctors/:id
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { name, specialization, dept, phone, email, availability, username, password } = req.body;

    if (!name) return res.status(400).json({ error: 'Doctor name is required.' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: 'Invalid email address.' });
    if (username && !password)
      return res.status(400).json({ error: 'Password required when updating credentials.' });

    if (username) {
      const uname = username.toLowerCase().replace(/\s+/g, '');
      const conflict = await User.findOne({ username: uname, linkedId: { $ne: req.params.id } });
      if (conflict) return res.status(400).json({ error: `Username "${username}" is already taken.` });
    }

    const doctor = await Doctor.findOneAndUpdate(
      { id: req.params.id },
      { name, specialization, dept, phone, email, availability },
      { new: true }
    );
    if (!doctor) return res.status(404).json({ error: 'Doctor not found.' });

    if (username && password) {
      const uname = username.toLowerCase().replace(/\s+/g, '');
      await User.findOneAndUpdate(
        { linkedId: req.params.id, role: 'doctor' },
        { username: uname, password: User.hashPassword(password), displayName: name },
        { upsert: true, new: true }
      );
    } else {
      await User.updateOne({ linkedId: req.params.id, role: 'doctor' }, { displayName: name });
    }

    res.json(doctor);
  } catch (err) { next(err); }
});

// DELETE /api/doctors/:id
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    await Doctor.deleteOne({ id: req.params.id });
    await User.deleteMany({ linkedId: req.params.id, role: 'doctor' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
