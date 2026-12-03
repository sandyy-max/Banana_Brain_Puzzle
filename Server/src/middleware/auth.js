const userModel = require('../models/user.model');

/** 401 unless logged in. Suspended accounts cannot use the API. */
async function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ ok: false, error: 'Login required.' });
  }
  try {
    const user = await userModel.findById(req.session.userId);
    if (!user) {
      return res.status(401).json({ ok: false, error: 'Login required.' });
    }
    if (user.suspended) {
      return res.status(403).json({ ok: false, error: 'This account is suspended.' });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/** 403 unless this account is admin. Authorisation (role check). */
async function requireAdmin(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ ok: false, error: 'Login required.' });
  }
  try {
    const user = req.user || (await userModel.findById(req.session.userId));
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Admin only.' });
    }
    req.session.role = 'admin';
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requireAuth, requireAdmin };
