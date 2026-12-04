'use strict';

const crypto = require('crypto');

const HASH_PREFIX = 'scrypt$';

function hashPassword(plain) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(plain), salt, 32).toString('hex');
  return `${HASH_PREFIX}${salt}$${derived}`;
}

function verifyPassword(plain, stored) {
  if (!stored) return false;
  if (String(stored).startsWith(HASH_PREFIX)) {
    const parts = String(stored).split('$');
    if (parts.length !== 3) return false;
    const [, salt, hex] = parts;
    const derived = crypto.scryptSync(String(plain), salt, 32);
    const expected = Buffer.from(hex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }
  return String(plain) === String(stored);
}

function generateToken() {
  return crypto.randomBytes(28).toString('hex');
}

function oid() {
  return crypto.randomBytes(12).toString('hex');
}

module.exports = { hashPassword, verifyPassword, generateToken, oid };
