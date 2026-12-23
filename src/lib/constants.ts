export const APP_NAME = 'CampusFind AI';
export const APP_TAGLINE = 'Lost something? Let AI help you find it.';
export const CAMPUS_NAME = 'UIT RGPV Bhopal';

export const ITEM_CATEGORIES = [
  'Electronics',
  'Bags',
  'Wallets & IDs',
  'Keys',
  'Bottles',
  'Books & Stationery',
  'Clothing & Footwear',
  'Accessories',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export const CAMPUS_LOCATIONS = [
  'Central Library',
  'CS/IT Block',
  'EC Block',
  'Mechanical Block',
  'Main Auditorium',
  'Canteen & Food Court',
  'Sports Complex',
  'Admin Block',
  'Main Gate',
  'Parking Area',
  'Boys Hostel',
  'Girls Hostel',
  'Seminar Hall',
  'Computer Lab',
] as const;

export type CampusLocation = (typeof CAMPUS_LOCATIONS)[number];

export const ITEM_COLORS = [
  'black',
  'white',
  'blue',
  'navy',
  'silver',
  'grey',
  'brown',
  'tan',
  'green',
  'red',
  'orange',
  'gold',
  'purple',
  'yellow',
] as const;

export const CUSTODY_OPTIONS = [
  'Kept safely with me',
  'Central Library Help Desk',
  'Admin Block Lost & Found Cell',
  'Main Gate Security Cabin',
  'CS/IT Department Office',
  'Sports Complex Reception',
  'Hostel Warden Office',
] as const;

/**
 * Predefined campus location proximity matrix for UIT RGPV Bhopal.
 * Values range from 0.0 (opposite sides of campus) to 1.0 (same building).
 */
export const LOCATION_PROXIMITY_CLUSTERS: Record<CampusLocation, Partial<Record<CampusLocation, number>>> = {
  'Central Library': {
    'CS/IT Block': 0.85,
    'Computer Lab': 0.85,
    'Admin Block': 0.78,
    'Seminar Hall': 0.72,
    'EC Block': 0.65,
    'Canteen & Food Court': 0.6,
    'Main Auditorium': 0.55,
  },
  'CS/IT Block': {
    'Computer Lab': 0.96,
    'Central Library': 0.85,
    'Seminar Hall': 0.82,
    'EC Block': 0.78,
    'Admin Block': 0.62,
    'Canteen & Food Court': 0.55,
  },
  'Computer Lab': {
    'CS/IT Block': 0.96,
    'Central Library': 0.85,
    'Seminar Hall': 0.8,
    'EC Block': 0.72,
    'Canteen & Food Court': 0.52,
  },
  'EC Block': {
    'CS/IT Block': 0.78,
    'Computer Lab': 0.72,
    'Mechanical Block': 0.68,
    'Central Library': 0.65,
    'Seminar Hall': 0.7,
    'Canteen & Food Court': 0.58,
  },
  'Mechanical Block': {
    'EC Block': 0.68,
    'Parking Area': 0.76,
    'Sports Complex': 0.62,
    'Main Gate': 0.5,
    'Canteen & Food Court': 0.55,
  },
  'Main Auditorium': {
    'Seminar Hall': 0.82,
    'Admin Block': 0.76,
    'Canteen & Food Court': 0.65,
    'Central Library': 0.55,
    'Main Gate': 0.5,
  },
  'Canteen & Food Court': {
    'Main Auditorium': 0.65,
    'Central Library': 0.6,
    'EC Block': 0.58,
    'CS/IT Block': 0.55,
    'Mechanical Block': 0.55,
    'Sports Complex': 0.52,
    'Boys Hostel': 0.48,
    'Girls Hostel': 0.48,
  },
  'Sports Complex': {
    'Boys Hostel': 0.75,
    'Girls Hostel': 0.65,
    'Mechanical Block': 0.62,
    'Parking Area': 0.58,
    'Canteen & Food Court': 0.52,
  },
  'Admin Block': {
    'Central Library': 0.78,
    'Main Auditorium': 0.76,
    'Main Gate': 0.82,
    'Parking Area': 0.75,
    'CS/IT Block': 0.62,
  },
  'Main Gate': {
    'Parking Area': 0.9,
    'Admin Block': 0.82,
    'Main Auditorium': 0.5,
    'Mechanical Block': 0.5,
  },
  'Parking Area': {
    'Main Gate': 0.9,
    'Mechanical Block': 0.76,
    'Admin Block': 0.75,
    'Sports Complex': 0.58,
  },
  'Boys Hostel': {
    'Sports Complex': 0.75,
    'Canteen & Food Court': 0.48,
    'Girls Hostel': 0.42,
  },
  'Girls Hostel': {
    'Sports Complex': 0.65,
    'Canteen & Food Court': 0.48,
    'Admin Block': 0.44,
    'Boys Hostel': 0.42,
  },
  'Seminar Hall': {
    'CS/IT Block': 0.82,
    'Main Auditorium': 0.82,
    'Computer Lab': 0.8,
    'Central Library': 0.72,
    'EC Block': 0.7,
  },
};

export const HERO_ILLUSTRATION =
  '/src/assets/images/campusfind_hero_illustration_1798039113175.jpg';

export const CAMPUS_BUILDING_PHOTO =
  '/assets/aistudio/Background-Image-1738053868129_59880917.jpg';

export const SEED_ITEM_IMAGES = {
  headphones: '/src/assets/images/item_headphones_sony_1798039113512.jpg',
  wallet: '/src/assets/images/item_black_wallet_1795749060693.jpg',
  bottle: '/src/assets/images/item_blue_bottle_1795749062170.jpg',
  backpack: '/src/assets/images/item_black_backpack_1795749063354.jpg',
  laptop: '/src/assets/images/item_dell_laptop_1795749062482.jpg',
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
  shoes: '/src/assets/images/item_sports_shoes_1798039114333.jpg',
  powerBank: '/src/assets/images/item_power_bank_1798039114157.jpg',
  realSmartwatch: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_20.57.17__2__3f923670.jpeg',
  realHpMouse: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_20.57.18_c7cf609e.jpeg',
  realBlueBottle: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_20.57.19_4863d672.jpeg',
  realJm3Wallet: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_20.57.17__1__ee2ae6d5.jpeg',
  realEarbudsCase: '/assets/aistudio/WhatsApp_Image_2026-12-23_at_20.57.17_6bf02bdc.jpeg',
} as const;
