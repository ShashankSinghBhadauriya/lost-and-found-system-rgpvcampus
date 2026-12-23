import { CAMPUS_LOCATIONS, ITEM_COLORS } from './constants.ts';
import type { ExtractedAttributes, SmartSearchFilters, VerificationVerdict } from './types.ts';
import { normalizeText, tokenize } from './matchingEngine.ts';

/**
 * Clearly labeled OFFLINE DEMO MODE fallbacks.
 * Used ONLY when server-side GEMINI_API_KEY / GROQ_API_KEY are missing or unreachable.
 * Always transparently tagged in the UI as "Offline Sample AI" / "Local Heuristic".
 */

const CATEGORY_PATTERNS: Array<{ category: string; terms: string[]; defaultName: string }> = [
  { category: 'Electronics', terms: ['headphone', 'headphones', 'headset', 'sony', 'xm4'], defaultName: 'Over-Ear Wireless Headphones' },
  { category: 'Electronics', terms: ['earbud', 'earbuds', 'earphone', 'airpods', 'jbl tune', 'pods'], defaultName: 'Wireless Earbuds' },
  { category: 'Electronics', terms: ['laptop', 'dell', 'macbook', 'hp pav', 'notebook pc'], defaultName: 'Laptop' },
  { category: 'Electronics', terms: ['charger', 'adapter', 'power brick'], defaultName: 'Laptop Charger' },
  { category: 'Electronics', terms: ['power bank', 'powerbank'], defaultName: 'Portable Power Bank' },
  { category: 'Electronics', terms: ['phone', 'smartphone', 'mobile', 'samsung', 'iphone'], defaultName: 'Smartphone' },
  { category: 'Electronics', terms: ['speaker', 'boombox'], defaultName: 'Bluetooth Speaker' },
  { category: 'Electronics', terms: ['usb', 'pendrive', 'pen drive', 'flash drive'], defaultName: 'USB Flash Drive' },
  { category: 'Wallets & IDs', terms: ['wallet', 'batua', 'purse', 'bifold'], defaultName: 'Leather Wallet' },
  { category: 'Wallets & IDs', terms: ['id card', 'lanyard', 'identity card', 'college id'], defaultName: 'College ID Card & Lanyard' },
  { category: 'Bottles', terms: ['bottle', 'flask', 'hydro', 'paani'], defaultName: 'Insulated Water Bottle' },
  { category: 'Bags', terms: ['backpack', 'bag', 'rucksack', 'basta'], defaultName: 'Campus Backpack' },
  { category: 'Keys', terms: ['key', 'keys', 'chabi', 'chabiyan', 'keychain'], defaultName: 'Set of Keys' },
  { category: 'Books & Stationery', terms: ['calculator', 'casio', 'fx-991ex', 'calc'], defaultName: 'Scientific Calculator' },
  { category: 'Books & Stationery', terms: ['notebook', 'register', 'copy', 'geometry', 'compass'], defaultName: 'Notebook & Drafting Set' },
  { category: 'Accessories', terms: ['chashma', 'glasses', 'spectacles', 'eyeglasses'], defaultName: 'Reading Spectacles' },
  { category: 'Accessories', terms: ['watch', 'ghadi', 'wristwatch', 'chronograph'], defaultName: 'Wristwatch' },
  { category: 'Accessories', terms: ['umbrella', 'chhata'], defaultName: 'Folding Umbrella' },
  { category: 'Clothing & Footwear', terms: ['jacket', 'hoodie', 'fleece'], defaultName: 'Hooded Jacket' },
  { category: 'Clothing & Footwear', terms: ['shoes', 'sneakers', 'joota'], defaultName: 'Sports Running Shoes' },
];

const KNOWN_BRANDS = [
  'Sony', 'Dell', 'HP', 'Hydro Flask', 'Wildhorn', 'Herschel', 'Casio', 'JBL',
  'Yale', 'Titan', 'SanDisk', 'Totes', 'Fossil', 'Faber-Castell', 'Classmate',
  'Samsung', 'Apple', 'Nike', 'New Balance', 'Anker', 'Mi', 'Boat', 'Realme',
];

const HINGLISH_COLORS: Record<string, string> = {
  kala: 'black',
  kali: 'black',
  neela: 'blue',
  neeli: 'blue',
  safed: 'white',
  lal: 'red',
  hara: 'green',
  hari: 'green',
  bhura: 'brown',
  peela: 'yellow',
  narangi: 'orange',
};

const LOCATION_KEYWORDS: Array<{ match: string[]; location: (typeof CAMPUS_LOCATIONS)[number] }> = [
  { match: ['library', 'reading'], location: 'Central Library' },
  { match: ['canteen', 'cafeteria', 'food court', 'mess'], location: 'Canteen & Food Court' },
  { match: ['computer lab', 'os lab', 'pc lab', 'systems lab'], location: 'Computer Lab' },
  { match: ['cs/it', 'cse', 'it block', 'cs block'], location: 'CS/IT Block' },
  { match: ['ec block', 'electronics'], location: 'EC Block' },
  { match: ['mechanical', 'mech block', 'drafting'], location: 'Mechanical Block' },
  { match: ['auditorium', 'audi'], location: 'Main Auditorium' },
  { match: ['sports', 'ground', 'court', 'bleachers'], location: 'Sports Complex' },
  { match: ['admin', 'office', 'student affairs'], location: 'Admin Block' },
  { match: ['main gate', 'gate', 'security'], location: 'Main Gate' },
  { match: ['parking', 'scooter', 'bike'], location: 'Parking Area' },
  { match: ['boys hostel', 'hostel b', 'hostel'], location: 'Boys Hostel' },
  { match: ['girls hostel'], location: 'Girls Hostel' },
  { match: ['seminar'], location: 'Seminar Hall' },
];

