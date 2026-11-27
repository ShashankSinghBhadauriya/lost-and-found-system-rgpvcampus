import { Router } from 'express';
import { prisma } from '../lib/prisma.ts';
import { PUBLIC_REPORTER_SELECT, requireAuth } from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';
import { messageCreateSchema } from '../../src/lib/validation.ts';

export const messagesRouter = Router();

messagesRouter.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const messages = await prisma.message.findMany({
      where: {
        OR: [{ senderId: userId }, { recipientId: userId }],
      },
      orderBy: { createdAt: 'desc' },
      include: {
        item: { select: { id: true, itemCode: true, title: true, type: true } },
        sender: { select: PUBLIC_REPORTER_SELECT },
        recipient: { select: PUBLIC_REPORTER_SELECT },
      },
    });
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

messagesRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = messageCreateSchema.parse(req.body);

    const item = await prisma.item.findUnique({
      where: { id: parsed.itemId },
      select: { id: true, itemCode: true, title: true, reportedById: true },
    });

    if (!item) {
      throw new AppError('Item not found.', 404);
    }

    if (item.reportedById === req.user!.id) {
      throw new AppError('You cannot send a message to yourself on your own report.', 400);
    }

    const message = await prisma.message.create({
      data: {
        itemId: item.id,
        senderId: req.user!.id,
        recipientId: item.reportedById,
        body: parsed.body,
      },
      include: {
        item: { select: { id: true, itemCode: true, title: true, type: true } },
        sender: { select: PUBLIC_REPORTER_SELECT },
        recipient: { select: PUBLIC_REPORTER_SELECT },
      },
    });

    await prisma.notification.create({
      data: {
        userId: item.reportedById,
        title: `New message regarding ${item.title}`,
        message: `${req.user!.name} sent you a campus message about ${item.title} (${item.itemCode}).`,
        link: '/dashboard?tab=messages',
      },
    });

    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});
