# Campus Lost & Found System

A full-stack college web application enabling students, campus staff, and university administrators to report lost and found belongings, search and filter campus records, submit verifiable ownership claims, communicate safely without exposing personal contact details, and manage verified item handovers.

---

## Key Features

- **Role-Based Access Control (RBAC)**: Distinct `STUDENT`, `STAFF`, and `ADMIN` roles enforced on both backend API middleware and frontend route guards. Self-registration is strictly restricted to `STUDENT` and `STAFF`.
- **Session-Based Authentication**: Cryptographically salted `scrypt` password hashing (`timingSafeEqual` verification), database-backed opaque session tokens (`SHA-256` hashed in SQLite), `HttpOnly` secure cookies + Bearer support, and CSRF protection on mutations.
- **Lost & Found Reporting**: Validated forms with unique tracking IDs (`LST-YYYY-NNNN` / `FND-YYYY-NNNN`), category/location taxonomies, and modular local image uploads (`JPEG`, `PNG`, `WebP`, max 5 MB, verified by magic bytes).
- **Database-Backed Search & Filtering**: Filter by type (`LOST`/`FOUND`), category, campus building, status, date range, and keyword search across title, description, brand, color, location, and item code, plus sorting (`Newest`, `Oldest`, `Recently Updated`) and pagination.
- **Ownership Claim Verification Workflow**: Submit claims on Found items with reason, private identifying details, and proof. Blocks self-claims and duplicate claims. Finders and admins can **Approve**, **Reject**, or **Mark as Returned**, automatically updating item statuses, logging system activity, and sending internal notifications.
- **Safe Campus Messaging**: Contact reporters directly on the platform without publicly exposing personal email addresses or phone numbers.
- **User & Admin Dashboards**: Dedicated dashboards with live statistics, moderation tables, user suspension/deletion, report approval/rejection, and audit activity logs.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons
- **Backend**: Express + TypeScript REST API (`server.ts` + modular `server/routes/*`)
- **Database & ORM**: Prisma ORM with SQLite (`file:./dev.db`) structured for zero-friction migration to PostgreSQL
- **Validation**: Zod (shared client & server schemas in `src/lib/validation.ts`)
- **File Uploads**: Multer + magic-byte inspection + modular `StorageProvider` abstraction (`server/lib/storage.ts`)

---

## Folder Structure

```text
├── prisma/
│   ├── schema.prisma         # PostgreSQL-compatible Prisma schema (7 models)
│   └── seed.ts               # Idempotent seed script (8 users, 32 items, 9 claims, notifications)
├── public/
│   └── uploads/              # Local uploaded item images (gitignored)
├── server/
│   ├── lib/
│   │   ├── auth.ts           # scrypt hashing, DB sessions, CSRF guard, RBAC middleware
│   │   ├── errors.ts         # Centralized safe error mapping
│   │   ├── prisma.ts         # PrismaClient singleton
│   │   └── storage.ts        # Modular StorageProvider (LocalDiskStorageProvider)
│   └── routes/
│       ├── admin.ts          # Admin-only overview, users, reports, claims, activity logs
│       ├── auth.ts           # Register, login, logout, session me, profile update
│       ├── claims.ts         # Claim submission & Approve/Reject/Mark Returned workflow
│       ├── items.ts          # Public stats, DB search/filter/sort, CRUD, user dashboard
│       ├── messages.ts       # Safe platform messaging
│       ├── notifications.ts  # Unread counts & mark-read routes
│       └── uploads.ts        # Authenticated image upload endpoint
├── src/
│   ├── components/           # Navbar, Footer, ItemCard, ItemForm, ItemMedia, ConfirmDialog, ProtectedRoute
│   ├── context/              # AuthContext, ToastContext
│   ├── lib/                  # constants.ts, validation.ts, validation.test.ts, api.ts, types.ts
│   └── pages/                # Home, Browse, ItemDetail, Report, Login, Register, Dashboard, Admin, Notifications, Profile, DemoGuide, NotFound
├── server.ts                 # Full-stack Express entry point (port 3000)
├── .env.example              # Environment variable template
└── README.md
```

