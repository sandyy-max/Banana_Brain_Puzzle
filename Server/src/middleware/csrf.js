'use strict';

const crypto = require('crypto');

// GET/HEAD/OPTIONS don't change data, so they don't need a CSRF check.
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function ensureCsrfToken(req, _res, next) {
  if (!req.session) return next();
  if (!req.session.csrfToken) {
    // Random token stored in the session; the browser sends it back in a header.
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  next();
}

function requireCsrf(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  const sessionToken = req.session && req.session.csrfToken;
  const headerToken = req.get('X-CSRF-Token');

  // timingSafeEqual helps avoid leaking token info via response timing.
  if (
    !sessionToken ||
    !headerToken ||
    sessionToken.length !== headerToken.length ||
    !crypto.timingSafeEqual(Buffer.from(sessionToken), Buffer.from(headerToken))
  ) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token' });
  }

  next();
}

module.exports = { ensureCsrfToken, requireCsrf };
