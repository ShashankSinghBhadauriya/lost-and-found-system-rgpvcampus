import type { PrismaClient } from '@prisma/client';
import { hashPassword } from './auth.ts';
import { SEED_ITEM_IMAGES } from '../../src/lib/constants.ts';

function daysAgo(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

export async function seedDatabase(prisma: PrismaClient, resetExisting = true) {
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || 'Admin@123';
  const studentPassword = process.env.DEMO_STUDENT_PASSWORD || 'Student@123';
  const staffPassword = process.env.DEMO_STAFF_PASSWORD || 'Staff@123';

  if (resetExisting) {
    await prisma.activityLog.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.message.deleteMany();
    await prisma.claim.deleteMany();
    await prisma.item.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();
  }

  // 1. Seed 8 realistic campus users (dummy demonstration accounts)
  const usersData = [
    {
      name: 'Dr. Arvind Mehta',
      email: 'admin@campus.com',
      passwordHash: hashPassword(adminPassword),
      collegeId: 'ADM-001',
      role: 'ADMIN',
      department: 'Student Affairs & Campus Security',
      phone: '+91 98100 10001',
    },
    {
      name: 'Aarav Sharma',
      email: 'student@campus.com',
      passwordHash: hashPassword(studentPassword),
      collegeId: 'CS2024-108',
      role: 'STUDENT',
      department: 'Computer Science & Engineering',
      phone: '+91 98100 20108',
    },
    {
      name: 'Priya Nair',
      email: 'staff@campus.com',
      passwordHash: hashPassword(staffPassword),
      collegeId: 'STF-204',
      role: 'STAFF',
      department: 'Central Library Desk',
      phone: '+91 98100 30204',
    },
    {
      name: 'Ananya Verma',
      email: 'ananya.verma@campus.com',
      passwordHash: hashPassword(studentPassword),
      collegeId: 'EC2024-042',
      role: 'STUDENT',
      department: 'Electronics & Communication',
      phone: '+91 98100 20042',
    },
    {
      name: 'Rohan Kapoor',
      email: 'rohan.kapoor@campus.com',
      passwordHash: hashPassword(studentPassword),
      collegeId: 'ME2023-119',
      role: 'STUDENT',
      department: 'Mechanical Engineering',
      phone: '+91 98100 20119',
    },
    {
      name: 'Meera Iyer',
      email: 'meera.iyer@campus.com',
      passwordHash: hashPassword(studentPassword),
      collegeId: 'CS2025-076',
      role: 'STUDENT',
      department: 'Computer Science & Engineering',
      phone: '+91 98100 20076',
    },
    {
      name: 'Kabir Singh',
      email: 'kabir.singh@campus.com',
      passwordHash: hashPassword(studentPassword),
      collegeId: 'CE2023-088',
      role: 'STUDENT',
      department: 'Civil Engineering',
      phone: '+91 98100 20088',
    },
    {
      name: 'Sneha Patel',
      email: 'sneha.patel@campus.com',
      passwordHash: hashPassword(staffPassword),
      collegeId: 'STF-312',
      role: 'STAFF',
      department: 'Computer Lab Operations',
      phone: '+91 98100 30312',
    },
    {
      name: 'Shashank Singh',
      email: 'shashank.singh@campus.com',
      passwordHash: hashPassword(studentPassword),
      collegeId: 'CS2024-152',
      role: 'STUDENT',
      department: 'Computer Science & Engineering',
      phone: '+91 98100 20152',
    },
  ];

  const users = await Promise.all(
    usersData.map((u) => prisma.user.create({ data: u }))
  );

  const [admin, student, staff, ananya, rohan, meera, kabir, sneha, shashank] = users;

  // 2. Seed 17 FOUND + 17 LOST items, each paired with an authentic real-life campus photo
  const itemsSeed = [
    // FOUND ITEMS (17)
    {
      itemCode: 'FND-2026-0017',
      title: 'Black Smartphone in Protective Case',
      description:
        'Black touchscreen smartphone inside a slim matte-black bumper case found lying face-up on the lounge seating near the Central Library entrance. Held safely at the Library Lost & Found desk.',
      category: 'Electronics',
      color: 'Black',
      brand: 'Smartphone',
      location: 'Library',
      date: daysAgo(0),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.foundPhone,
      additionalInfo: 'Device is locked and kept charged at the desk. Unlock or verify IMEI/lock-screen details to claim.',
      reportedById: staff.id,
    },
    {
      itemCode: 'FND-2026-0001',
      title: 'Black Leather Wallet',
      description:
        'Classic pebbled black leather bifold wallet found on the second-floor quiet reading table near the east window. Contains transit cards and a folded receipt; safely held at the Library desk.',
      category: 'Accessories',
      color: 'Black',
      brand: 'Wildhorn',
      location: 'Library',
      date: daysAgo(1),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.wallet,
      additionalInfo: 'Turned in around 4:15 PM. Please identify the initials stamped inside.',
      reportedById: staff.id,
    },
    {
      itemCode: 'FND-2026-0002',
      title: 'Dell Inspiron 14 Laptop & Power Adapter',
      description:
        'Silver aluminum 14-inch Dell laptop with its black AC charger left plugged in at workstation row B after the afternoon Operating Systems lab.',
      category: 'Electronics',
      color: 'Silver',
      brand: 'Dell',
      location: 'Computer Lab',
      date: daysAgo(2),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.laptop,
      additionalInfo: 'Secured in the Lab Operations cabinet. Ownership will be verified by serial number or lock-screen prompt.',
      reportedById: sneha.id,
    },
    {
      itemCode: 'FND-2026-0003',
      title: 'Blue Insulated Water Bottle',
      description:
        'Matte cobalt blue stainless steel insulated bottle with a black loop cap and silver carabiner clip left on the concrete bench outside the main walkway.',
      category: 'Accessories',
      color: 'Blue',
      brand: 'Hydro Flask',
      location: 'Main Gate',
      date: daysAgo(1),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.bottle,
      additionalInfo: 'Small scratch near the bottom rim. Cleaned and stored at Security Booth 1.',
      reportedById: ananya.id,
    },
    {
      itemCode: 'FND-2026-0004',
      title: 'Black Canvas Campus Backpack',
      description:
        'Structured black canvas backpack with silver zippers, a steel flask in the side pocket, and a spiral notebook sitting beside it on the second-floor hallway bench.',
      category: 'Bags',
      color: 'Black',
      brand: 'Herschel',
      location: 'Classroom Block',
      date: daysAgo(3),
      status: 'CLAIMED',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.backpack,
      additionalInfo: 'Currently awaiting final pickup confirmation at Student Affairs.',
      reportedById: staff.id,
    },
    {
      itemCode: 'FND-2026-0005',
      title: 'HP 65W Laptop Charger',
      description:
        'Black HP barrel-pin 65W power adapter with Velcro cable tie left plugged into the lecture hall desk outlet after the guest session.',
      category: 'Electronics',
      color: 'Black',
      brand: 'HP',
      location: 'Seminar Hall',
      date: daysAgo(2),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.charger,
      additionalInfo: 'Coiled with a black Velcro strap. Stored at Seminar Hall reception.',
      reportedById: sneha.id,
    },
    {
      itemCode: 'FND-2026-0006',
      title: 'College ID Card on Blue Lanyard',
      description:
        'Student campus identification card in a clear acrylic holder attached to a navy university lanyard found on a cafeteria table near the north counter.',
      category: 'Documents',
      color: 'Navy Blue',
      brand: 'Campus Security',
      location: 'Canteen',
      date: daysAgo(1),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.idLanyard,
      additionalInfo: 'Name and roll number masked for privacy. Claim with your enrollment ID.',
      reportedById: rohan.id,
    },
    {
      itemCode: 'FND-2026-0007',
      title: 'Casio fx-991EX Scientific Calculator',
      description:
        'Black ClassWiz scientific calculator with protective slide cover found on the window-side desk after the Thermodynamics mid-term exam.',
      category: 'Stationery',
      color: 'Black',
      brand: 'Casio',
      location: 'Mechanical Block',
      date: daysAgo(4),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.calculator,
      additionalInfo: 'Has a faint sticker mark on the back cover.',
      reportedById: staff.id,
    },
    {
      itemCode: 'FND-2026-0008',
      title: 'Wireless Bluetooth Earbuds in Matte Case',
      description:
        'White true-wireless earbuds inside a matte pebble charging case found on seat row G in the main auditorium.',
      category: 'Electronics',
      color: 'White',
      brand: 'JBL',
      location: 'Auditorium',
      date: daysAgo(3),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.earbuds,
      additionalInfo: 'Case battery LEDs still blink white; verify Bluetooth pairing name to claim.',
      reportedById: meera.id,
    },
    {
      itemCode: 'FND-2026-0009',
      title: 'Set of 3 Brass House Keys with Carabiner',
      description:
        'Keychain containing brass cylinder keys and locker key clipped to a brushed steel carabiner ring found on the concrete ledge near the parking area.',
      category: 'Keys',
      color: 'Gold & Silver',
      brand: 'Yale',
      location: 'Parking Area',
      date: daysAgo(5),
      status: 'RETURNED',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.keys,
      additionalInfo: 'Returned to owner after verifying stamped key number.',
      reportedById: kabir.id,
    },
    {
      itemCode: 'FND-2026-0010',
      title: 'Black Rimless Reading Spectacles',
      description:
        'Lightweight matte-black rectangular eyeglasses resting beside a charcoal hard clamshell case on the oak library reading table.',
      category: 'Accessories',
      color: 'Black',
      brand: 'Titan Eyeplus',
      location: 'Library',
      date: daysAgo(6),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.eyeglasses,
      additionalInfo: 'Includes a microfiber cleaning cloth inside the case.',
      reportedById: staff.id,
    },
    {
      itemCode: 'FND-2026-0011',
      title: 'SanDisk 32GB USB Flash Drive',
      description:
        'Compact red-and-black sliding USB 3.0 flash drive left beside Terminal 18 keyboard in the Systems Computer Lab.',
      category: 'Electronics',
      color: 'Black & Red',
      brand: 'SanDisk',
      location: 'Computer Lab',
      date: daysAgo(4),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.usbDrive,
      additionalInfo: 'Not opened for privacy. Describe top-level folder names to verify.',
      reportedById: sneha.id,
    },
    {
      itemCode: 'FND-2026-0012',
      title: 'Compact Folding Black Umbrella',
      description:
        'Windproof compact folding black umbrella left beside a navy fleece jacket on the wooden bench outside Lecture Room 302.',
      category: 'Accessories',
      color: 'Black',
      brand: 'Totes',
      location: 'Classroom Block',
      date: daysAgo(7),
      status: 'RETURNED',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.jacketUmbrella,
      additionalInfo: 'Verified and handed back at the department office.',
      reportedById: ananya.id,
    },
    {
      itemCode: 'FND-2026-0013',
      title: 'Chronograph Sports Watch (Found at Bleachers)',
      description:
        'Stainless steel analog chronograph watch with dark blue dial and distressed brown leather strap found on the concrete bleachers at Sports Ground.',
      category: 'Sports',
      color: 'Blue & Brown',
      brand: 'Fossil',
      location: 'Sports Ground',
      date: daysAgo(5),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.wristwatch,
      additionalInfo: 'Stored securely at Sports Complex office; identify caseback engraving.',
      reportedById: kabir.id,
    },
    {
      itemCode: 'FND-2026-0014',
      title: 'JBL Portable Bluetooth Speaker',
      description:
        'Forest green cylindrical waterproof Bluetooth speaker with woven carry strap left on the stone steps outside Hostel Block B.',
      category: 'Electronics',
      color: 'Green',
      brand: 'JBL',
      location: 'Hostel',
      date: daysAgo(6),
      status: 'CLAIMED',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.speaker,
      additionalInfo: 'Claim approved; awaiting handover at Hostel Warden desk.',
      reportedById: rohan.id,
    },
    {
      itemCode: 'FND-2026-0015',
      title: 'Metal Engineering Geometry & Compass Box',
      description:
        'Silver tin geometry and drafting set containing steel compass, divider, and mechanical pencil left on a Mechanical Block classroom desk.',
      category: 'Stationery',
      color: 'Silver',
      brand: 'Faber-Castell',
      location: 'Mechanical Block',
      date: daysAgo(8),
      status: 'ACTIVE',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.notebookGeometry,
      additionalInfo: 'Stored with the Mechanical Engineering lab attendant.',
      reportedById: staff.id,
    },
    {
      itemCode: 'FND-2026-0016',
      title: 'Hardcover Data Structures Notebook',
      description:
        'A5 ruled tan cloth hardcover notebook filled with algorithm notes left on the study desk beside a drafting set.',
      category: 'Books',
      color: 'Tan',
      brand: 'Classmate',
      location: 'Canteen',
      date: daysAgo(9),
      status: 'RETURNED',
      type: 'FOUND',
      imageUrl: SEED_ITEM_IMAGES.notebookGeometry,
      additionalInfo: 'Returned to student after matching handwriting and chapter notes.',
      reportedById: student.id,
    },

    // LOST ITEMS (17)
    {
      itemCode: 'LST-2026-0017',
      title: 'Shashank Singh Lost Phone',
      description:
        'Lost my black smartphone in a protective dark bumper case around the Central Library and Computer Lab corridor. The phone is currently on silent mode—please message me on the portal or submit it at Student Affairs if found.',
      category: 'Electronics',
      color: 'Black',
      brand: 'Smartphone',
      location: 'Library',
      date: daysAgo(0),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.smartphone,
      additionalInfo: 'Reported by Shashank Singh (CS2024-152). Can verify with device passcode and lock screen wallpaper.',
      reportedById: shashank.id,
    },
    {
      itemCode: 'LST-2026-0001',
      title: 'Black Leather Bifold Wallet',
      description:
        'Lost my black leather wallet possibly while studying on the upper floor of the Central Library or walking toward the Canteen. Contains my metro pass and debit card (already frozen).',
      category: 'Accessories',
      color: 'Black',
      brand: 'Wildhorn',
      location: 'Library',
      date: daysAgo(1),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.wallet,
      additionalInfo: 'Please message me through the platform if found.',
      reportedById: student.id,
    },
    {
      itemCode: 'LST-2026-0002',
      title: 'Matte Black Smartphone in Clear Case',
      description:
        'Matte black smartphone inside a transparent shockproof bumper case left on a wooden table after the afternoon seminar.',
      category: 'Electronics',
      color: 'Black',
      brand: 'Samsung',
      location: 'Seminar Hall',
      date: daysAgo(2),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.smartphone,
      additionalInfo: 'Lock screen shows a mountain ridge photograph. Phone is currently on silent.',
      reportedById: ananya.id,
    },
    {
      itemCode: 'LST-2026-0003',
      title: 'Navy Hooded Zip Jacket',
      description:
        'Medium-sized navy blue cotton fleece zip-up hoodie jacket folded on a hallway bench outside Classroom Block Room 302.',
      category: 'Clothing',
      color: 'Navy Blue',
      brand: 'University Crest',
      location: 'Classroom Block',
      date: daysAgo(3),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.jacketUmbrella,
      additionalInfo: 'Embroidered college crest on the left chest.',
      reportedById: rohan.id,
    },
    {
      itemCode: 'LST-2026-0004',
      title: 'Analog Chronograph Wristwatch',
      description:
        'Stainless steel chronograph watch with a dark blue dial and worn brown leather strap slipped off near the Sports Ground concrete bleachers.',
      category: 'Accessories',
      color: 'Blue & Brown',
      brand: 'Fossil',
      location: 'Sports Ground',
      date: daysAgo(4),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.wristwatch,
      additionalInfo: 'Sentimental graduation gift; engraving on the rear caseback.',
      reportedById: meera.id,
    },
    {
      itemCode: 'LST-2026-0005',
      title: 'Green Waterproof Bluetooth Speaker',
      description:
        'Cylindrical forest green JBL Bluetooth speaker with braided wrist strap misplaced near the Hostel courtyard steps after evening practice.',
      category: 'Electronics',
      color: 'Forest Green',
      brand: 'JBL',
      location: 'Hostel',
      date: daysAgo(5),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.speaker,
      additionalInfo: 'Pairs automatically to my phone as Kabir-Flip.',
      reportedById: kabir.id,
    },
    {
      itemCode: 'LST-2026-0006',
      title: 'HP 65W Laptop Power Charger',
      description:
        'Misplaced my black 65W laptop power brick charger with coiled Velcro cable strap after the morning lecture.',
      category: 'Electronics',
      color: 'Black',
      brand: 'HP',
      location: 'Computer Lab',
      date: daysAgo(2),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.charger,
      additionalInfo: 'Cable is wrapped neatly with a black Velcro tie.',
      reportedById: student.id,
    },
    {
      itemCode: 'LST-2026-0007',
      title: 'Blue Insulated Hydro Water Bottle',
      description:
        'Cobalt blue steel water bottle left near the Main Gate stone bench around 9:00 AM.',
      category: 'Accessories',
      color: 'Blue',
      brand: 'Hydro Flask',
      location: 'Main Gate',
      date: daysAgo(1),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.bottle,
      additionalInfo: 'Has a small silver carabiner hooked onto the lid.',
      reportedById: meera.id,
    },
    {
      itemCode: 'LST-2026-0008',
      title: 'Hostel & Cupboard Brass Keys',
      description:
        'Three brass and silver Yale keys clipped to a steel carabiner dropped along the Parking Area concrete walkway.',
      category: 'Keys',
      color: 'Gold & Silver',
      brand: 'Yale',
      location: 'Parking Area',
      date: daysAgo(3),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.keys,
      additionalInfo: 'Has a black nylon webbing loop attached to the carabiner.',
      reportedById: rohan.id,
    },
    {
      itemCode: 'LST-2026-0009',
      title: 'Black Canvas Backpack with Lab Manual',
      description:
        'Left my black canvas backpack on the second-floor hallway bench of the Classroom Block while rushing to physics viva.',
      category: 'Bags',
      color: 'Black',
      brand: 'Herschel',
      location: 'Classroom Block',
      date: daysAgo(4),
      status: 'RETURNED',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.backpack,
      additionalInfo: 'Recovered via Campus Lost & Found desk.',
      reportedById: ananya.id,
    },
    {
      itemCode: 'LST-2026-0010',
      title: 'Engineering Hardcover Notebook & Compass Set',
      description:
        'Tan cloth hardcover engineering notebook and metal compass box left in Drafting Hall 2 after quiz.',
      category: 'Books',
      color: 'Tan & Silver',
      brand: 'Faber-Castell',
      location: 'Mechanical Block',
      date: daysAgo(6),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.notebookGeometry,
      additionalInfo: 'Contains solved exam review sheets inside.',
      reportedById: kabir.id,
    },
    {
      itemCode: 'LST-2026-0011',
      title: 'Matte Black Reading Spectacles & Case',
      description:
        'Black rectangular frame eyeglasses inside a charcoal clamshell case left on the Library reference table.',
      category: 'Accessories',
      color: 'Black',
      brand: 'Titan Eyeplus',
      location: 'Library',
      date: daysAgo(7),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.eyeglasses,
      additionalInfo: 'Anti-glare blue light lenses.',
      reportedById: staff.id,
    },
    {
      itemCode: 'LST-2026-0012',
      title: 'Compact Black Folding Umbrella',
      description:
        'Left my compact folding black umbrella in the hallway bench area during Tuesday rain.',
      category: 'Accessories',
      color: 'Black',
      brand: 'Totes',
      location: 'Canteen',
      date: daysAgo(8),
      status: 'CLOSED',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.jacketUmbrella,
      additionalInfo: 'Found later in my hostel locker; closing report.',
      reportedById: student.id,
    },
    {
      itemCode: 'LST-2026-0013',
      title: 'College Library & Campus ID Lanyard',
      description:
        'Lost my campus student ID card in a transparent vertical sleeve on a navy blue lanyard at the Canteen.',
      category: 'Documents',
      color: 'Navy Blue',
      brand: 'Campus Security',
      location: 'Canteen',
      date: daysAgo(5),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.idLanyard,
      additionalInfo: 'Needed before end-semester exams.',
      reportedById: rohan.id,
    },
    {
      itemCode: 'LST-2026-0014',
      title: 'White Wireless Earbuds in Charging Case',
      description:
        'Matte white wireless earbuds case slipped out of my jacket pocket in the Auditorium.',
      category: 'Electronics',
      color: 'White',
      brand: 'JBL',
      location: 'Auditorium',
      date: daysAgo(6),
      status: 'ACTIVE',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.earbuds,
      additionalInfo: 'LED charge dots visible on the front lip.',
      reportedById: meera.id,
    },
    {
      itemCode: 'LST-2026-0015',
      title: 'SanDisk 32GB Sliding USB Drive',
      description:
        'Black and red retractable SanDisk USB pen drive containing CAD drawings left at the Computer Lab desk.',
      category: 'Electronics',
      color: 'Black & Red',
      brand: 'SanDisk',
      location: 'Computer Lab',
      date: daysAgo(10),
      status: 'RETURNED',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.usbDrive,
      additionalInfo: 'Returned by lab assistant.',
      reportedById: kabir.id,
    },
    {
      itemCode: 'LST-2026-0016',
      title: 'Duplicate Test Listing (Flagged)',
      description:
        'Incomplete test submission lacking item details and valid location info; marked rejected during moderation.',
      category: 'Other',
      color: 'Black',
      brand: '',
      location: 'Main Gate',
      date: daysAgo(11),
      status: 'REJECTED',
      type: 'LOST',
      imageUrl: SEED_ITEM_IMAGES.calculator,
      additionalInfo: 'Rejected by admin review for insufficient description.',
      reportedById: kabir.id,
    },
  ];

  const items: Awaited<ReturnType<typeof prisma.item.create>>[] = [];
  for (let idx = 0; idx < itemsSeed.length; idx++) {
    const item = itemsSeed[idx];
    const createdAt = new Date(item.date.getTime() - idx * 60_000);
    const created = await prisma.item.create({
      data: {
        ...item,
        createdAt,
        updatedAt: createdAt,
      },
    });
    items.push(created);
  }

  const byCode = (code: string) => {
    const found = items.find((i) => i.itemCode === code);
    if (!found) throw new Error(`Missing seeded item ${code}`);
    return found;
  };

  // 3. Seed 9 realistic Claims across PENDING, APPROVED, REJECTED, COMPLETED
  const claimsSeed = [
    {
      itemId: byCode('FND-2026-0001').id,
      claimantId: student.id,
      reason:
        'I was studying at the Library second-floor east window tables yesterday afternoon and realized my Wildhorn black leather wallet was missing when I got to the canteen.',
      identifyingInfo:
        'Inside the left card pocket are initials "A.S." lightly embossed, a blue city metro card, and a bookstore receipt dated November 22.',
      proof: 'Can show matching bank app freeze notice for the card inside and my campus ID.',
      status: 'PENDING',
    },
    {
      itemId: byCode('FND-2026-0002').id,
      claimantId: rohan.id,
      reason:
        'Left my silver Dell Inspiron 14 and charger at Row B after rushing to catch the mechanical seminar.',
      identifyingInfo:
        'Lock screen username is rohan.kapoor, and there is a tiny hexagonal sticker on the underside near the rubber foot.',
      proof: 'Purchase invoice PDF with matching service tag available on my phone.',
      status: 'PENDING',
    },
    {
      itemId: byCode('FND-2026-0003').id,
      claimantId: meera.id,
      reason:
        'Set my blue Hydro Flask bottle on the stone bench outside Main Gate while waiting for the shuttle.',
      identifyingInfo:
        'Silver D-ring carabiner clipped to the black loop lid and a 1cm scuff on the bottom rim.',
      proof: 'Photo from last week showing the exact bottle and carabiner.',
      status: 'PENDING',
    },
    {
      itemId: byCode('FND-2026-0004').id,
      claimantId: ananya.id,
      reason:
        'Left my black Herschel backpack on the second-floor Classroom Block bench right before my lab presentation.',
      identifyingInfo:
        'Front zip pocket holds an Electronics lab manual with my roll number EC2024-042 on page 1 and a silver steel flask in the side pocket.',
      proof: 'Verified roll number inside the notebook and lab manual.',
      status: 'APPROVED',
      reviewNote: 'Ownership verified by Library staff. Ready for collection at Student Affairs desk.',
      reviewedById: admin.id,
    },
    {
      itemId: byCode('FND-2026-0005').id,
      claimantId: student.id,
      reason:
        'I used the front lecture hall outlet during our club demo in Seminar Hall and forgot to unplug my HP 65W charger.',
      identifyingInfo:
        'Cable is coiled tightly with a black Velcro strap right near the brick.',
      proof: 'Matches my HP Pavilion power port; can bring the laptop for verification.',
      status: 'PENDING',
    },
    {
      itemId: byCode('FND-2026-0008').id,
      claimantId: kabir.id,
      reason:
        'My white JBL wireless earbuds fell out of my pocket during the orientation event in the Auditorium.',
      identifyingInfo: 'Pairs automatically to my phone as "Kabir-JBL-Tune".',
      proof: 'Bluetooth pairing history and JBL Headphones app registration.',
      status: 'PENDING',
    },
    {
      itemId: byCode('FND-2026-0009').id,
      claimantId: meera.id,
      reason:
        'Dropped my hostel and house keys near the scooter parking zone on Monday evening.',
      identifyingInfo: 'Yale brass key stamped 214 on a steel carabiner with black webbing loop.',
      proof: 'Opened locker and verified hostel allotment slip.',
      status: 'COMPLETED',
      reviewNote: 'Keys verified and returned to claimant in person.',
      reviewedById: admin.id,
    },
    {
      itemId: byCode('FND-2026-0014').id,
      claimantId: kabir.id,
      reason:
        'Left my green JBL portable speaker outside Hostel Block B after our weekend study session.',
      identifyingInfo: 'Serial ends in 784K and pairs to my phone immediately.',
      proof: 'Verified serial number against original box photo.',
      status: 'APPROVED',
      reviewNote: 'Approved by admin. Please collect from Hostel Warden desk.',
      reviewedById: admin.id,
    },
    {
      itemId: byCode('FND-2026-0007').id,
      claimantId: ananya.id,
      reason: 'Thought this might be my missing scientific calculator from last week.',
      identifyingInfo: 'Mine was a grey fx-82MS model without a slide cover.',
      proof: 'No receipt available.',
      status: 'REJECTED',
      reviewNote: 'Model mismatch: found item is an fx-991EX ClassWiz with slide cover.',
      reviewedById: staff.id,
    },
  ];

  for (const c of claimsSeed) {
    await prisma.claim.create({ data: c });
  }

  // 4. Seed realistic Notifications
  const notificationsSeed = [
    {
      userId: student.id,
      title: 'Claim submitted for Black Leather Wallet',
      message:
        'Your ownership claim for Black Leather Wallet (FND-2026-0001) is pending review by the Library desk or Campus Admin.',
      link: `/items/${byCode('FND-2026-0001').id}`,
      read: false,
    },
    {
      userId: student.id,
      title: 'Lost item report published',
      message:
        'Your lost report for Black Leather Bifold Wallet (LST-2026-0001) is now active on the campus board.',
      link: `/items/${byCode('LST-2026-0001').id}`,
      read: false,
    },
    {
      userId: student.id,
      title: 'Item marked as returned',
      message:
        'Hardcover Data Structures Notebook (FND-2026-0016) that you reported has been marked as returned. Thank you for helping a fellow student!',
      link: `/items/${byCode('FND-2026-0016').id}`,
      read: true,
    },
    {
      userId: ananya.id,
      title: 'Claim approved for Black Canvas Campus Backpack',
      message:
        'Your claim for Black Canvas Campus Backpack (FND-2026-0004) has been approved! Please bring your College ID to Student Affairs for pickup.',
      link: `/items/${byCode('FND-2026-0004').id}`,
      read: false,
    },
    {
      userId: ananya.id,
      title: 'Claim rejected for Casio fx-991EX Scientific Calculator',
      message:
        'Your claim for Casio fx-991EX Scientific Calculator was rejected due to a model mismatch.',
      link: `/items/${byCode('FND-2026-0007').id}`,
      read: true,
    },
    {
      userId: meera.id,
      title: 'Your item has been marked as returned',
      message:
        'Set of 3 Brass House Keys with Carabiner (FND-2026-0009) has been marked as returned and completed.',
      link: `/items/${byCode('FND-2026-0009').id}`,
      read: false,
    },
    {
      userId: staff.id,
      title: 'New claim awaiting review',
      message:
        'Aarav Sharma submitted a claim for Black Leather Wallet (FND-2026-0001). Review their verification details in your dashboard.',
      link: '/dashboard',
      read: false,
    },
    {
      userId: admin.id,
      title: '5 pending claims require review',
      message:
        'There are 5 pending ownership claims across Library, Computer Lab, Main Gate, Seminar Hall, and Auditorium reports.',
      link: '/admin',
      read: false,
    },
    {
      userId: kabir.id,
      title: 'Claim approved for JBL Portable Bluetooth Speaker',
      message:
        'Your claim for JBL Portable Bluetooth Speaker (FND-2026-0014) was approved. Collect it from the Hostel Warden desk.',
      link: `/items/${byCode('FND-2026-0014').id}`,
      read: false,
    },
    {
      userId: sneha.id,
      title: 'New claim on Dell Inspiron 14 Laptop',
      message:
        'Rohan Kapoor submitted an ownership claim for Dell Inspiron 14 Laptop & Power Adapter (FND-2026-0002).',
      link: '/dashboard',
      read: false,
    },
  ];

  await prisma.notification.createMany({ data: notificationsSeed });

  // 5. Seed Platform Messages
  const messagesSeed = [
    {
      itemId: byCode('LST-2026-0001').id,
      senderId: staff.id,
      recipientId: student.id,
      body: 'Hi Aarav, a black leather wallet matching your description was turned in at the Central Library desk yesterday. Please submit a claim on listing FND-2026-0001 with identifying details.',
      read: false,
    },
    {
      itemId: byCode('FND-2026-0001').id,
      senderId: student.id,
      recipientId: staff.id,
      body: 'Thank you so much! I just submitted my claim with the embossed initials and receipt date. When is the Library desk open for pickup?',
      read: true,
    },
    {
      itemId: byCode('LST-2026-0002').id,
      senderId: sneha.id,
      recipientId: ananya.id,
      body: 'Checking with the Seminar Hall technical booth to see if any smartphone was collected after the event. Will update here if they locate it.',
      read: false,
    },
    {
      itemId: byCode('FND-2026-0002').id,
      senderId: rohan.id,
      recipientId: sneha.id,
      body: 'Hello Ma’am, I submitted my claim for the Dell laptop and have the original invoice PDF ready whenever the Computer Lab office is open.',
      read: false,
    },
  ];

  await prisma.message.createMany({ data: messagesSeed });

  // 6. Seed System Activity Logs
  const logsSeed = [
    {
      actorId: staff.id,
      action: 'ITEM_REPORTED',
      targetType: 'ITEM',
      targetId: byCode('FND-2026-0001').id,
      details: 'Logged Found item FND-2026-0001 (Black Leather Wallet) at Library.',
      createdAt: daysAgo(1),
    },
    {
      actorId: student.id,
      action: 'CLAIM_SUBMITTED',
      targetType: 'CLAIM',
      targetId: byCode('FND-2026-0001').id,
      details: 'Aarav Sharma submitted ownership claim for Black Leather Wallet.',
      createdAt: daysAgo(1),
    },
    {
      actorId: admin.id,
      action: 'CLAIM_APPROVED',
      targetType: 'CLAIM',
      targetId: byCode('FND-2026-0004').id,
      details: 'Approved claim by Ananya Verma for Black Canvas Campus Backpack (FND-2026-0004).',
      createdAt: daysAgo(2),
    },
    {
      actorId: admin.id,
      action: 'ITEM_RETURNED',
      targetType: 'ITEM',
      targetId: byCode('FND-2026-0009').id,
      details: 'Marked Set of 3 Brass House Keys (FND-2026-0009) as RETURNED to Meera Iyer.',
      createdAt: daysAgo(3),
    },
    {
      actorId: staff.id,
      action: 'CLAIM_REJECTED',
      targetType: 'CLAIM',
      targetId: byCode('FND-2026-0007').id,
      details: 'Rejected mismatched claim on Casio fx-991EX Scientific Calculator.',
      createdAt: daysAgo(3),
    },
    {
      actorId: admin.id,
      action: 'ITEM_REJECTED',
      targetType: 'ITEM',
      targetId: byCode('LST-2026-0016').id,
      details: 'Rejected incomplete listing LST-2026-0016 during moderation check.',
      createdAt: daysAgo(5),
    },
  ];

  await prisma.activityLog.createMany({ data: logsSeed });

  return {
    users: users.length,
    items: items.length,
    claims: claimsSeed.length,
    notifications: notificationsSeed.length,
    messages: messagesSeed.length,
    logs: logsSeed.length,
  };
}

export async function ensureDummyDataSeeded(prisma: PrismaClient): Promise<void> {
  const existingUsers = await prisma.user.count();
  if (existingUsers === 0) {
    const summary = await seedDatabase(prisma, false);
    console.log(
      `Auto-seeded local dummy database (${summary.users} users, ${summary.items} items, ${summary.claims} claims).`
    );
  }
}
