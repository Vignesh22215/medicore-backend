const router      = require('express').Router();
const User        = require('../models/User');
const requireAuth = require('../middleware/auth');

// GET /api/admin-accounts
router.get('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    const admins = await User.find({ role: 'admin' }, 'username displayName').lean();
    res.json(admins);
  } catch (err) { next(err); }
});

// POST /api/admin-accounts
router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { displayName, username, password } = req.body;
    if (!displayName) return res.status(400).json({ error: 'Display name is required.' });
    if (!username)    return res.status(400).json({ error: 'Username is required.' });
    if (!password || password.length < 4)
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });

    const uname = username.toLowerCase().replace(/\s+/g, '');
    const exists = await User.findOne({ username: uname });
    if (exists) return res.status(400).json({ error: 'Username already exists.' });

    const user = await User.create({
      username: uname,
      password: User.hashPassword(password),
      role: 'admin',
      displayName,
      linkedId: null,
    });

    res.status(201).json({ username: user.username, displayName: user.displayName });
  } catch (err) { next(err); }
});

// PUT /api/admin-accounts/:username/password
router.put('/:username/password', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 4)
      return res.status(400).json({ error: 'Password must be at least 4 characters.' });

    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.password = User.hashPassword(newPassword);
    await user.save();
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// DELETE /api/admin-accounts/:username
router.delete('/:username', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) return res.status(400).json({ error: 'Cannot delete the last admin account.' });
    if (req.params.username === req.username)
      return res.status(400).json({ error: 'Cannot delete your own account.' });

    await User.deleteOne({ username: req.params.username });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
