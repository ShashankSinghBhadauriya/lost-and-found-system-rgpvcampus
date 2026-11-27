import { Router } from 'express';
import { prisma } from '../lib/prisma.ts';
import { requireAuth } from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const filter = req.query.filter === 'unread' ? { read: false } : {};
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user!.id, ...filter },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { userId: req.user!.id, read: false },
      }),
    ]);

    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch('/read-all', requireAuth, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, read: false },
      data: { read: true },
    });
    res.json({ success: true, unreadCount: 0 });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch('/:id/read', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.notification.findUnique({
      where: { id: req.params.id },
    });
    if (!existing || existing.userId !== req.user!.id) {
      throw new AppError('Notification not found.', 404);
    }

    const notification = await prisma.notification.update({
      where: { id: existing.id },
      data: { read: true },
    });

    const unreadCount = await prisma.notification.count({
      where: { userId: req.user!.id, read: false },
    });

    res.json({ notification, unreadCount });
  } catch (err) {
    next(err);
  }
});
