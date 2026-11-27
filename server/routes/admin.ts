import { Router } from 'express';
import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.ts';
import { requireAdmin, SELF_USER_SELECT } from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';
import { storageProvider } from '../lib/storage.ts';
import {
  adminItemStatusSchema,
  adminUserUpdateSchema,
  computePagination,
} from '../../src/lib/validation.ts';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalLost,
      totalFound,
      pendingClaims,
      returnedItems,
      suspendedUsers,
      recentActivity,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.item.count({ where: { type: 'LOST' } }),
      prisma.item.count({ where: { type: 'FOUND' } }),
      prisma.claim.count({ where: { status: 'PENDING' } }),
      prisma.item.count({ where: { status: 'RETURNED' } }),
      prisma.user.count({ where: { isSuspended: true } }),
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: {
          actor: { select: { id: true, name: true, role: true, collegeId: true } },
        },
      }),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalLost,
        totalFound,
        pendingClaims,
        returnedItems,
        suspendedUsers,
      },
      recentActivity,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (req, res, next) => {
  try {
    const { q, role, status, sort = 'newest', page: pageRaw, limit: limitRaw } = req.query;
    const { page, limit, skip } = computePagination(pageRaw, limitRaw, 10, 50);

    const where: Prisma.UserWhereInput = {};
    if (typeof role === 'string' && role !== 'ALL') {
      where.role = role;
    }
    if (status === 'SUSPENDED') {
      where.isSuspended = true;
    } else if (status === 'ACTIVE') {
      where.isSuspended = false;
    }
    if (typeof q === 'string' && q.trim()) {
      const term = q.trim();
      where.OR = [
        { name: { contains: term } },
        { email: { contains: term } },
        { collegeId: { contains: term } },
        { department: { contains: term } },
      ];
    }

    const orderBy: Prisma.UserOrderByWithRelationInput =
      sort === 'name'
        ? { name: 'asc' }
        : sort === 'oldest'
          ? { createdAt: 'asc' }
          : { createdAt: 'desc' };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          ...SELF_USER_SELECT,
          _count: { select: { items: true, claims: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({
      users,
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

adminRouter.patch('/users/:id', async (req, res, next) => {
  try {
    const targetId = req.params.id;
    const parsed = adminUserUpdateSchema.parse(req.body);

    if (targetId === req.user!.id && parsed.isSuspended) {
      throw new AppError('Administrators cannot suspend their own account.', 400);
    }

    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) {
      throw new AppError('User not found.', 404);
    }

    const updated = await prisma.user.update({
      where: { id: targetId },
      data: {
        ...(parsed.isSuspended !== undefined && { isSuspended: parsed.isSuspended }),
        ...(parsed.role !== undefined && { role: parsed.role }),
      },
      select: SELF_USER_SELECT,
    });

    if (parsed.isSuspended) {
      await prisma.session.deleteMany({ where: { userId: targetId } });
    }

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: parsed.isSuspended ? 'USER_SUSPENDED' : 'USER_UPDATED',
        targetType: 'USER',
        targetId: updated.id,
        details: `${req.user!.name} updated ${updated.name} (${updated.collegeId}): suspended=${updated.isSuspended}, role=${updated.role}.`,
      },
    });

    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/users/:id', async (req, res, next) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user!.id) {
      throw new AppError('You cannot delete your own administrator account.', 400);
    }

    const target = await prisma.user.findUnique({ where: { id: targetId } });
    if (!target) {
      throw new AppError('User not found.', 404);
    }
    if (target.role === 'ADMIN') {
      throw new AppError('Cannot delete another administrator account.', 400);
    }

    await prisma.user.delete({ where: { id: targetId } });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'USER_DELETED',
        targetType: 'USER',
        targetId,
        details: `${req.user!.name} removed user ${target.name} (${target.collegeId}).`,
      },
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/items', async (req, res, next) => {
  try {
    const { q, type, status, sort = 'newest', page: pageRaw, limit: limitRaw } = req.query;
    const { page, limit, skip } = computePagination(pageRaw, limitRaw, 10, 50);

    const where: Prisma.ItemWhereInput = {};
    if (type === 'LOST' || type === 'FOUND') {
      where.type = type;
    }
    if (typeof status === 'string' && status !== 'ALL') {
      where.status = status;
    }
    if (typeof q === 'string' && q.trim()) {
      const term = q.trim();
      where.OR = [
        { title: { contains: term } },
        { itemCode: { contains: term } },
        { location: { contains: term } },
        { category: { contains: term } },
        { brand: { contains: term } },
      ];
    }

    const orderBy: Prisma.ItemOrderByWithRelationInput =
      sort === 'oldest'
        ? { createdAt: 'asc' }
        : sort === 'updated'
          ? { updatedAt: 'desc' }
          : { createdAt: 'desc' };

    const [items, total] = await Promise.all([
      prisma.item.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          reportedBy: {
            select: { id: true, name: true, collegeId: true, role: true },
          },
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

adminRouter.patch('/items/:id/status', async (req, res, next) => {
  try {
    const id = req.params.id;
    const parsed = adminItemStatusSchema.parse(req.body);

    const item = await prisma.item.findUnique({ where: { id } });
    if (!item) {
      throw new AppError('Item report not found.', 404);
    }

    const updated = await prisma.item.update({
      where: { id },
      data: { status: parsed.status },
    });

    await prisma.notification.create({
      data: {
        userId: item.reportedById,
        title: `Report status updated: ${item.title}`,
        message: `An administrator updated your ${item.type.toLowerCase()} report (${item.itemCode}) to ${parsed.status}.${parsed.reason ? ` Note: ${parsed.reason}` : ''}`,
        link: `/items/${item.id}`,
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: `ITEM_${parsed.status}`,
        targetType: 'ITEM',
        targetId: item.id,
        details: `${req.user!.name} set ${item.itemCode} (${item.title}) to ${parsed.status}.`,
      },
    });

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/items/:id', async (req, res, next) => {
  try {
    const id = req.params.id;
    const item = await prisma.item.findUnique({ where: { id } });
    if (!item) {
      throw new AppError('Item report not found.', 404);
    }

    await prisma.item.delete({ where: { id } });
    if (item.imageUrl && item.imageUrl.startsWith('/uploads/')) {
      await storageProvider.deleteImage(item.imageUrl);
    }

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'ITEM_DELETED',
        targetType: 'ITEM',
        targetId: item.id,
        details: `${req.user!.name} deleted report ${item.itemCode} (${item.title}).`,
      },
    });

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/claims', async (req, res, next) => {
  try {
    const { q, status, sort = 'newest', page: pageRaw, limit: limitRaw } = req.query;
    const { page, limit, skip } = computePagination(pageRaw, limitRaw, 10, 50);

    const where: Prisma.ClaimWhereInput = {};
    if (typeof status === 'string' && status !== 'ALL') {
      where.status = status;
    }
    if (typeof q === 'string' && q.trim()) {
      const term = q.trim();
      where.OR = [
        { reason: { contains: term } },
        { identifyingInfo: { contains: term } },
        { item: { title: { contains: term } } },
        { item: { itemCode: { contains: term } } },
        { claimant: { name: { contains: term } } },
        { claimant: { collegeId: { contains: term } } },
      ];
    }

    const orderBy: Prisma.ClaimOrderByWithRelationInput =
      sort === 'oldest' ? { createdAt: 'asc' } : { createdAt: 'desc' };

    const [claims, total] = await Promise.all([
      prisma.claim.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          item: {
            select: {
              id: true,
              itemCode: true,
              title: true,
              type: true,
              status: true,
              location: true,
              category: true,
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
          reviewedBy: {
            select: { id: true, name: true, role: true },
          },
        },
      }),
      prisma.claim.count({ where }),
    ]);

    res.json({
      claims,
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

adminRouter.get('/activity', async (req, res, next) => {
  try {
    const { page: pageRaw, limit: limitRaw } = req.query;
    const { page, limit, skip } = computePagination(pageRaw, limitRaw, 20, 50);

    const [logs, total] = await Promise.all([
      prisma.activityLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          actor: { select: { id: true, name: true, role: true, collegeId: true } },
        },
      }),
      prisma.activityLog.count(),
    ]);

    res.json({
      logs,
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