export function offlineExtractDescription(description: string) {
  const norm = normalizeText(description);
  const today = new Date();
  let date = today.toISOString().slice(0, 10);
  if (norm.includes('yesterday') || norm.includes('kal')) {
    const y = new Date(today);
    y.setDate(today.getDate() - 1);
    date = y.toISOString().slice(0, 10);
  }

  let time = '14:00';
  if (norm.includes('morning') || norm.includes('subah')) time = '09:30';
  else if (norm.includes('evening') || norm.includes('shaam')) time = '17:30';
  else if (norm.includes('night') || norm.includes('raat')) time = '20:30';

  let category: string | null = null;
  let item_name: string | null = null;
  for (const entry of CATEGORY_PATTERNS) {
    if (entry.terms.some((t) => norm.includes(t))) {
      category = entry.category;
      item_name = entry.defaultName;
      break;
    }
  }

  let primary_color: string | null = null;
  for (const c of ITEM_COLORS) {
    if (norm.includes(c)) {
      primary_color = c;
      break;
    }
  }
  if (!primary_color) {
    for (const [hindi, eng] of Object.entries(HINGLISH_COLORS)) {
      if (norm.includes(hindi)) {
        primary_color = eng;
        break;
      }
    }
  }

  let brand: string | null = null;
  for (const b of KNOWN_BRANDS) {
    if (norm.includes(b.toLowerCase())) {
      brand = b;
      break;
    }
  }

  let location: string | null = null;
  for (const entry of LOCATION_KEYWORDS) {
    if (entry.match.some((m) => norm.includes(m))) {
      location = entry.location;
      break;
    }
  }

  const report_type: 'LOST' | 'FOUND' | null =
    norm.includes('found') || norm.includes('mila') || norm.includes('mili')
      ? 'FOUND'
      : norm.includes('lost') || norm.includes('kho') || norm.includes('gum')
        ? 'LOST'
        : null;

  return {
    item_name: brand && item_name ? `${brand} ${item_name}` : item_name,
    category,
    brand,
    primary_color,
    secondary_color: null,
    material: norm.includes('leather') ? 'leather' : norm.includes('steel') || norm.includes('metal') ? 'metal' : norm.includes('canvas') ? 'canvas' : null,
    visible_text: null,
    unique_features: description.length >= 16 ? description.slice(0, 140) : null,
    keywords: tokenize(description).slice(0, 8),
    report_type,
    location,
    date,
    time,
    summary: description,
  };
}

export function offlineAnalyzeImageSample(filename?: string): ExtractedAttributes {
  const hint = normalizeText(filename || '');
  const inferred = offlineExtractDescription(hint);
  return {
    item_name: inferred.item_name || 'Campus Belonging (Sample)',
    category: inferred.category || 'Electronics',
    brand: inferred.brand,
    primary_color: inferred.primary_color || 'black',
    secondary_color: null,
    material: inferred.material,
    visible_text: null,
    unique_features: null,
    keywords: inferred.keywords.length > 0 ? inferred.keywords : ['campus', 'item'],
  };
}

export function offlineSmartSearch(query: string): SmartSearchFilters {
  const parsed = offlineExtractDescription(query);
  const norm = normalizeText(query);
  return {
    keywords: tokenize(query).slice(0, 8),
    category: parsed.category,
    location: parsed.location,
    color: parsed.primary_color,
    brand: parsed.brand,
    type: parsed.report_type,
    status: norm.includes('recovered') || norm.includes('returned') ? 'RECOVERED' : null,
    date_from: null,
    date_to: null,
    normalized_query: query.trim(),
  };
}

export function offlineVerifyClaim(
  privateVerification: string,
  claimantAnswer: string
): {
  verdict: VerificationVerdict;
  confidence_note: string;
  explanation: string;
  matched_clues: string[];
  mismatched_clues: string[];
} {
  const privateTokens = tokenize(privateVerification);
  const answerTokens = tokenize(claimantAnswer);
  if (privateTokens.length === 0 || answerTokens.length === 0) {
    return {
      verdict: 'manual_review',
      confidence_note: 'Offline demo heuristic check',
      explanation: 'Insufficient identifying keywords to compare automatically. Please review manually before approving.',
      matched_clues: [],
      mismatched_clues: [],
    };
  }

  const matched = answerTokens.filter((t) =>
    privateTokens.some((p) => p === t || (p.length >= 4 && t.length >= 4 && (p.includes(t) || t.includes(p))))
  );
  const uniqueMatched = Array.from(new Set(matched));
  const ratio = uniqueMatched.length / Math.max(1, Math.min(privateTokens.length, 4));

  if (uniqueMatched.length >= 2 || ratio >= 0.5) {
    return {
      verdict: 'consistent',
      confidence_note: 'Offline demo comparison — high clue overlap',
      explanation: 'The claimant mentioned multiple identifying clues that align with the stored private note. Confirm in person with College ID before approving.',
      matched_clues: [`${uniqueMatched.length} verifying details aligned`],
      mismatched_clues: [],
    };
  }
  if (uniqueMatched.length === 1) {
    return {
      verdict: 'manual_review',
      confidence_note: 'Offline demo comparison — partial overlap',
      explanation: 'Only partial detail alignment was detected. Review the claimant answer manually or ask a follow-up question.',
      matched_clues: ['1 verifying detail aligned'],
      mismatched_clues: [],
    };
  }
  return {
    verdict: 'inconsistent',
    confidence_note: 'Offline demo comparison — low clue overlap',
    explanation: 'The submitted description did not match the key private details recorded by the finder. Reject or request clearer proof.',
    matched_clues: [],
    mismatched_clues: ['Key verifying clues did not align'],
  };
}
