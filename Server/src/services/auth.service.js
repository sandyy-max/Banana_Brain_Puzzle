// Register / login. Password hash never leaves this layer.
const bcrypt = require('bcryptjs');
const userModel = require('../models/user.model');
const rewardModel = require('../models/reward.model');
const { isValidUsername, isValidEmail, isValidPassword } = require('../utils/validators');

const SALT_ROUNDS = 10;

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function register({ username, email, password }) {
  if (!isValidUsername(username)) {
    throw httpError(400, 'Username must be 3–20 characters (letters, numbers, _).');
  }
  if (!isValidEmail(email)) throw httpError(400, 'Enter a valid email address.');
  if (!isValidPassword(password)) throw httpError(400, 'Password must be at least 6 characters.');

  if (await userModel.findByUsername(username)) throw httpError(409, 'That username is already taken.');
  if (await userModel.findByEmail(email)) throw httpError(409, 'That email is already registered.');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userModel.createUser({
    username: username.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    role: 'player',
  });
  return publicUser(user);
}

async function login({ username, password }) {
  if (!username || !password) throw httpError(400, 'Username and password are required.');
  const user = await userModel.findByUsername(username);
  if (!user) throw httpError(401, 'Invalid username or password.');
  const match = await bcrypt.compare(password, user.passwordHash);
  if (!match) throw httpError(401, 'Invalid username or password.');
  if (user.suspended) throw httpError(403, 'This account is suspended.');
  await userModel.touchLogin(user.id);
  return publicUser(user);
}

async function getSessionUser(userId) {
  if (!userId) return null;
  const user = await userModel.findById(userId);
  return user ? publicUser(user) : null;
}

async function getProfile(userId) {
  const user = await userModel.findById(userId);
  if (!user) throw httpError(404, 'User not found.');
  const stats = await userModel.getProfileStats(userId);
  const winRate =
    stats.totalRounds > 0 ? Math.round((stats.totalCorrect / stats.totalRounds) * 100) : 0;
  const daily = rewardModel.getDailyChallenge();
  const claimed = await rewardModel.hasClaimedToday(userId);
  return {
    ...publicUser(user),
    stats: { ...stats, winRate },
    daily: { ...daily, claimed },
  };
}

function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    coins: user.coins || 0,
    role: user.role === 'admin' ? 'admin' : 'player',
    createdAt: user.createdAt,
  };
}

async function ensureAdminUser(password) {
  const existing = await userModel.findByUsername('admin');
  if (existing) {
    if (existing.role !== 'admin') {
      await userModel.setRole(existing.id, 'admin');
    }
    return;
  }
  const passwordHash = await bcrypt.hash(password || 'admin123', SALT_ROUNDS);
  await userModel.createUser({
    username: 'admin',
    email: 'admin@bananabrain.local',
    passwordHash,
    role: 'admin',
  });
}

async function listUsersForAdmin() {
  return userModel.listUsers();
}

async function adminStats() {
  return userModel.getAdminStats();
}

async function setPlayerSuspended(id, suspended) {
  const user = await userModel.findById(id);
  if (!user) throw httpError(404, 'User not found.');
  if (user.role === 'admin') throw httpError(400, 'Cannot change an admin account.');
  const updated = await userModel.setSuspended(id, suspended);
  if (!updated) throw httpError(400, 'Could not update that player.');
  return updated;
}

async function deletePlayer(id) {
  const user = await userModel.findById(id);
  if (!user) throw httpError(404, 'User not found.');
  if (user.role === 'admin') throw httpError(400, 'Cannot delete an admin account.');
  const ok = await userModel.deletePlayer(id);
  if (!ok) throw httpError(400, 'Could not delete that player.');
}

module.exports = {
  register,
  login,
  getSessionUser,
  getProfile,
  ensureAdminUser,
  listUsersForAdmin,
  adminStats,
  setPlayerSuspended,
  deletePlayer,
};
