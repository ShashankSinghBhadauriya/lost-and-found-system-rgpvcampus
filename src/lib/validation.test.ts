import test from 'node:test';
import assert from 'node:assert/strict';
import {
  registerSchema,
  itemCreateSchema,
  claimCreateSchema,
  checkClaimEligibility,
  resolveClaimReviewTransition,
  canModifyItem,
  canReviewClaim,
  computePagination,
  formatItemCode,
  isSafeRelativeImageUrl,
  detectImageMimeFromMagicBytes,
} from './validation';

test('registerSchema rejects self-registration as ADMIN', () => {
  const result = registerSchema.safeParse({
    name: 'Test Admin Attempt',
    email: 'hacker@campus.com',
    collegeId: 'CS2026-999',
    role: 'ADMIN',
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  assert.equal(result.success, false);
});

test('registerSchema accepts valid STUDENT registration and enforces matching passwords', () => {
  const valid = registerSchema.safeParse({
    name: 'Riya Deshmukh',
    email: 'Riya.Deshmukh@campus.com',
    collegeId: 'CS2025-214',
    role: 'STUDENT',
    department: 'Computer Science',
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.email, 'riya.deshmukh@campus.com');
  }

  const mismatch = registerSchema.safeParse({
    name: 'Riya Deshmukh',
    email: 'riya@campus.com',
    collegeId: 'CS2025-214',
    role: 'STAFF',
    password: 'Password123',
    confirmPassword: 'Password456',
  });
  assert.equal(mismatch.success, false);
});

test('checkClaimEligibility blocks self-claims, lost items, inactive items, and duplicate claims', () => {
  const selfClaim = checkClaimEligibility({
    itemType: 'FOUND',
    itemStatus: 'ACTIVE',
    itemReportedById: 'user-1',
    claimantId: 'user-1',
    hasExistingClaim: false,
  });
  assert.equal(selfClaim.allowed, false);

  const lostClaim = checkClaimEligibility({
    itemType: 'LOST',
    itemStatus: 'ACTIVE',
    itemReportedById: 'user-1',
    claimantId: 'user-2',
    hasExistingClaim: false,
  });
  assert.equal(lostClaim.allowed, false);

  const returnedClaim = checkClaimEligibility({
    itemType: 'FOUND',
    itemStatus: 'RETURNED',
    itemReportedById: 'user-1',
    claimantId: 'user-2',
    hasExistingClaim: false,
  });
  assert.equal(returnedClaim.allowed, false);

  const duplicateClaim = checkClaimEligibility({
    itemType: 'FOUND',
    itemStatus: 'ACTIVE',
    itemReportedById: 'user-1',
    claimantId: 'user-2',
    hasExistingClaim: true,
  });
  assert.equal(duplicateClaim.allowed, false);

  const validClaim = checkClaimEligibility({
    itemType: 'FOUND',
    itemStatus: 'ACTIVE',
    itemReportedById: 'user-1',
    claimantId: 'user-2',
    hasExistingClaim: false,
  });
  assert.equal(validClaim.allowed, true);
});

test('resolveClaimReviewTransition validates claim lifecycle transitions', () => {
  const approved = resolveClaimReviewTransition('PENDING', 'APPROVE');
  assert.deepEqual(approved, {
    valid: true,
    nextClaimStatus: 'APPROVED',
    nextItemStatus: 'CLAIMED',
  });

  const returned = resolveClaimReviewTransition('APPROVED', 'MARK_RETURNED');
  assert.deepEqual(returned, {
    valid: true,
    nextClaimStatus: 'COMPLETED',
    nextItemStatus: 'RETURNED',
  });

  const rejectedAfterComplete = resolveClaimReviewTransition('COMPLETED', 'REJECT');
  assert.equal(rejectedAfterComplete.valid, false);
});

test('authorization helpers enforce ownership and admin override', () => {
  assert.equal(canModifyItem({ id: 'u1', role: 'STUDENT' }, 'u1'), true);
  assert.equal(canModifyItem({ id: 'u2', role: 'STUDENT' }, 'u1'), false);
  assert.equal(canModifyItem({ id: 'a1', role: 'ADMIN' }, 'u1'), true);

  assert.equal(canReviewClaim({ id: 'u2', role: 'STAFF' }, 'u1'), false);
  assert.equal(canReviewClaim({ id: 'u1', role: 'STAFF' }, 'u1'), true);
  assert.equal(canReviewClaim({ id: 'a1', role: 'ADMIN' }, 'u1'), true);
});

test('image URL and magic byte helpers block unsafe inputs', () => {
  assert.equal(isSafeRelativeImageUrl('/uploads/abc-123.jpg'), true);
  assert.equal(isSafeRelativeImageUrl('/src/assets/images/item_black_wallet.jpg'), true);
  assert.equal(isSafeRelativeImageUrl('/assets/aistudio/images_09509190.jpg'), true);
  assert.equal(isSafeRelativeImageUrl('/uploads/../etc/passwd'), false);
  assert.equal(isSafeRelativeImageUrl('javascript:alert(1)'), false);
  assert.equal(isSafeRelativeImageUrl('https://evil.example/a.png'), false);

  const jpegBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(detectImageMimeFromMagicBytes(jpegBytes), 'image/jpeg');

  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  assert.equal(detectImageMimeFromMagicBytes(pngBytes), 'image/png');

  const spoofedSvg = new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x20, 0x78, 0, 0, 0, 0, 0, 0]);
  assert.equal(detectImageMimeFromMagicBytes(spoofedSvg), null);
});

test('itemCreateSchema, claimCreateSchema, formatItemCode, and computePagination', () => {
  assert.equal(formatItemCode('LOST', 7, 2026), 'LST-2026-0007');
  assert.equal(formatItemCode('FOUND', 42, 2026), 'FND-2026-0042');
  assert.deepEqual(computePagination('2', '10'), { page: 2, limit: 10, skip: 10 });
  assert.deepEqual(computePagination('-5', '999'), { page: 1, limit: 50, skip: 0 });

  const goodItem = itemCreateSchema.safeParse({
    title: 'Casio Scientific Calculator',
    category: 'Stationery',
    description: 'Black fx-991EX calculator left on the second row bench after Mechanics quiz.',
    brand: 'Casio',
    color: 'Black',
    location: 'Mechanical Block',
    date: '2026-11-20',
    type: 'LOST',
  });
  assert.equal(goodItem.success, true);

  const shortClaim = claimCreateSchema.safeParse({
    itemId: 'item-1',
    reason: 'Mine',
    identifyingInfo: 'Black',
  });
  assert.equal(shortClaim.success, false);
});
