import crypto from 'node:crypto';

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(pin), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPin(pin, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, originalHex] = stored.split(':');
  const derived = crypto.scryptSync(String(pin), salt, 32);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export function generateSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function requireOwner(store) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!token) {
        return res.status(401).json({ error: 'Owner sign-in required.' });
      }
      const valid = await store.hasValidSession(token);
      if (!valid) {
        return res.status(401).json({ error: 'Session expired. Please sign in again.' });
      }
      req.ownerToken = token;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
