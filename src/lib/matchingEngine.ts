import { CAMPUS_LOCATIONS, LOCATION_PROXIMITY_CLUSTERS, type CampusLocation } from './constants.ts';
import type {
  ItemReport,
  MatchAttributeRow,
  MatchBand,
  MatchRecord,
} from './types.ts';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from',
  'is', 'are', 'was', 'were', 'has', 'have', 'had', 'my', 'me', 'near', 'around', 'left',
  'lost', 'found', 'item', 'mera', 'meri', 'mere', 'kho', 'gaya', 'gayi', 'mila', 'mili',
  'ke', 'paas', 'mein', 'par', 'se', 'and', 'side', 'kept', 'very', 'small', 'large', 'old',
  'new', 'this', 'that', 'it', 'its', 'some', 'maybe', 'probably', 'inside', 'outside',
]);

const ITEM_TYPE_SYNONYMS: Record<string, string[]> = {
  headphones: ['headphone', 'headphones', 'headset', 'over-ear', 'overear', 'wh-1000xm4', 'xm4', 'kanphone'],
  earbuds: ['earbud', 'earbuds', 'earphone', 'earphones', 'airpods', 'tws', 'pods', 'in-ear'],
  wallet: ['wallet', 'bifold', 'purse', 'batua', 'cardholder', 'leather wallet'],
  bottle: ['bottle', 'flask', 'hydroflask', 'hydro', 'water bottle', 'tumbler', 'paani bottle'],
  backpack: ['backpack', 'bag', 'rucksack', 'school bag', 'laptop bag', 'college bag', 'basta'],
  laptop: ['laptop', 'notebook pc', 'macbook', 'ultrabook', 'inspiron'],
  charger: ['charger', 'adapter', 'power brick', 'ac adapter', 'charging cable', 'type-c charger'],
  idcard: ['id card', 'id', 'identity card', 'lanyard', 'student card', 'library card', 'college id'],
  calculator: ['calculator', 'calc', 'scientific calculator', 'fx-991ex', 'classwiz', 'casio'],
  keys: ['key', 'keys', 'keychain', 'keyring', 'chabi', 'chabiyan', 'locker key', 'house keys'],
  spectacles: ['spectacles', 'eyeglasses', 'glasses', 'frames', 'chashma', 'specs', 'goggles'],
  usb: ['usb', 'flash drive', 'pen drive', 'pendrive', 'thumb drive'],
  phone: ['phone', 'smartphone', 'mobile', 'cellphone', 'iphone', 'android', 'samsung'],
  watch: ['watch', 'wristwatch', 'chronograph', 'timepiece', 'smartwatch', 'ghadi'],
  speaker: ['speaker', 'bluetooth speaker', 'portable speaker', 'boombox'],
  umbrella: ['umbrella', 'brolly', 'chhata', 'folding umbrella'],
  jacket: ['jacket', 'hoodie', 'sweatshirt', 'coat', 'fleece', 'zipper'],
  shoes: ['shoes', 'sneakers', 'running shoes', 'footwear', 'sports shoes', 'trainers', 'joota'],
  powerbank: ['power bank', 'powerbank', 'portable charger', 'battery pack'],
  notebook: ['notebook', 'register', 'copy', 'diary', 'geometry box', 'compass box', 'notes'],
};

const COLOR_SYNONYMS: Record<string, string[]> = {
  black: ['black', 'matte black', 'jet black', 'obsidian', 'kala', 'charcoal black'],
  white: ['white', 'off-white', 'ivory', 'cream', 'safed'],
  blue: ['blue', 'cobalt', 'cobalt blue', 'sky blue', 'neela', 'royal blue'],
  navy: ['navy', 'navy blue', 'dark blue', 'midnight blue'],
  grey: ['grey', 'gray', 'charcoal', 'dark grey', 'graphite', 'slate'],
  silver: ['silver', 'metallic', 'brushed steel', 'aluminum', 'chrome'],
  brown: ['brown', 'tan', 'chestnut', 'chocolate', 'leather brown', 'bhura'],
  green: ['green', 'forest green', 'emerald', 'olive', 'hara'],
  red: ['red', 'crimson', 'maroon', 'lal'],
  orange: ['orange', 'amber', 'narangi'],
  gold: ['gold', 'brass', 'golden', 'yellow gold'],
  purple: ['purple', 'violet', 'lavender'],
  yellow: ['yellow', 'peela'],
};

