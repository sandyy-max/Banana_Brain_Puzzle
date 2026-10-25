'use strict';

const argon2 = require('argon2');
const { getDb } = require('../db/connection');
const { normalizeEmail, validatePassword } = require('../validators/common');

// Argon2id is a solid default for password hashing (slow on purpose).
const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2,
  parallelism: 1,
};

async function hashPassword(password) {
  return argon2.hash(password, ARGON2_OPTIONS);
}

async function verifyPassword(hash, password) {
  try {
    return await argon2.verify(hash, password);
  } catch {
    // Treat broken/unknown hashes as "wrong password" instead of crashing.
    return false;
  }
}

function findUserByEmail(email) {
  return getDb().prepare('SELECT id, email, password_hash, created_at FROM users WHERE email = ?').get(email);
}

function findUserById(id) {
  return getDb().prepare('SELECT id, email, created_at FROM users WHERE id = ?').get(id);
}

async function registerUser(rawEmail, password) {
  const email = normalizeEmail(rawEmail);
  if (!email) {
    const err = new Error('Valid email is required');
    err.status = 400;
    throw err;
  }

  const pw = validatePassword(password);
  if (!pw.ok) {
    const err = new Error(pw.error);
    err.status = 400;
    throw err;
  }

  if (findUserByEmail(email)) {
    const err = new Error('An account with this email already exists');
    err.status = 409;
    throw err;
  }

  const passwordHash = await hashPassword(password);
  const result = getDb()
    .prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    .run(email, passwordHash);

  return findUserById(result.lastInsertRowid);
}

async function authenticateUser(rawEmail, password) {
  const email = normalizeEmail(rawEmail);
  if (!email || typeof password !== 'string') {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  const user = findUserByEmail(email);
  // Same error either way so we don't tip off whether the email exists.
  if (!user || !(await verifyPassword(user.password_hash, password))) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    throw err;
  }

  return { id: user.id, email: user.email, created_at: user.created_at };
}

module.exports = {
  registerUser,
  authenticateUser,
  findUserById,
};
