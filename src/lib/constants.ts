export const ITEM_CATEGORIES = [
  'Electronics',
  'Documents',
  'Accessories',
  'Clothing',
  'Books',
  'Stationery',
  'Keys',
  'Bags',
  'Sports',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CAMPUS_LOCATIONS = [
  'Library',
  'Canteen',
  'Computer Lab',
  'Mechanical Block',
  'Main Gate',
  'Auditorium',
  'Parking Area',
  'Sports Ground',
  'Classroom Block',
  'Hostel',
  'Seminar Hall',
] as const;

export type CampusLocation = (typeof CAMPUS_LOCATIONS)[number];

export const ITEM_TYPES = ['LOST', 'FOUND'] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const ITEM_STATUSES = [
  'ACTIVE',
  'CLAIMED',
  'RETURNED',
  'CLOSED',
  'REJECTED',
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export const CLAIM_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'COMPLETED',
] as const;
export type ClaimStatus = (typeof CLAIM_STATUSES)[number];

export const USER_ROLES = ['STUDENT', 'STAFF', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const SELF_REGISTER_ROLES = ['STUDENT', 'STAFF'] as const;
export type SelfRegisterRole = (typeof SELF_REGISTER_ROLES)[number];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'updated', label: 'Recently Updated' },
] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ITEM_STATUS_LABELS: Record<ItemStatus, string> = {
  ACTIVE: 'Active',
  CLAIMED: 'Claimed',
  RETURNED: 'Returned',
  CLOSED: 'Closed',
  REJECTED: 'Rejected',
};

export const CLAIM_STATUS_LABELS: Record<ClaimStatus, string> = {
  PENDING: 'Pending Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  COMPLETED: 'Returned & Completed',
};

export const HERO_CAMPUS_IMAGE =
  '/assets/aistudio/Background-Image-1738053868129_59880917.jpg';

export const SEED_ITEM_IMAGES = {
  wallet: '/src/assets/images/item_black_wallet_1795749060693.jpg',
  laptop: '/src/assets/images/item_dell_laptop_1795749062482.jpg',
  bottle: '/src/assets/images/item_blue_bottle_1795749062170.jpg',
  backpack: '/src/assets/images/item_black_backpack_1795749063354.jpg',
  charger: '/src/assets/images/real_laptop_charger_1795751667258.jpg',
  idLanyard: '/src/assets/images/real_id_lanyard_1795751668349.jpg',
  calculator: '/src/assets/images/real_calculator_1795751670389.jpg',
  earbuds: '/src/assets/images/real_wireless_earbuds_1795751669578.jpg',
  keys: '/src/assets/images/real_house_keys_1795751669940.jpg',
  eyeglasses: '/src/assets/images/real_eyeglasses_1795751669090.jpg',
  usbDrive: '/src/assets/images/real_usb_drive_1795751671724.jpg',
  smartphone: '/src/assets/images/real_smartphone_1795751672240.jpg',
  foundPhone: '/assets/aistudio/images_09509190.jpg',
  wristwatch: '/src/assets/images/real_wristwatch_1795751674606.jpg',
  notebookGeometry: '/src/assets/images/real_notebook_geometry_1795751673788.jpg',
  speaker: '/src/assets/images/real_bluetooth_speaker_1795751673027.jpg',
  jacketUmbrella: '/src/assets/images/real_jacket_umbrella_1795751674688.jpg',
} as const;

export const DEMO_SAMPLE_PHOTOS = [
  { label: 'Black Wallet', url: SEED_ITEM_IMAGES.wallet },
  { label: 'Silver Laptop', url: SEED_ITEM_IMAGES.laptop },
  { label: 'Blue Water Bottle', url: SEED_ITEM_IMAGES.bottle },
  { label: 'Canvas Backpack', url: SEED_ITEM_IMAGES.backpack },
  { label: 'Laptop Charger', url: SEED_ITEM_IMAGES.charger },
  { label: 'Campus ID Lanyard', url: SEED_ITEM_IMAGES.idLanyard },
  { label: 'Scientific Calculator', url: SEED_ITEM_IMAGES.calculator },
  { label: 'Wireless Earbuds', url: SEED_ITEM_IMAGES.earbuds },
  { label: 'House & Hostel Keys', url: SEED_ITEM_IMAGES.keys },
  { label: 'Reading Spectacles', url: SEED_ITEM_IMAGES.eyeglasses },
  { label: 'USB Flash Drive', url: SEED_ITEM_IMAGES.usbDrive },
  { label: 'Found Black Phone', url: SEED_ITEM_IMAGES.foundPhone },
  { label: 'Smartphone', url: SEED_ITEM_IMAGES.smartphone },
  { label: 'Wristwatch', url: SEED_ITEM_IMAGES.wristwatch },
  { label: 'Notebook & Geometry Set', url: SEED_ITEM_IMAGES.notebookGeometry },
  { label: 'Bluetooth Speaker', url: SEED_ITEM_IMAGES.speaker },
  { label: 'Jacket & Umbrella', url: SEED_ITEM_IMAGES.jacketUmbrella },
] as const;