export function normalizeText(raw: string | null | undefined): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(raw: string | null | undefined): string[] {
  const norm = normalizeText(raw);
  if (!norm) return [];
  return norm
    .split(/\s+/)
    .filter((tok) => tok.length >= 2 && !STOP_WORDS.has(tok));
}

export function canonicalizeColor(raw: string | null | undefined): string | null {
  const norm = normalizeText(raw);
  if (!norm) return null;
  for (const [canonical, synonyms] of Object.entries(COLOR_SYNONYMS)) {
    if (synonyms.some((syn) => norm === syn || norm.includes(syn))) {
      return canonical;
    }
  }
  return norm.split(' ')[0] || null;
}

export function colorsClose(a: string | null, b: string | null): 'exact' | 'close' | 'conflict' | 'missing' {
  if (!a || !b) return 'missing';
  if (a === b) return 'exact';
  const closePairs: Array<[string, string]> = [
    ['blue', 'navy'],
    ['black', 'grey'],
    ['grey', 'silver'],
    ['brown', 'tan'],
    ['orange', 'red'],
    ['gold', 'yellow'],
  ];
  if (closePairs.some(([x, y]) => (a === x && b === y) || (a === y && b === x))) {
    return 'close';
  }
  return 'conflict';
}

export function detectCanonicalItemType(item: Pick<ItemReport, 'title' | 'description' | 'keywords' | 'category'>): string | null {
  const fields = [
    normalizeText(item.title),
    normalizeText((item.keywords || []).join(' ')),
    normalizeText(item.description),
  ];
  for (const text of fields) {
    if (!text) continue;
    for (const [canonical, synonyms] of Object.entries(ITEM_TYPE_SYNONYMS)) {
      for (const syn of synonyms) {
        const pattern = new RegExp(`(?:^|\\s|-)${syn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:$|\\s|-)`);
        if (pattern.test(text)) {
          return canonical;
        }
      }
    }
  }
  return null;
}

export function getLocationProximity(locA: CampusLocation | string, locB: CampusLocation | string): number {
  const a = normalizeText(locA);
  const b = normalizeText(locB);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const exactA = CAMPUS_LOCATIONS.find((l) => normalizeText(l) === a);
  const exactB = CAMPUS_LOCATIONS.find((l) => normalizeText(l) === b);
  if (exactA && exactB) {
    const scoreAB = LOCATION_PROXIMITY_CLUSTERS[exactA]?.[exactB];
    const scoreBA = LOCATION_PROXIMITY_CLUSTERS[exactB]?.[exactA];
    if (typeof scoreAB === 'number') return scoreAB;
    if (typeof scoreBA === 'number') return scoreBA;
  }
  return 0.2;
}

export function getMatchBand(score: number): MatchBand {
  if (score >= 85) return 'Strong Match';
  if (score >= 70) return 'Likely Match';
  if (score >= 50) return 'Possible Match';
  return 'Weak Match';
}

function parseTimestamp(dateStr: string, timeStr?: string): number | null {
  if (!dateStr) return null;
  const iso = `${dateStr}T${timeStr && /^\d{2}:\d{2}$/.test(timeStr) ? timeStr : '12:00'}:00`;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? null : ts;
}

function computeTokenOverlap(tokensA: string[], tokensB: string[]): { ratio: number; shared: string[] } {
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  if (setA.size === 0 || setB.size === 0) return { ratio: 0, shared: [] };
  const shared: string[] = [];
  for (const tok of setA) {
    if (setB.has(tok)) {
      shared.push(tok);
    } else {
      for (const other of setB) {
        if (tok.length >= 4 && other.length >= 4 && (tok.includes(other) || other.includes(tok))) {
          shared.push(tok);
          break;
        }
      }
    }
  }
  const uniqueShared = Array.from(new Set(shared));
  const denom = Math.min(setA.size, setB.size);
  return {
    ratio: denom > 0 ? Math.min(1, uniqueShared.length / denom) : 0,
    shared: uniqueShared,
  };
}

