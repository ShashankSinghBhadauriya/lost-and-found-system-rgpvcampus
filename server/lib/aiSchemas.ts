import { z } from 'zod';

export const extractedAttributesSchema = z.object({
  item_name: z.string().trim().max(120).nullable(),
  category: z.string().trim().max(60).nullable(),
  brand: z.string().trim().max(80).nullable(),
  primary_color: z.string().trim().max(40).nullable(),
  secondary_color: z.string().trim().max(40).nullable(),
  material: z.string().trim().max(60).nullable(),
  visible_text: z.string().trim().max(240).nullable(),
  unique_features: z.string().trim().max(320).nullable(),
  keywords: z.array(z.string().trim().max(40)).max(20).default([]),
});

export type ExtractedAttributesDTO = z.infer<typeof extractedAttributesSchema>;

export const descriptionExtractionSchema = extractedAttributesSchema.extend({
  report_type: z.enum(['LOST', 'FOUND']).nullable().optional(),
  location: z.string().trim().max(80).nullable().optional(),
  date: z.string().trim().max(30).nullable().optional(),
  time: z.string().trim().max(20).nullable().optional(),
  summary: z.string().trim().max(400).nullable().optional(),
});

export type DescriptionExtractionDTO = z.infer<typeof descriptionExtractionSchema>;

export const smartSearchSchema = z.object({
  keywords: z.array(z.string().trim().max(40)).max(15).default([]),
  category: z.string().trim().max(60).nullable().default(null),
  location: z.string().trim().max(80).nullable().default(null),
  color: z.string().trim().max(40).nullable().default(null),
  brand: z.string().trim().max(80).nullable().default(null),
  type: z.enum(['LOST', 'FOUND']).nullable().default(null),
  status: z.enum(['ACTIVE', 'CLAIMED', 'RECOVERED']).nullable().default(null),
  date_from: z.string().trim().max(20).nullable().default(null),
  date_to: z.string().trim().max(20).nullable().default(null),
  normalized_query: z.string().trim().max(160).nullable().default(null),
});

export type SmartSearchDTO = z.infer<typeof smartSearchSchema>;

export const claimVerificationSchema = z.object({
  verdict: z.enum(['consistent', 'inconsistent', 'manual_review']),
  confidence_note: z.string().trim().max(120),
  explanation: z.string().trim().max(500),
  matched_clues: z.array(z.string().trim().max(120)).max(8).default([]),
  mismatched_clues: z.array(z.string().trim().max(120)).max(8).default([]),
});

export type ClaimVerificationDTO = z.infer<typeof claimVerificationSchema>;

// Request body validation schemas
export const analyzeImageRequestSchema = z.object({
  imageBase64: z
    .string()
    .min(20, 'Image data is required.')
    .max(4_500_000, 'Compressed image is too large. Please upload a smaller image.'),
  mimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp'])
    .default('image/jpeg'),
});

export const extractDescriptionRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(4, 'Please describe the item in at least a few words.')
    .max(1500, 'Description is too long.'),
  hintType: z.enum(['LOST', 'FOUND']).optional(),
});

export const smartSearchRequestSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, 'Enter a search phrase.')
    .max(300, 'Search phrase is too long.'),
});

export const verifyClaimRequestSchema = z.object({
  itemTitle: z.string().trim().min(1).max(160),
  privateVerification: z.string().trim().min(2).max(600),
  claimantAnswer: z.string().trim().min(2).max(800),
});
