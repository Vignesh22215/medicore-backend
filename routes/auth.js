const router  = require('express').Router();
const crypto  = require('crypto');
const User    = require('../models/User');
const Session = require('../models/Session');
const requireAuth = require('../middleware/auth');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const uname = username?.trim().toLowerCase();
    if (!uname || !password) return res.status(400).json({ error: 'Username and password are required.' });

    const user = await User.findOne({ username: uname });
    if (!user || !user.checkPassword(password)) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    await Session.create({
      token,
      username: uname,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });

    res.json({
      token,
      user: {
        username:    user.username,
        role:        user.role,
        displayName: user.displayName,
        linkedId:    user.linkedId,
      },
    });
  } catch (err) { next(err); }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '').trim();
    await Session.deleteOne({ token });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// PUT /api/auth/change-password
router.put('/change-password', requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Both passwords are required.' });
    if (newPassword.length < 4) return res.status(400).json({ error: 'New password must be at least 4 characters.' });

    const user = await User.findOne({ username: req.username });
    if (!user.checkPassword(currentPassword)) return res.status(400).json({ error: 'Current password is incorrect.' });

    user.password = User.hashPassword(newPassword);
    await user.save();
    res.json({ ok: true });
  } catch (err) { next(err); }
});

module.exports = router;