/**
 * Deterministic weighted similarity comparison between a LOST item and a FOUND item.
 *
 * Weights (100 points total):
 * - Item type: 25 pts
 * - Color: 15 pts
 * - Brand: 15 pts
 * - Unique physical features: 20 pts
 * - Location proximity: 15 pts
 * - Date and time: 10 pts
 *
 * NEVER accesses or leaks `privateVerification`.
 */
export function evaluateItemPair(lost: ItemReport, found: ItemReport): MatchRecord | null {
  // Rule 1: Only compare LOST with FOUND
  if (lost.type !== 'LOST' || found.type !== 'FOUND') return null;

  // Rule 2: Exclude RECOVERED items
  if (lost.status === 'RECOVERED' || found.status === 'RECOVERED') return null;

  // Rule 3: Date consistency (if found more than 14 days BEFORE it was reported lost, reject)
  const lostTs = parseTimestamp(lost.date, lost.time);
  const foundTs = parseTimestamp(found.date, found.time);
  if (lostTs !== null && foundTs !== null) {
    const diffDays = (foundTs - lostTs) / (1000 * 60 * 60 * 24);
    if (diffDays < -14) {
      return null;
    }
  }

  // Rule 4: Item Type (25 pts) — Reject incompatible item types!
  const lostType = detectCanonicalItemType(lost);
  const foundType = detectCanonicalItemType(found);
  let itemTypeEarned = 0;
  let itemTypeStatus: MatchAttributeRow['status'] = 'missing';
  let itemTypeNote = '';

  if (lostType && foundType) {
    if (lostType === foundType) {
      itemTypeEarned = 25;
      itemTypeStatus = 'match';
      itemTypeNote = `Both reports describe a ${lostType}.`;
    } else {
      // Incompatible concrete object types (e.g., wallet vs laptop)
      return null;
    }
  } else if (lost.category === found.category) {
    const titleOverlap = computeTokenOverlap(tokenize(lost.title), tokenize(found.title));
    if (titleOverlap.ratio >= 0.4) {
      itemTypeEarned = 18;
      itemTypeStatus = 'partial';
      itemTypeNote = `Same category (${lost.category}) with overlapping item terms.`;
    } else {
      return null;
    }
  } else {
    return null;
  }

  // 2. Color (15 pts)
  const lostColor = canonicalizeColor(lost.primaryColor);
  const foundColor = canonicalizeColor(found.primaryColor);
  const colorRelation = colorsClose(lostColor, foundColor);
  let colorEarned = 0;
  let colorStatus: MatchAttributeRow['status'] = 'missing';
  let colorNote = '';

  if (colorRelation === 'exact') {
    colorEarned = 15;
    colorStatus = 'match';
    colorNote = `Primary color matches (${lostColor}).`;
  } else if (colorRelation === 'close') {
    colorEarned = 9;
    colorStatus = 'partial';
    colorNote = `Similar color family (${lostColor} vs ${foundColor}).`;
  } else if (colorRelation === 'conflict') {
    colorEarned = 0;
    colorStatus = 'conflict';
    colorNote = `Colors differ (${lostColor} vs ${foundColor}).`;
  } else {
    colorEarned = 0;
    colorStatus = 'missing';
    colorNote = 'One or both reports omitted primary color.';
  }

  // 3. Brand (15 pts)
  const lostBrand = normalizeText(lost.brand);
  const foundBrand = normalizeText(found.brand);
  let brandEarned = 0;
  let brandStatus: MatchAttributeRow['status'] = 'missing';
  let brandNote = '';

  if (lostBrand && foundBrand) {
    if (lostBrand === foundBrand || lostBrand.includes(foundBrand) || foundBrand.includes(lostBrand)) {
      brandEarned = 15;
      brandStatus = 'match';
      brandNote = `Brand matches (${lost.brand}).`;
    } else {
      brandEarned = 0;
      brandStatus = 'conflict';
      brandNote = `Listed brands differ (${lost.brand} vs ${found.brand}).`;
    }
  } else {
    brandEarned = 0;
    brandStatus = 'missing';
    brandNote = 'Brand not listed on one or both reports.';
  }

  // 4. Unique Physical Features (20 pts)
  const lostFeatTokens = tokenize(
    `${lost.uniqueFeatures} ${lost.material} ${lost.visibleText} ${lost.secondaryColor} ${(lost.keywords || []).join(' ')}`
  );
  const foundFeatTokens = tokenize(
    `${found.uniqueFeatures} ${found.material} ${found.visibleText} ${found.secondaryColor} ${(found.keywords || []).join(' ')}`
  );
  const featOverlap = computeTokenOverlap(lostFeatTokens, foundFeatTokens);
  let featuresEarned = 0;
  let featuresStatus: MatchAttributeRow['status'] = 'missing';
  let featuresNote = '';

  if (lostFeatTokens.length === 0 || foundFeatTokens.length === 0) {
    featuresEarned = 0;
    featuresStatus = 'missing';
    featuresNote = 'Limited physical details available for comparison.';
  } else if (featOverlap.shared.length >= 2 || featOverlap.ratio >= 0.45) {
    featuresEarned = Math.min(20, Math.round(12 + featOverlap.ratio * 8));
    featuresStatus = 'match';
    featuresNote = `Shared details: ${featOverlap.shared.slice(0, 4).join(', ')}.`;
  } else if (featOverlap.shared.length === 1) {
    featuresEarned = 10;
    featuresStatus = 'partial';
    featuresNote = `Partial detail overlap (${featOverlap.shared[0]}).`;
  } else {
    featuresEarned = 0;
    featuresStatus = 'conflict';
    featuresNote = 'No overlapping physical feature keywords found.';
  }

  // 5. Location Proximity (15 pts)
  const proximity = getLocationProximity(lost.location, found.location);
  const locationEarned = Math.round(proximity * 15);
  let locationStatus: MatchAttributeRow['status'] = 'partial';
  let locationNote = '';

  if (proximity === 1) {
    locationStatus = 'match';
    locationNote = `Same campus location (${lost.location}).`;
  } else if (proximity >= 0.65) {
    locationStatus = 'partial';
    locationNote = `Nearby buildings (${lost.location} and ${found.location}).`;
  } else {
    locationStatus = 'conflict';
    locationNote = `Distant zones (${lost.location} vs ${found.location}).`;
  }

  // 6. Date & Time (10 pts)
  let dateEarned = 0;
  let dateStatus: MatchAttributeRow['status'] = 'missing';
  let dateNote = '';

  if (lostTs !== null && foundTs !== null) {
    const diffHours = Math.abs(foundTs - lostTs) / (1000 * 60 * 60);
    const isFoundAfterOrSameDay = foundTs >= lostTs - 12 * 60 * 60 * 1000;
    if (isFoundAfterOrSameDay && diffHours <= 24) {
      dateEarned = 10;
      dateStatus = 'match';
      dateNote = 'Found within 24 hours of reported loss.';
    } else if (isFoundAfterOrSameDay && diffHours <= 72) {
      dateEarned = 8;
      dateStatus = 'match';
      dateNote = 'Found within 3 days of reported loss.';
    } else if (diffHours <= 7 * 24) {
      dateEarned = 5;
      dateStatus = 'partial';
      dateNote = 'Reported within the same week.';
    } else {
      dateEarned = 2;
      dateStatus = 'conflict';
      dateNote = 'More than a week between report dates.';
    }
  } else {
    dateNote = 'Date/time missing on one report.';
  }

  let totalScore = itemTypeEarned + colorEarned + brandEarned + featuresEarned + locationEarned + dateEarned;
  totalScore = Math.max(0, Math.min(100, Math.round(totalScore)));

  const breakdown: MatchAttributeRow[] = [
    {
      key: 'itemType',
      label: 'Item Type',
      weight: 25,
      earned: itemTypeEarned,
      status: itemTypeStatus,
      lostValue: lostType || lost.category,
      foundValue: foundType || found.category,
      note: itemTypeNote,
    },
    {
      key: 'color',
      label: 'Primary Color',
      weight: 15,
      earned: colorEarned,
      status: colorStatus,
      lostValue: lost.primaryColor || 'Not specified',
      foundValue: found.primaryColor || 'Not specified',
      note: colorNote,
    },
    {
      key: 'brand',
      label: 'Brand',
      weight: 15,
      earned: brandEarned,
      status: brandStatus,
      lostValue: lost.brand || 'Not specified',
      foundValue: found.brand || 'Not specified',
      note: brandNote,
    },
    {
      key: 'features',
      label: 'Unique Features',
      weight: 20,
      earned: featuresEarned,
      status: featuresStatus,
      lostValue: lost.uniqueFeatures || lost.material || 'Not specified',
      foundValue: found.uniqueFeatures || found.material || 'Not specified',
      note: featuresNote,
    },
    {
      key: 'location',
      label: 'Location Proximity',
      weight: 15,
      earned: locationEarned,
      status: locationStatus,
      lostValue: lost.location,
      foundValue: found.location,
      note: locationNote,
    },
    {
      key: 'dateTime',
      label: 'Date & Time',
      weight: 10,
      earned: dateEarned,
      status: dateStatus,
      lostValue: `${lost.date} ${lost.time || ''}`.trim(),
      foundValue: `${found.date} ${found.time || ''}`.trim(),
      note: dateNote,
    },
  ];

  // Require matching item type AND supporting evidence before classifying as Strong Match
  const supportingMatches = breakdown.filter(
    (row) => row.key !== 'itemType' && (row.status === 'match' || row.status === 'partial') && row.earned >= 8
  ).length;

  if (totalScore >= 85 && (itemTypeStatus !== 'match' || supportingMatches < 2)) {
    totalScore = 82;
  }

  const matchingAttributes = breakdown
    .filter((row) => row.status === 'match')
    .map((row) => row.label);
  const conflictingAttributes = breakdown
    .filter((row) => row.status === 'conflict')
    .map((row) => row.label);

  const explanationParts: string[] = [];
  if (matchingAttributes.length > 0) {
    explanationParts.push(`Matches on ${matchingAttributes.join(', ').toLowerCase()}.`);
  }
  const partials = breakdown.filter((r) => r.status === 'partial').map((r) => r.label.toLowerCase());
  if (partials.length > 0) {
    explanationParts.push(`Partial alignment on ${partials.join(', ')}.`);
  }
  if (conflictingAttributes.length > 0) {
    explanationParts.push(`Differs on ${conflictingAttributes.join(', ').toLowerCase()}.`);
  }
  if (explanationParts.length === 0) {
    explanationParts.push('Limited overlapping attributes available; review photographs manually.');
  }

  return {
    id: `${lost.id}__${found.id}`,
    lostItemId: lost.id,
    foundItemId: found.id,
    similarityScore: totalScore,
    band: getMatchBand(totalScore),
    breakdown,
    matchingAttributes,
    conflictingAttributes,
    explanation: explanationParts.join(' '),
    dismissed: false,
    calculatedAt: new Date().toISOString(),
  };
}

