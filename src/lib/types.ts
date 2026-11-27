import type {
  CampusLocation,
  ClaimStatus,
  ItemCategory,
  ItemStatus,
  ItemType,
  UserRole,
} from './constants';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  collegeId: string;
  role: UserRole;
  department: string;
  phone: string | null;
  profileImage: string | null;
  isSuspended: boolean;
  createdAt: string;
  _count?: {
    items: number;
    claims: number;
  };
}

export interface PublicReporter {
  id: string;
  name: string;
  role: UserRole;
  department: string;
  profileImage: string | null;
}

export interface ItemRecord {
  id: string;
  itemCode: string;
  title: string;
  description: string;
  category: ItemCategory;
  color: string;
  brand: string;
  location: CampusLocation;
  date: string;
  status: ItemStatus;
  type: ItemType;
  imageUrl: string | null;
  additionalInfo: string;
  reportedById: string;
  createdAt: string;
  updatedAt: string;
  reportedBy?: PublicReporter & { collegeId?: string };
  _count?: {
    claims: number;
    messages?: number;
  };
}

export interface ClaimRecord {
  id: string;
  itemId: string;
  claimantId: string;
  reason: string;
  identifyingInfo: string;
  proof: string;
  status: ClaimStatus;
  reviewNote: string | null;
  reviewedById: string | null;
  createdAt: string;
  updatedAt: string;
  item?: Partial<ItemRecord> & {
    id: string;
    itemCode: string;
    title: string;
    type: ItemType;
    status: ItemStatus;
    location: string;
  };
  claimant?: {
    id: string;
    name: string;
    collegeId: string;
    role: UserRole;
    department: string;
  };
  reviewedBy?: {
    id: string;
    name: string;
    role: UserRole;
  } | null;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface MessageRecord {
  id: string;
  itemId: string;
  senderId: string;
  recipientId: string;
  body: string;
  read: boolean;
  createdAt: string;
  item: {
    id: string;
    itemCode: string;
    title: string;
    type: ItemType;
  };
  sender: PublicReporter;
  recipient: PublicReporter;
}

export interface ActivityLogRecord {
  id: string;
  actorId: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
  actor: {
    id: string;
    name: string;
    role: UserRole;
    collegeId: string;
  } | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
