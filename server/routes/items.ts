import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.ts';
import { PUBLIC_REPORTER_SELECT, requireAuth } from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';
import { storageProvider } from '../lib/storage.ts';
import {
  canModifyItem,
  computePagination,
  formatItemCode,
  itemCreateSchema,
  itemUpdateSchema,
} from '../../src/lib/validation.ts';
import type { ItemType } from '../../src/lib/constants.ts';

export const itemsRouter = Router();

// Public platform statistics for landing page
itemsRouter.get('/stats', async (_req, res, next) => {
  try {
    const [totalReports, itemsFound, itemsReturned, activeClaims, recentItems] =
      await Promise.all([
        prisma.item.count({ where: { status: { not: 'REJECTED' } } }),
        prisma.item.count({ where: { type: 'FOUND', status: { not: 'REJECTED' } } }),
        prisma.item.count({ where: { status: 'RETURNED' } }),
        prisma.claim.count({ where: { status: { in: ['PENDING', 'APPROVED'] } } }),
        prisma.item.findMany({
          where: { status: { in: ['ACTIVE', 'CLAIMED', 'RETURNED'] } },
          orderBy: { createdAt: 'desc' },
          take: 6,
          include: {
            reportedBy: { select: PUBLIC_REPORTER_SELECT },
            _count: { select: { claims: true } },
          },
        }),
      ]);

    res.json({
      stats: {
        totalReports,
        itemsFound,
        itemsReturned,
        activeClaims,
      },
      recentItems,
    });
  } catch (err) {
    next(err);
  }
});

// Logged-in user's dashboard overview + own items + incoming claims
itemsRouter.get('/my-dashboard', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;

    const [myItems, myClaims, incomingClaims, notifications, messages] =
      await Promise.all([
        prisma.item.findMany({
          where: { reportedById: userId },
          orderBy: { createdAt: 'desc' },
          include: {
            _count: { select: { claims: true, messages: true } },
          },
        }),
        prisma.claim.findMany({
          where: { claimantId: userId },
          orderBy: { createdAt: 'desc' },
          include: {
            item: {
              include: {
                reportedBy: { select: PUBLIC_REPORTER_SELECT },
              },
            },
          },
        }),
        prisma.claim.findMany({
          where: { item: { reportedById: userId } },
          orderBy: { createdAt: 'desc' },
          include: {
            item: {
              select: {
                id: true,
                itemCode: true,
                title: true,
                type: true,
                status: true,
                location: true,
              },
            },
            claimant: {
              select: {
                id: true,
                name: true,
                collegeId: true,
                role: true,
                department: true,
              },
            },
          },
        }),
        prisma.notification.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: 15,
        }),
        prisma.message.findMany({
          where: {
            OR: [{ recipientId: userId }, { senderId: userId }],
          },
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: {
            item: { select: { id: true, itemCode: true, title: true, type: true } },
            sender: { select: PUBLIC_REPORTER_SELECT },
            recipient: { select: PUBLIC_REPORTER_SELECT },
          },
        }),
      ]);

    const lostReports = myItems.filter((i) => i.type === 'LOST');
    const foundReports = myItems.filter((i) => i.type === 'FOUND');
    const activeReports = myItems.filter((i) => i.status === 'ACTIVE').length;
    const returnedItems = myItems.filter((i) => i.status === 'RETURNED');
    const pendingClaimsCount = myClaims.filter((c) => c.status === 'PENDING').length;

    res.json({
      stats: {
        totalReports: myItems.length,
        activeReports,
        claimsCount: myClaims.length,
        pendingClaimsCount,
        returnedCount: returnedItems.length,
      },
      lostReports,
      foundReports,
      returnedItems,
      myClaims,
      incomingClaims,
      notifications,
      messages,
    });
  } catch (err) {
    next(err);
  }
});

