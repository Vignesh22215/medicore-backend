const router      = require('express').Router();
const Patient     = require('../models/Patient');
const User        = require('../models/User');
const requireAuth = require('../middleware/auth');

// GET /api/patients
router.get('/', requireAuth, async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'patient') {
      query = { id: req.user.linkedId };
    } else if (req.user.role === 'doctor') {
      query = { doctor: req.user.displayName };
    }
    const patients = await Patient.find(query).sort({ id: 1 }).lean();
    res.json(patients);
  } catch (err) { next(err); }
});

// POST /api/patients
router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { name, age, gender, blood, condition, doctor, status, username, password } = req.body;

    if (!name)                            return res.status(400).json({ error: 'Patient name is required.' });
    if (isNaN(age) || age < 0 || age > 130) return res.status(400).json({ error: 'Valid age (0–130) is required.' });
    if (!username)                        return res.status(400).json({ error: 'Username and password are required for new patients.' });
    if (!password)                        return res.status(400).json({ error: 'Password is required.' });

    const exists = await User.findOne({ username: username.toLowerCase() });
    if (exists) return res.status(400).json({ error: `Username "${username}" is already taken.` });

    const patient = await Patient.create({ name, age: parseInt(age), gender, blood, condition, doctor, status });

    await User.create({
      username: username.toLowerCase().replace(/\s+/g, ''),
      password: User.hashPassword(password),
      role: 'patient',
      displayName: name,
      linkedId: patient.id,
    });

    res.status(201).json(patient);
  } catch (err) { next(err); }
});

// PUT /api/patients/:id
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { name, age, gender, blood, condition, doctor, status, username, password } = req.body;

    if (!name)                            return res.status(400).json({ error: 'Patient name is required.' });
    if (isNaN(age) || age < 0 || age > 130) return res.status(400).json({ error: 'Valid age required.' });
    if (username && !password)            return res.status(400).json({ error: 'Password required when updating credentials.' });

    // Check username conflict
    if (username) {
      const uname = username.toLowerCase().replace(/\s+/g, '');
      const conflict = await User.findOne({ username: uname, linkedId: { $ne: req.params.id } });
      if (conflict) return res.status(400).json({ error: `Username "${username}" is already taken.` });
    }

    const patient = await Patient.findOneAndUpdate(
      { id: req.params.id },
      { name, age: parseInt(age), gender, blood, condition, doctor, status },
      { new: true }
    );
    if (!patient) return res.status(404).json({ error: 'Patient not found.' });

    // Update or create login credentials
    if (username && password) {
      const uname = username.toLowerCase().replace(/\s+/g, '');
      await User.findOneAndUpdate(
        { linkedId: req.params.id, role: 'patient' },
        { username: uname, password: User.hashPassword(password), displayName: name },
        { upsert: true, new: true }
      );
    } else {
      // Just update displayName in case name changed
      await User.updateOne({ linkedId: req.params.id, role: 'patient' }, { displayName: name });
    }

    res.json(patient);
  } catch (err) { next(err); }
});

// DELETE /api/patients/:id
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    await Patient.deleteOne({ id: req.params.id });
    await User.deleteMany({ linkedId: req.params.id, role: 'patient' });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
