// Auth HTTP handlers. Session cookie is the proof of login.
const authService = require('../services/auth.service');

async function register(req, res, next) {
  try {
    const user = await authService.register(req.body || {});
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user.id;
      req.session.role = user.role;
      res.status(201).json({ ok: true, user });
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const user = await authService.login(req.body || {});
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.userId = user.id;
      req.session.role = user.role;
      res.json({ ok: true, user });
    });
  } catch (error) {
    next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getSessionUser(req.session.userId);
    res.json({ ok: true, user });
  } catch (error) {
    next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('banana.sid');
    res.json({ ok: true });
  });
}

async function profile(req, res, next) {
  try {
    const profileData = await authService.getProfile(req.session.userId);
    res.json({ ok: true, profile: profileData });
  } catch (error) {
    next(error);
  }
}

async function adminUsers(req, res, next) {
  try {
    const users = await authService.listUsersForAdmin();
    res.json({ ok: true, users });
  } catch (error) {
    next(error);
  }
}

async function adminStats(req, res, next) {
  try {
    const stats = await authService.adminStats();
    res.json({ ok: true, stats });
  } catch (error) {
    next(error);
  }
}

async function adminSetStatus(req, res, next) {
  try {
    const user = await authService.setPlayerSuspended(
      Number(req.params.id),
      Boolean(req.body?.suspended)
    );
    res.json({ ok: true, user });
  } catch (error) {
    next(error);
  }
}

async function adminDeleteUser(req, res, next) {
  try {
    await authService.deletePlayer(Number(req.params.id));
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  me,
  logout,
  profile,
  adminUsers,
  adminStats,
  adminSetStatus,
  adminDeleteUser,
};
