import type { ItemCategory, CampusLocation } from './constants.ts';

export type ReportType = 'LOST' | 'FOUND';
export type ItemStatus = 'ACTIVE' | 'CLAIMED' | 'RECOVERED';
export type ClaimStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RECOVERED';
export type VerificationVerdict = 'consistent' | 'inconsistent' | 'manual_review';
export type MatchBand = 'Strong Match' | 'Likely Match' | 'Possible Match' | 'Weak Match';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  enrollmentNo: string;
  branch: string;
  semester: string;
  initials: string;
  avatarColor: string;
  photoUrl?: string | null;
  isGoogleAccount?: boolean;
}

export interface ExtractedAttributes {
  item_name: string | null;
  category: string | null;
  brand: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  material: string | null;
  visible_text: string | null;
  unique_features: string | null;
  keywords: string[];
}

export interface AiCallMeta {
  source: 'live' | 'offline-demo' | 'manual';
  provider?: 'gemini' | 'groq' | 'local';
  model?: string;
  notice?: string;
}

export interface ItemReport {
  id: string;
  code: string;
  type: ReportType;
  status: ItemStatus;
  title: string;
  description: string;
  category: ItemCategory;
  brand: string;
  primaryColor: string;
  secondaryColor: string;
  material: string;
  visibleText: string;
  uniqueFeatures: string;
  keywords: string[];
  location: CampusLocation;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  custody?: string; // Only for FOUND items
  /**
   * Private verification note stored by finder.
   * NEVER rendered in public cards, search results, or match explanations.
   */
  privateVerification?: string;
  verificationPrompt?: string;
  imageUrl: string | null;
  imageBlob?: Blob | null;
  imageMimeType?: string | null;
  reporterId: string;
  aiMeta?: AiCallMeta;
  createdAt: string;
  updatedAt: string;
}

export interface MatchAttributeRow {
  key: 'itemType' | 'color' | 'brand' | 'features' | 'location' | 'dateTime';
  label: string;
  weight: number;
  earned: number;
  status: 'match' | 'partial' | 'conflict' | 'missing';
  lostValue: string;
  foundValue: string;
  note: string;
}

export interface MatchRecord {
  id: string;
  lostItemId: string;
  foundItemId: string;
  similarityScore: number; // 0..100
  band: MatchBand;
  breakdown: MatchAttributeRow[];
  matchingAttributes: string[];
  conflictingAttributes: string[];
  explanation: string;
  dismissed: boolean;
  calculatedAt: string;
}

export interface ClaimRecord {
  id: string;
  itemId: string;
  lostItemId?: string | null;
  claimantId: string;
  finderId: string;
  claimantAnswer: string;
  contactNote: string;
  verdict: VerificationVerdict;
  verdictSource: 'live' | 'offline-demo';
  verdictExplanation: string;
  matchedClues: string[];
  mismatchedClues: string[];
  status: ClaimStatus;
  finderNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  link: string;
  read: boolean;
  createdAt: string;
}

export interface SmartSearchFilters {
  keywords: string[];
  category: string | null;
  location: string | null;
  color: string | null;
  brand: string | null;
  type: ReportType | null;
  status: ItemStatus | null;
  date_from: string | null;
  date_to: string | null;
  normalized_query: string | null;
}
