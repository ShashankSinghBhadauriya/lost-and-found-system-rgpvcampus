import { z } from 'zod';
import {
  CAMPUS_LOCATIONS,
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  ITEM_TYPES,
  SELF_REGISTER_ROLES,
  type ClaimStatus,
  type ItemStatus,
  type ItemType,
  type UserRole,
} from './constants.ts';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid campus email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name must be under 80 characters'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address')
      .max(120)
      .toLowerCase(),
    collegeId: z
      .string()
      .trim()
      .min(3, 'College ID / Enrollment number is required')
      .max(32, 'College ID is too long')
      .regex(/^[A-Za-z0-9-]+$/, 'College ID may only contain letters, numbers, and hyphens'),
    role: z.enum(SELF_REGISTER_ROLES, {
      message: 'Role must be Student or Staff',
    }),
    department: z
      .string()
      .trim()
      .min(2, 'Department must be at least 2 characters')
      .max(80)
      .optional()
      .default('General Studies'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password is too long')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[a-z]/, 'Password must include at least one lowercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const profileUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name must be under 80 characters'),
  department: z
    .string()
    .trim()
    .min(2, 'Department must be at least 2 characters')
    .max(80),
  phone: z
    .string()
    .trim()
    .max(24, 'Phone number is too long')
    .optional()
    .or(z.literal('')),
});

export const safeImageUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (val) => {
      if (!val) return true;
      return isSafeRelativeImageUrl(val);
    },
    { message: 'Invalid image path' }
  );

export const itemCreateSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Item name must be at least 3 characters')
    .max(100, 'Item name must be under 100 characters'),
  category: z.enum(ITEM_CATEGORIES, {
    message: 'Select a valid category',
  }),
  description: z
    .string()
    .trim()
    .min(12, 'Please provide at least 12 characters describing the item')
    .max(1200, 'Description must be under 1200 characters'),
  brand: z.string().trim().max(60, 'Brand must be under 60 characters').optional().default(''),
  color: z
    .string()
    .trim()
    .min(2, 'Color is required')
    .max(40, 'Color must be under 40 characters'),
  location: z.enum(CAMPUS_LOCATIONS, {
    message: 'Select a valid campus location',
  }),
  date: z
    .string()
    .min(1, 'Date is required')
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Enter a valid date'),
  type: z.enum(ITEM_TYPES),
  imageUrl: safeImageUrlSchema,
  additionalInfo: z
    .string()
    .trim()
    .max(600, 'Additional information must be under 600 characters')
    .optional()
    .default(''),
});

export const itemUpdateSchema = z.object({
  title: z.string().trim().min(3).max(100).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  description: z.string().trim().min(12).max(1200).optional(),
  brand: z.string().trim().max(60).optional(),
  color: z.string().trim().min(2).max(40).optional(),
  location: z.enum(CAMPUS_LOCATIONS).optional(),
  date: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Enter a valid date')
    .optional(),
  status: z.enum(ITEM_STATUSES).optional(),
  imageUrl: safeImageUrlSchema,
  additionalInfo: z.string().trim().max(600).optional(),
});

export const claimCreateSchema = z.object({
  itemId: z.string().min(1, 'Item ID is required'),
  reason: z
    .string()
    .trim()
    .min(15, 'Explain why you believe this is your item (at least 15 characters)')
    .max(800, 'Explanation must be under 800 characters'),
  identifyingInfo: z
    .string()
    .trim()
    .min(8, 'Provide specific identifying details (at least 8 characters)')
    .max(600, 'Identifying details must be under 600 characters'),
  proof: z
    .string()
    .trim()
    .max(600, 'Proof details must be under 600 characters')
    .optional()
    .default(''),
});

export const claimReviewSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT', 'MARK_RETURNED']),
  reviewNote: z.string().trim().max(400).optional().default(''),
});

export const messageCreateSchema = z.object({
  itemId: z.string().min(1, 'Item ID is required'),
  body: z
    .string()
    .trim()
    .min(5, 'Message must be at least 5 characters')
    .max(800, 'Message must be under 800 characters'),
});

export const adminUserUpdateSchema = z.object({
  isSuspended: z.boolean().optional(),
  role: z.enum(['STUDENT', 'STAFF', 'ADMIN']).optional(),
});

