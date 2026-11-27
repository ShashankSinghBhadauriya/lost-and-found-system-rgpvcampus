import { Router } from 'express';
import { prisma } from '../lib/prisma.ts';
import {
  clearSessionCookie,
  createSession,
  hashPassword,
  requireAuth,
  SELF_USER_SELECT,
  setSessionCookie,
  verifyPassword,
} from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';
import {
  loginSchema,
  profileUpdateSchema,
  registerSchema,
} from '../../src/lib/validation.ts';

export const authRouter = Router();

authRouter.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);

    const existingEmail = await prisma.user.findUnique({
      where: { email: parsed.email },
      select: { id: true },
    });
    if (existingEmail) {
      throw new AppError('An account with this campus email already exists.', 409);
    }

    const existingCollegeId = await prisma.user.findUnique({
      where: { collegeId: parsed.collegeId },
      select: { id: true },
    });
    if (existingCollegeId) {
      throw new AppError('This College ID / Enrollment number is already registered.', 409);
    }

    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email: parsed.email,
        collegeId: parsed.collegeId,
        role: parsed.role, // Strictly STUDENT or STAFF (validated by registerSchema)
        department: parsed.department || 'General Studies',
        passwordHash: hashPassword(parsed.password),
      },
      select: SELF_USER_SELECT,
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to Campus Lost & Found',
        message:
          'Your campus account is active. You can report lost or found items, submit ownership claims, and track updates from your dashboard.',
        link: '/dashboard',
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: user.id,
        action: 'USER_REGISTERED',
        targetType: 'USER',
        targetId: user.id,
        details: `${user.name} (${user.role}, ${user.collegeId}) registered an account.`,
      },
    });

    const { token } = await createSession(user.id);
    setSessionCookie(res, token);

    res.status(201).json({ user, token });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);

    const userRecord = await prisma.user.findUnique({
      where: { email: parsed.email },
    });

    if (!userRecord || !verifyPassword(parsed.password, userRecord.passwordHash)) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (userRecord.isSuspended) {
      throw new AppError(
        'This account has been suspended by an administrator. Please contact Student Affairs.',
        403
      );
    }

    const { token } = await createSession(userRecord.id);
    setSessionCookie(res, token);

    const user = {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      collegeId: userRecord.collegeId,
      role: userRecord.role,
      department: userRecord.department,
      phone: userRecord.phone,
      profileImage: userRecord.profileImage,
      isSuspended: userRecord.isSuspended,
      createdAt: userRecord.createdAt,
    };

    res.json({ user, token });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', async (req, res, next) => {
  try {
    if (req.sessionTokenHash) {
      await prisma.session
        .deleteMany({ where: { tokenHash: req.sessionTokenHash } })
        .catch(() => {});
    }
    clearSessionCookie(res);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', async (req, res, next) => {
  try {
    if (!req.user) {
      res.json({ user: null, unreadNotifications: 0 });
      return;
    }

    const unreadNotifications = await prisma.notification.count({
      where: { userId: req.user.id, read: false },
    });

    res.json({ user: req.user, unreadNotifications });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const parsed = profileUpdateSchema.parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        name: parsed.name,
        department: parsed.department,
        phone: parsed.phone || null,
      },
      select: SELF_USER_SELECT,
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});