/**
 * Computes top N matching opposite-type reports for a single item.
 */
export function computeTopMatchesForItem(
  target: ItemReport,
  allItems: ItemReport[],
  limit = 5
): MatchRecord[] {
  if (target.status === 'RECOVERED') return [];
  const results: MatchRecord[] = [];
  for (const candidate of allItems) {
    if (candidate.id === target.id) continue;
    const pair = target.type === 'LOST'
      ? evaluateItemPair(target, candidate)
      : evaluateItemPair(candidate, target);
    if (pair && pair.similarityScore >= 25) {
      results.push(pair);
    }
  }
  return results
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, limit);
}

/**
 * Recomputes top 5 matches per active LOST item across all active FOUND items.
 * Preserves previously dismissed match IDs.
 */
export function computeAllMatches(
  allItems: ItemReport[],
  dismissedIds: Set<string> = new Set()
): MatchRecord[] {
  const activeLost = allItems.filter((i) => i.type === 'LOST' && i.status !== 'RECOVERED');
  const activeFound = allItems.filter((i) => i.type === 'FOUND' && i.status !== 'RECOVERED');

  const allMatches: MatchRecord[] = [];
  for (const lost of activeLost) {
    const candidates: MatchRecord[] = [];
    for (const found of activeFound) {
      const match = evaluateItemPair(lost, found);
      if (match && match.similarityScore >= 30) {
        match.dismissed = dismissedIds.has(match.id);
        candidates.push(match);
      }
    }
    candidates.sort((a, b) => b.similarityScore - a.similarityScore);
    allMatches.push(...candidates.slice(0, 5));
  }

  return allMatches.sort((a, b) => b.similarityScore - a.similarityScore);
}