// Public database-backed search, filter, sort, and pagination
itemsRouter.get('/', async (req, res, next) => {
  try {
    const {
      type,
      q,
      category,
      location,
      status,
      dateFrom,
      dateTo,
      sort = 'newest',
      page: pageRaw,
      limit: limitRaw,
    } = req.query;

    const { page, limit, skip } = computePagination(pageRaw, limitRaw, 12, 48);

    const where: Prisma.ItemWhereInput = {};

    if (type === 'LOST' || type === 'FOUND') {
      where.type = type;
    }

    if (typeof category === 'string' && category.trim() && category !== 'ALL') {
      where.category = category.trim();
    }

    if (typeof location === 'string' && location.trim() && location !== 'ALL') {
      where.location = location.trim();
    }

    if (typeof status === 'string' && status.trim() && status !== 'ALL') {
      where.status = status.trim();
    } else {
      // Hide rejected listings from public browse unless explicitly requested by admin
      where.status = { not: 'REJECTED' };
    }

    if (typeof dateFrom === 'string' && dateFrom.trim()) {
      const parsedFrom = new Date(dateFrom);
      if (!Number.isNaN(parsedFrom.getTime())) {
        where.date = { ...(where.date as Prisma.DateTimeFilter), gte: parsedFrom };
      }
    }

    if (typeof dateTo === 'string' && dateTo.trim()) {
      const parsedTo = new Date(dateTo);
      if (!Number.isNaN(parsedTo.getTime())) {
        parsedTo.setHours(23, 59, 59, 999);
        where.date = { ...(where.date as Prisma.DateTimeFilter), lte: parsedTo };
      }
    }

    if (typeof q === 'string' && q.trim()) {
      const term = q.trim();
      where.OR = [
        { title: { contains: term } },
        { description: { contains: term } },
        { brand: { contains: term } },
        { location: { contains: term } },
        { category: { contains: term } },
        { color: { contains: term } },
        { itemCode: { contains: term } },
      ];
    }

    let orderBy: Prisma.ItemOrderByWithRelationInput = { createdAt: 'desc' };
    if (sort === 'oldest') {
      orderBy = { createdAt: 'asc' };
    } else if (sort === 'updated') {
      orderBy = { updatedAt: 'desc' };
    }

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          reportedBy: { select: PUBLIC_REPORTER_SELECT },
          _count: { select: { claims: true } },
        },
      }),
      prisma.item.count({ where }),
    ]);

    res.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// Single item details (never leaks personal email or phone publicly)
itemsRouter.get('/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const item = await prisma.item.findUnique({
      where: { id },
      include: {
        reportedBy: { select: PUBLIC_REPORTER_SELECT },
        _count: { select: { claims: true } },
      },
    });

    if (!item) {
      throw new AppError('Item not found.', 404);
    }

    if (
      item.status === 'REJECTED' &&
      req.user?.role !== 'ADMIN' &&
      req.user?.id !== item.reportedById
    ) {
      throw new AppError('Item not found.', 404);
    }

    // Include user's own claim if logged in, or all claims if reporter/admin
    let userClaim = null;
    let itemClaims: unknown[] = [];

    if (req.user) {
      userClaim = await prisma.claim.findUnique({
        where: {
          itemId_claimantId: {
            itemId: item.id,
            claimantId: req.user.id,
          },
        },
      });

      if (req.user.role === 'ADMIN' || req.user.id === item.reportedById) {
        itemClaims = await prisma.claim.findMany({
          where: { itemId: item.id },
          orderBy: { createdAt: 'desc' },
          include: {
            claimant: {
              select: {
                id: true,
                name: true,
                collegeId: true,
                role: true,
                department: true,
              },
            },
          },
        });
      }
    }

    res.json({ item, userClaim, itemClaims });
  } catch (err) {
    next(err);
  }
});