export const adminItemStatusSchema = z.object({
  status: z.enum(ITEM_STATUSES),
  reason: z.string().trim().max(300).optional().default(''),
});

/**
 * Pure domain helpers (decoupled from Express/React for fast unit testing)
 */

export function isSafeRelativeImageUrl(url: string): boolean {
  if (!url) return false;
  if (
    url.startsWith('/uploads/') ||
    url.startsWith('/src/assets/images/') ||
    url.startsWith('/assets/aistudio/')
  ) {
    return !url.includes('..') && !url.includes('\\') && !/[<>"']/.test(url);
  }
  return false;
}

export function formatItemCode(type: ItemType, sequenceNumber: number, year = new Date().getFullYear()): string {
  const prefix = type === 'LOST' ? 'LST' : 'FND';
  const padded = String(Math.max(1, Math.floor(sequenceNumber))).padStart(4, '0');
  return `${prefix}-${year}-${padded}`;
}

export interface ClaimEligibilityInput {
  itemType: ItemType;
  itemStatus: ItemStatus;
  itemReportedById: string;
  claimantId: string;
  hasExistingClaim: boolean;
}

export function checkClaimEligibility(
  input: ClaimEligibilityInput
): { allowed: true } | { allowed: false; reason: string } {
  if (input.itemType !== 'FOUND') {
    return {
      allowed: false,
      reason: 'Claims can only be submitted for Found items.',
    };
  }
  if (input.itemReportedById === input.claimantId) {
    return {
      allowed: false,
      reason: 'You cannot submit a claim for an item you reported.',
    };
  }
  if (input.itemStatus !== 'ACTIVE') {
    return {
      allowed: false,
      reason: 'This item is no longer open for new claims.',
    };
  }
  if (input.hasExistingClaim) {
    return {
      allowed: false,
      reason: 'You have already submitted a claim for this item.',
    };
  }
  return { allowed: true };
}

export function resolveClaimReviewTransition(
  currentClaimStatus: ClaimStatus,
  action: 'APPROVE' | 'REJECT' | 'MARK_RETURNED'
):
  | { valid: true; nextClaimStatus: ClaimStatus; nextItemStatus: ItemStatus }
  | { valid: false; reason: string } {
  if (action === 'APPROVE') {
    if (currentClaimStatus !== 'PENDING') {
      return { valid: false, reason: 'Only pending claims can be approved.' };
    }
    return { valid: true, nextClaimStatus: 'APPROVED', nextItemStatus: 'CLAIMED' };
  }
  if (action === 'REJECT') {
    if (currentClaimStatus !== 'PENDING' && currentClaimStatus !== 'APPROVED') {
      return { valid: false, reason: 'Completed or already rejected claims cannot be rejected.' };
    }
    return { valid: true, nextClaimStatus: 'REJECTED', nextItemStatus: 'ACTIVE' };
  }
  if (action === 'MARK_RETURNED') {
    if (currentClaimStatus !== 'APPROVED' && currentClaimStatus !== 'PENDING') {
      return { valid: false, reason: 'Only pending or approved claims can be marked returned.' };
    }
    return { valid: true, nextClaimStatus: 'COMPLETED', nextItemStatus: 'RETURNED' };
  }
  return { valid: false, reason: 'Unsupported claim action.' };
}

export function canModifyItem(actor: { id: string; role: UserRole }, reportedById: string): boolean {
  return actor.role === 'ADMIN' || actor.id === reportedById;
}

export function canReviewClaim(actor: { id: string; role: UserRole }, itemReportedById: string): boolean {
  return actor.role === 'ADMIN' || actor.id === itemReportedById;
}

export function computePagination(pageRaw: unknown, limitRaw: unknown, defaultLimit = 12, maxLimit = 50) {
  const pageNum = Number.parseInt(String(pageRaw ?? '1'), 10);
  const limitNum = Number.parseInt(String(limitRaw ?? String(defaultLimit)), 10);
  const page = Number.isFinite(pageNum) && pageNum > 0 ? pageNum : 1;
  const limit = Number.isFinite(limitNum) && limitNum > 0 ? Math.min(limitNum, maxLimit) : defaultLimit;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function detectImageMimeFromMagicBytes(buffer: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}
