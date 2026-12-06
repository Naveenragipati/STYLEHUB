import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'customer' | 'admin';
  phone: string;
  address: string;
  city: string;
  postal_code: string;
}

export interface AuthedRequest extends Request {
  authUser?: AuthUser | null;
  authRole?: 'customer' | 'admin' | null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(userId: number | null, role: 'customer' | 'admin'): string {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, role, expires_at) VALUES (?, ?, ?, ?)'
  ).run(tokenHash, userId, role, expiresAt);
  return token;
}

export function revokeSession(token: string): void {
  const tokenHash = hashToken(token);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function attachAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    req.authUser = null;
    req.authRole = null;
    return next();
  }

  const tokenHash = hashToken(token);
  const session = db
    .prepare('SELECT user_id, role, expires_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: number | null; role: 'customer' | 'admin'; expires_at: string } | undefined;

  if (!session || new Date(session.expires_at).getTime() < Date.now()) {
    if (session) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    req.authUser = null;
    req.authRole = null;
    return next();
  }

  req.authRole = session.role;
  if (session.user_id) {
    const user = db
      .prepare('SELECT id, name, email, role, phone, address, city, postal_code FROM users WHERE id = ?')
      .get(session.user_id) as AuthUser | undefined;
    req.authUser = user ?? null;
  } else {
    req.authUser = null;
  }
  next();
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

export function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (req.authRole !== 'admin') {
    res.status(403).json({ error: 'Admin authorization required' });
    return;
  }
  next();
}

export function getAdminConfigState(): { envConfigured: boolean; dbClaimed: boolean } {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  const row = db.prepare('SELECT id FROM admin_config WHERE id = 1').get() as { id: number } | undefined;
  return {
    envConfigured: envPass.length > 0,
    dbClaimed: Boolean(row),
  };
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (envPass.length > 0) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  const row = db.prepare('SELECT password_hash FROM admin_config WHERE id = 1').get() as
    | { password_hash: string }
    | undefined;
  if (!row) return false;
  return verifyPassword(passcode, row.password_hash);
}
