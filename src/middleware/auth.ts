import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.js';
import { DecodedIdToken } from 'firebase-admin/auth';
import { db } from '../db/index.js';
import { users } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: any;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Falta token de autenticación' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;

    // Check / Sync user in PostgreSQL
    let [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.uid, decodedToken.uid));

    // Auto-grant superadmin to dipowelsantana15@gmail.com
    const isOwnerEmail = decodedToken.email?.toLowerCase() === 'dipowelsantana15@gmail.com';
    const assignedRole = isOwnerEmail ? 'superadmin' : (existingUser?.role || 'user');

    if (!existingUser) {
      const [newUser] = await db
        .insert(users)
        .values({
          uid: decodedToken.uid,
          email: decodedToken.email || '',
          displayName: decodedToken.name || decodedToken.email?.split('@')[0] || 'Usuario',
          photoUrl: decodedToken.picture || null,
          role: assignedRole,
        })
        .returning();
      req.dbUser = newUser;
    } else {
      if (isOwnerEmail && existingUser.role !== 'superadmin') {
        await db.update(users).set({ role: 'superadmin' }).where(eq(users.uid, decodedToken.uid));
        existingUser.role = 'superadmin';
      }
      req.dbUser = existingUser;
    }

    next();
  } catch (error) {
    console.error('Error verificando token de Firebase:', error);
    return res.status(401).json({ error: 'Sesión no válida o expirada' });
  }
};

export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const [existingUser] = await db
      .select()
      .from(users)
      .where(eq(users.uid, decodedToken.uid));
    req.dbUser = existingUser;
  } catch {
    // ignore optional auth errors
  }
  next();
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  await requireAuth(req, res, async () => {
    const userRole = req.dbUser?.role;
    const isOwner = req.user?.email?.toLowerCase() === 'dipowelsantana15@gmail.com';

    if (isOwner || userRole === 'admin' || userRole === 'superadmin') {
      return next();
    }
    return res.status(403).json({ error: 'Acceso restringido: Se requieren permisos de Administrador' });
  });
};
