import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';

function resolveDefaultSqliteUrl(): string {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0) {
    return process.env.DATABASE_URL.trim();
  }

  const localPrismaDir = path.resolve(process.cwd(), 'prisma');
  const localDbPath = path.join(localPrismaDir, 'dev.db');

  try {
    fs.mkdirSync(localPrismaDir, { recursive: true });
    fs.accessSync(localPrismaDir, fs.constants.W_OK);
    if (fs.existsSync(localDbPath)) {
      fs.accessSync(localDbPath, fs.constants.W_OK);
    }
    return `file:${localDbPath}`;
  } catch {
    // Fallback to OS temp directory if the deployment container filesystem is read-only
    const tmpDbPath = path.join(os.tmpdir(), 'campus-lost-found.db');
    return `file:${tmpDbPath}`;
  }
}

export const RESOLVED_DATABASE_URL = resolveDefaultSqliteUrl();

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: RESOLVED_DATABASE_URL,
      },
    },
    log: process.env.APP_MODE === 'dev' ? ['error', 'warn'] : ['error'],
  });

if (process.env.APP_MODE === 'dev') {
  globalForPrisma.prisma = prisma;
}

const SQLITE_BOOTSTRAP_STATEMENTS: readonly string[] = [
  'PRAGMA foreign_keys = ON;',
  `CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'STUDENT',
    "department" TEXT NOT NULL DEFAULT 'General Studies',
    "phone" TEXT,
    "profileImage" TEXT,
    "isSuspended" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  );`,
  `CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE TABLE IF NOT EXISTS "Item" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "itemCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "brand" TEXT NOT NULL DEFAULT '',
    "location" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "type" TEXT NOT NULL,
    "imageUrl" TEXT,
    "additionalInfo" TEXT NOT NULL DEFAULT '',
    "reportedById" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Item_reportedById_fkey" FOREIGN KEY ("reportedById") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE TABLE IF NOT EXISTS "Claim" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "itemId" TEXT NOT NULL,
    "claimantId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "identifyingInfo" TEXT NOT NULL,
    "proof" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Claim_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Claim_claimantId_fkey" FOREIGN KEY ("claimantId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Claim_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  );`,
  `CREATE TABLE IF NOT EXISTS "Message" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "itemId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "Item" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Message_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE TABLE IF NOT EXISTS "Notification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "link" TEXT,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  );`,
  `CREATE TABLE IF NOT EXISTS "ActivityLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ActivityLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  );`,
  'CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "User_collegeId_key" ON "User"("collegeId");',
  'CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role");',
  'CREATE INDEX IF NOT EXISTS "User_isSuspended_idx" ON "User"("isSuspended");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "Session_tokenHash_key" ON "Session"("tokenHash");',
  'CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId");',
  'CREATE INDEX IF NOT EXISTS "Session_expiresAt_idx" ON "Session"("expiresAt");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "Item_itemCode_key" ON "Item"("itemCode");',
  'CREATE INDEX IF NOT EXISTS "Item_type_status_idx" ON "Item"("type", "status");',
  'CREATE INDEX IF NOT EXISTS "Item_category_idx" ON "Item"("category");',
  'CREATE INDEX IF NOT EXISTS "Item_location_idx" ON "Item"("location");',
  'CREATE INDEX IF NOT EXISTS "Item_date_idx" ON "Item"("date");',
  'CREATE INDEX IF NOT EXISTS "Item_reportedById_idx" ON "Item"("reportedById");',
  'CREATE INDEX IF NOT EXISTS "Item_createdAt_idx" ON "Item"("createdAt");',
  'CREATE INDEX IF NOT EXISTS "Claim_status_idx" ON "Claim"("status");',
  'CREATE INDEX IF NOT EXISTS "Claim_claimantId_idx" ON "Claim"("claimantId");',
  'CREATE INDEX IF NOT EXISTS "Claim_itemId_idx" ON "Claim"("itemId");',
  'CREATE UNIQUE INDEX IF NOT EXISTS "Claim_itemId_claimantId_key" ON "Claim"("itemId", "claimantId");',
  'CREATE INDEX IF NOT EXISTS "Message_itemId_idx" ON "Message"("itemId");',
  'CREATE INDEX IF NOT EXISTS "Message_senderId_idx" ON "Message"("senderId");',
  'CREATE INDEX IF NOT EXISTS "Message_recipientId_read_idx" ON "Message"("recipientId", "read");',
  'CREATE INDEX IF NOT EXISTS "Notification_userId_read_idx" ON "Notification"("userId", "read");',
  'CREATE INDEX IF NOT EXISTS "Notification_createdAt_idx" ON "Notification"("createdAt");',
  'CREATE INDEX IF NOT EXISTS "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");',
  'CREATE INDEX IF NOT EXISTS "ActivityLog_targetType_idx" ON "ActivityLog"("targetType");',
];

/**
 * Ensures all SQLite tables and indexes exist on cold starts with zero env vars
 * or manual migration steps required.
 */
export async function ensureDatabaseSchema(client: PrismaClient = prisma): Promise<void> {
  if (!RESOLVED_DATABASE_URL.startsWith('file:')) {
    return;
  }
  for (const statement of SQLITE_BOOTSTRAP_STATEMENTS) {
    await client.$executeRawUnsafe(statement);
  }
}
