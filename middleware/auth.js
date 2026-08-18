const Session = require('../models/Session');
const User    = require('../models/User');

async function requireAuth(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '').trim();
    if (!token) return res.status(401).json({ error: 'Unauthorized' });

    const session = await Session.findOne({ token });
    if (!session) return res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });

    const user = await User.findOne({ username: session.username });
    if (!user) return res.status(401).json({ error: 'User not found.' });

    req.username = user.username;
    req.user = {
      username:    user.username,
      role:        user.role,
      displayName: user.displayName,
      linkedId:    user.linkedId,
    };
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = requireAuth;
