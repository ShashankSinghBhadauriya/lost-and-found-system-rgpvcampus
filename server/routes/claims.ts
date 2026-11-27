import { Router } from 'express';
import { prisma } from '../lib/prisma.ts';
import { PUBLIC_REPORTER_SELECT, requireAuth } from '../lib/auth.ts';
import { AppError } from '../lib/errors.ts';
import {
  canReviewClaim,
  checkClaimEligibility,
  claimCreateSchema,
  claimReviewSchema,
  resolveClaimReviewTransition,
} from '../../src/lib/validation.ts';
import type { ClaimStatus, ItemStatus, ItemType } from '../../src/lib/constants.ts';

export const claimsRouter = Router();

claimsRouter.get('/my', requireAuth, async (req, res, next) => {
  try {
    const claims = await prisma.claim.findMany({
      where: { claimantId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      include: {
        item: {
          include: {
            reportedBy: { select: PUBLIC_REPORTER_SELECT },
          },
        },
      },
    });
    res.json({ claims });
  } catch (err) {
    next(err);
  }
});

claimsRouter.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = claimCreateSchema.parse(req.body);

    const item = await prisma.item.findUnique({
      where: { id: parsed.itemId },
      include: { reportedBy: { select: { id: true, name: true } } },
    });

    if (!item) {
      throw new AppError('The item you are attempting to claim does not exist.', 404);
    }

    const existingClaim = await prisma.claim.findUnique({
      where: {
        itemId_claimantId: {
          itemId: item.id,
          claimantId: req.user!.id,
        },
      },
    });

    const eligibility = checkClaimEligibility({
      itemType: item.type as ItemType,
      itemStatus: item.status as ItemStatus,
      itemReportedById: item.reportedById,
      claimantId: req.user!.id,
      hasExistingClaim: Boolean(existingClaim),
    });

    if (!eligibility.allowed) {
      throw new AppError(eligibility.reason, 400);
    }

    const claim = await prisma.claim.create({
      data: {
        itemId: item.id,
        claimantId: req.user!.id,
        reason: parsed.reason,
        identifyingInfo: parsed.identifyingInfo,
        proof: parsed.proof || '',
        status: 'PENDING',
      },
      include: {
        item: { select: { id: true, itemCode: true, title: true, location: true } },
      },
    });

    // Notify item reporter and claimant
    await prisma.notification.createMany({
      data: [
        {
          userId: item.reportedById,
          title: `New claim for ${item.title}`,
          message: `${req.user!.name} submitted an ownership claim for ${item.title} (${item.itemCode}). Review their details on your dashboard.`,
          link: `/items/${item.id}`,
        },
        {
          userId: req.user!.id,
          title: `Claim submitted for ${item.title}`,
          message: `Your claim for ${item.title} (${item.itemCode}) is now pending review.`,
          link: `/items/${item.id}`,
        },
      ],
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: 'CLAIM_SUBMITTED',
        targetType: 'CLAIM',
        targetId: claim.id,
        details: `${req.user!.name} submitted a claim for ${item.itemCode} (${item.title}).`,
      },
    });

    res.status(201).json({ claim });
  } catch (err) {
    next(err);
  }
});

claimsRouter.patch('/:id/review', requireAuth, async (req, res, next) => {
  try {
    const id = req.params.id;
    const parsed = claimReviewSchema.parse(req.body);

    const claim = await prisma.claim.findUnique({
      where: { id },
      include: {
        item: true,
        claimant: { select: { id: true, name: true } },
      },
    });

    if (!claim) {
      throw new AppError('Claim not found.', 404);
    }

    if (
      !canReviewClaim(
        { id: req.user!.id, role: req.user!.role },
        claim.item.reportedById
      )
    ) {
      throw new AppError('You do not have permission to review this claim.', 403);
    }

    const transition = resolveClaimReviewTransition(
      claim.status as ClaimStatus,
      parsed.action
    );

    if (!transition.valid) {
      throw new AppError(transition.reason, 400);
    }

    const [updatedClaim, updatedItem] = await prisma.$transaction([
      prisma.claim.update({
        where: { id: claim.id },
        data: {
          status: transition.nextClaimStatus,
          reviewNote: parsed.reviewNote || null,
          reviewedById: req.user!.id,
        },
      }),
      prisma.item.update({
        where: { id: claim.itemId },
        data: {
          status: transition.nextItemStatus,
        },
      }),
    ]);

    let notifTitle = '';
    let notifMessage = '';
    let actionCode = 'CLAIM_UPDATED';

    if (parsed.action === 'APPROVE') {
      actionCode = 'CLAIM_APPROVED';
      notifTitle = `Claim approved for ${claim.item.title}`;
      notifMessage = `Your claim for ${claim.item.title} (${claim.item.itemCode}) was approved. Please coordinate pickup with your campus ID.${parsed.reviewNote ? ` Note: ${parsed.reviewNote}` : ''}`;
    } else if (parsed.action === 'REJECT') {
      actionCode = 'CLAIM_REJECTED';
      notifTitle = `Claim rejected for ${claim.item.title}`;
      notifMessage = `Your claim for ${claim.item.title} (${claim.item.itemCode}) was not approved.${parsed.reviewNote ? ` Reason: ${parsed.reviewNote}` : ''}`;
    } else {
      actionCode = 'ITEM_RETURNED';
      notifTitle = `Item marked as returned: ${claim.item.title}`;
      notifMessage = `${claim.item.title} (${claim.item.itemCode}) has been officially marked as returned and completed.`;
    }

    await prisma.notification.create({
      data: {
        userId: claim.claimantId,
        title: notifTitle,
        message: notifMessage,
        link: `/items/${claim.itemId}`,
      },
    });

    await prisma.activityLog.create({
      data: {
        actorId: req.user!.id,
        action: actionCode,
        targetType: 'CLAIM',
        targetId: claim.id,
        details: `${req.user!.name} executed ${parsed.action} on claim by ${claim.claimant.name} for ${claim.item.itemCode} (${claim.item.title}).`,
      },
    });

    res.json({ claim: updatedClaim, item: updatedItem });
  } catch (err) {
    next(err);
  }
});