// Create Lost or Found item report
itemsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = itemCreateSchema.parse(req.body);
    const year = new Date().getFullYear();

    // Generate unique readable item code (e.g., LST-2026-0017 or FND-2026-0017)
    const countOfType = await prisma.item.count({
      where: { type: parsed.type },
    });

    let seq = countOfType + 1;
    let itemCode = formatItemCode(parsed.type as ItemType, seq, year);
    while (await prisma.item.findUnique({ where: { itemCode }, select: { id: true } })) {
      seq += 1;
      itemCode = formatItemCode(parsed.type as ItemType, seq, year);
    }

    const item = await prisma.item.create({
      data: {
        itemCode,
        title: parsed.title,
        category: parsed.category,
        description: parsed.description,
        brand: parsed.brand || '',
        color: parsed.color,
        location: parsed.location,
        date: new Date(parsed.date),
        type: parsed.type,
        status: 'ACTIVE',
        imageUrl: parsed.imageUrl || null,
        additionalInfo: parsed.additionalInfo || '',
        reportedById: req.user!.id,
      },
      include: {
        reportedBy: { select: PUBLIC_REPORTER_SELECT },
      },
    });

    await prisma.notification.create({
      data: {
        userId: req.user!.id,
        title: `${parsed.type === 'LOST' ? 'Lost' : 'Found'} report created (${item.itemCode})`,
        message: `Your report for "${item.title}" at ${item.location} is now active on Campus Lost & Found.`,
        link: `/items/${item.id}`,
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'ITEM_REPORTED',
        targetType: 'ITEM',
        targetId: item.id,
        details: `${req.user!.name} reported ${item.type} item ${item.itemCode} (${item.title}) at ${item.location}.`,
      },
    });

    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

// Edit or close own item (owner or admin)
itemsRouter.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;
    const existing = await prisma.item.findUnique({ where: { id } });

    if (!existing) {
      throw new AppError('Item not found.', 404);
    }

    if (!canModifyItem({ id: req.user!.id, role: req.user!.role }, existing.reportedById)) {
      throw new AppError('You do not have permission to edit this report.', 403);
    }

    const parsed = itemUpdateSchema.parse(req.body);

    // Non-admins cannot set status to REJECTED
    if (parsed.status === 'REJECTED' && req.user!.role !== 'ADMIN') {
      throw new AppError('Only administrators can mark a report as rejected.', 403);
    }

    const updated = await prisma.item.update({
      where: { id },
      data: {
        ...(parsed.title !== undefined && { title: parsed.title }),
        ...(parsed.category !== undefined && { category: parsed.category }),
        ...(parsed.description !== undefined && { description: parsed.description }),
        ...(parsed.brand !== undefined && { brand: parsed.brand }),
        ...(parsed.color !== undefined && { color: parsed.color }),
        ...(parsed.location !== undefined && { location: parsed.location }),
        ...(parsed.date !== undefined && { date: new Date(parsed.date) }),
        ...(parsed.status !== undefined && { status: parsed.status }),
        ...(parsed.imageUrl !== undefined && { imageUrl: parsed.imageUrl }),
        ...(parsed.additionalInfo !== undefined && { additionalInfo: parsed.additionalInfo }),
      },
      include: {
        reportedBy: { select: PUBLIC_REPORTER_SELECT },
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'ITEM_UPDATED',
        targetType: 'ITEM',
        targetId: updated.id,
        details: `${req.user!.name} updated ${updated.itemCode} (${updated.title}) — status: ${updated.status}.`,
      },
    });

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

// Delete own item (owner or admin)
itemsRouter.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;
    const existing = await prisma.item.findUnique({ where: { id } });

    if (!existing) {
      throw new AppError('Item not found.', 404);
    }

    if (!canModifyItem({ id: req.user!.id, role: req.user!.role }, existing.reportedById)) {
      throw new AppError('You do not have permission to delete this report.', 403);
    }

    await prisma.item.delete({ where: { id } });

    if (existing.imageUrl && existing.imageUrl.startsWith('/uploads/')) {
      await storageProvider.deleteImage(existing.imageUrl);
    }

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'ITEM_DELETED',
        targetType: 'ITEM',
        targetId: existing.id,
        details: `${req.user!.name} deleted report ${existing.itemCode} (${existing.title}).`,
      },
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});