---

## Database Schema Overview

- **User**: `id`, `name`, `email` (unique), `passwordHash`, `collegeId` (unique), `role`, `department`, `phone`, `profileImage`, `isSuspended`, timestamps
- **Session**: `id`, `tokenHash` (unique), `userId`, `expiresAt`, `createdAt`
- **Item**: `id`, `itemCode` (unique), `title`, `description`, `category`, `color`, `brand`, `location`, `date`, `status`, `type`, `imageUrl`, `additionalInfo`, `reportedById`, timestamps
- **Claim**: `id`, `itemId`, `claimantId`, `reason`, `identifyingInfo`, `proof`, `status`, `reviewNote`, `reviewedById`, timestamps (`@@unique([itemId, claimantId])`)
- **Message**: `id`, `itemId`, `senderId`, `recipientId`, `body`, `read`, `createdAt`
- **Notification**: `id`, `userId`, `title`, `message`, `link`, `read`, `createdAt`
- **ActivityLog**: `id`, `actorId`, `action`, `targetType`, `targetId`, `details`, `createdAt`

---

## Local Installation & Database Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Default `.env` uses SQLite:
```env
DATABASE_URL="file:./dev.db"
PORT="3000"
UPLOAD_PROVIDER="local"
```

### 3. Generate Prisma Client, Run Migrations, and Seed Data
```bash
npx prisma generate
npx prisma migrate dev --name init
npx prisma db seed
```

Optional: Inspect the database visually with Prisma Studio:
```bash
npx prisma studio
```

### 4. Run Locally
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Unit Tests & Build for Production
```bash
npx tsx --test src/lib/validation.test.ts
npm run lint
npm run build
NODE_ENV=production npm start
```

---

## Seeded Demo Accounts (DEMO ONLY)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **ADMIN** | Dr. Arvind Mehta | `admin@campus.com` | `Admin@123` |
| **STUDENT** | Aarav Sharma (`CS2024-108`) | `student@campus.com` | `Student@123` |
| **STAFF** | Priya Nair (`STF-204`) | `staff@campus.com` | `Staff@123` |

Additional seeded student & staff accounts (`ananya.verma@campus.com`, `rohan.kapoor@campus.com`, `meera.iyer@campus.com`, `kabir.singh@campus.com`, `sneha.patel@campus.com`) use `Student@123` / `Staff@123`.

Visit `/demo-guide` in the running application for a guided Student + Admin evaluation walkthrough.

---

## Migrating from SQLite to PostgreSQL for Production

The Prisma schema is intentionally written using PostgreSQL-compatible types, constraints, and indexes.

1. Update `prisma/schema.prisma`:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
2. Set `DATABASE_URL` in your hosting environment to your managed PostgreSQL connection string (e.g., Neon, Render, Railway, or Supabase):
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/campus_lost_found?sslmode=require"
   ```
3. Generate the client and deploy migrations:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
4. *(Optional)* Implement a cloud `StorageProvider` (Cloudinary or AWS S3) in `server/lib/storage.ts` so uploaded images persist across ephemeral container deployments.

### Supported Deployment Targets
- **Render + Render PostgreSQL** (Node web service running `npm run build` and `NODE_ENV=production npm start`)
- **Railway + Railway PostgreSQL**
- **Vercel / Cloud Run + Neon PostgreSQL**

---

## Future Scalability Roadmap

- Institutional SSO / college email domain verification (Google Workspace / Microsoft Entra ID)
- Printable QR codes on item intake slips for physical campus Lost & Found desks
- Automated lost-to-found item matching suggestions and duplicate report detection
- Transactional email, web push, and WhatsApp status notifications
- Cloud object storage adapter (Cloudinary / S3)
- Multi-campus tenant isolation and semester analytics reporting
