import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAllMatches,
  computeTopMatchesForItem,
  evaluateItemPair,
  getLocationProximity,
  getMatchBand,
} from './matchingEngine.ts';
import { offlineExtractDescription, offlineVerifyClaim } from './offlineFallback.ts';
import type { ItemReport } from './types.ts';

function makeItem(overrides: Partial<ItemReport>): ItemReport {
  return {
    id: overrides.id || 'item-1',
    code: overrides.code || 'CF-001',
    type: overrides.type || 'LOST',
    status: overrides.status || 'ACTIVE',
    title: overrides.title || 'Sony WH-1000XM4 Black Headphones',
    description: overrides.description || 'Lost matte black wireless headphones with grey pouch',
    category: overrides.category || 'Electronics',
    brand: overrides.brand ?? 'Sony',
    primaryColor: overrides.primaryColor ?? 'black',
    secondaryColor: overrides.secondaryColor ?? 'gold',
    material: overrides.material ?? 'plastic',
    visibleText: overrides.visibleText ?? '',
    uniqueFeatures: overrides.uniqueFeatures ?? 'tiny scratch on left earcup matte black finish',
    keywords: overrides.keywords ?? ['sony', 'headphones', 'black', 'wireless'],
    location: overrides.location || 'Central Library',
    date: overrides.date || '2026-12-20',
    time: overrides.time || '15:00',
    reporterId: overrides.reporterId || 'user-1',
    imageUrl: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

test('matching engine rewards strong lost/found pair and labels as similarity score', () => {
  const lost = makeItem({ id: 'L1', type: 'LOST', location: 'Central Library', date: '2026-12-20', time: '15:00' });
  const found = makeItem({
    id: 'F1',
    type: 'FOUND',
    location: 'CS/IT Block',
    date: '2026-12-21',
    time: '10:00',
    privateVerification: 'SECRET-SERIAL-9988',
  });

  const match = evaluateItemPair(lost, found);
  assert.ok(match);
  assert.ok(match.similarityScore >= 85, `Expected >=85, got ${match.similarityScore}`);
  assert.equal(match.band, 'Strong Match');
  assert.equal(match.breakdown.reduce((s, b) => s + b.weight, 0), 100);
  // Private verification detail must NEVER leak into explanation
  assert.equal(match.explanation.includes('SECRET-SERIAL-9988'), false);
});

test('matching engine rejects same-type, recovered, incompatible-type, and inconsistent-date pairs', () => {
  const lost = makeItem({ id: 'L1', type: 'LOST' });
  const sameType = makeItem({ id: 'L2', type: 'LOST' });
  const recovered = makeItem({ id: 'F-rec', type: 'FOUND', status: 'RECOVERED' });
  const wallet = makeItem({
    id: 'F-wallet',
    type: 'FOUND',
    title: 'Brown Leather Wallet',
    description: 'Brown leather bifold wallet with college cards inside',
    category: 'Wallets & IDs',
    brand: 'Wildhorn',
    primaryColor: 'brown',
    uniqueFeatures: 'pebbled brown leather stitching',
    keywords: ['wallet', 'leather'],
  });
  const tooEarly = makeItem({ id: 'F-early', type: 'FOUND', date: '2026-11-01' });

  assert.equal(evaluateItemPair(lost, sameType), null);
  assert.equal(evaluateItemPair(lost, recovered), null);
  assert.equal(evaluateItemPair(lost, wallet), null);
  assert.equal(evaluateItemPair(lost, tooEarly), null);
});

test('location proximity matrix and band thresholds work deterministically', () => {
  assert.equal(getLocationProximity('Central Library', 'Central Library'), 1);
  assert.ok(getLocationProximity('CS/IT Block', 'Computer Lab') >= 0.9);
  assert.ok(getLocationProximity('Main Gate', 'Parking Area') >= 0.85);
  assert.equal(getMatchBand(90), 'Strong Match');
  assert.equal(getMatchBand(76), 'Likely Match');
  assert.equal(getMatchBand(58), 'Possible Match');
  assert.equal(getMatchBand(42), 'Weak Match');
});

test('computeTopMatchesForItem returns at most 5 sorted results and computeAllMatches respects dismissed IDs', () => {
  const lost = makeItem({ id: 'L1', type: 'LOST' });
  const foundItems = Array.from({ length: 7 }, (_, i) =>
    makeItem({
      id: `F-${i}`,
      type: 'FOUND',
      primaryColor: i < 3 ? 'black' : 'red',
      brand: i < 2 ? 'Sony' : 'Boat',
    })
  );
  const top = computeTopMatchesForItem(lost, [lost, ...foundItems], 5);
  assert.equal(top.length, 5);
  assert.ok(top[0].similarityScore >= top[1].similarityScore);

  const all = computeAllMatches([lost, ...foundItems], new Set(['L1__F-0']));
  const dismissed = all.find((m) => m.id === 'L1__F-0');
  assert.equal(dismissed?.dismissed, true);
});

test('offline Hinglish extraction and claim verification work cleanly', () => {
  const extracted = offlineExtractDescription('Mera kala Sony headphone library ke paas kho gaya kal shaam');
  assert.equal(extracted.primary_color, 'black');
  assert.equal(extracted.brand, 'Sony');
  assert.equal(extracted.location, 'Central Library');
  assert.equal(extracted.report_type, 'LOST');

  const checkConsistent = offlineVerifyClaim(
    'Small guitar sticker and blue metro card inside left slot',
    'There is a guitar sticker and my blue metro card inside'
  );
  assert.equal(checkConsistent.verdict, 'consistent');

  const checkInconsistent = offlineVerifyClaim(
    'Initials AK embossed inside corner',
    'It has a pink flower keychain attached'
  );
  assert.equal(checkInconsistent.verdict, 'inconsistent');
});
