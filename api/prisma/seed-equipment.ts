import { existsSync } from 'node:fs';
import { Condition, ListingStatus, PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const envFile = new URL('../.env', import.meta.url);
if (!process.env.DATABASE_URL && existsSync(envFile) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envFile);
}

if (!process.env.DATABASE_URL) {
  console.error(
    'Missing DATABASE_URL. Create api/.env from api/.env.example or set DATABASE_URL before running this seed.',
  );
  process.exit(1);
}

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Power Tools', slug: 'power-tools' },
  { name: 'Heavy Machinery', slug: 'heavy-machinery' },
  { name: 'Hand Tools', slug: 'hand-tools' },
  { name: 'Lifting Equipment', slug: 'lifting-equipment' },
  { name: 'Concrete & Masonry', slug: 'concrete-masonry' },
  { name: 'Safety & Access', slug: 'safety-access' },
] as const;

type CategorySlug = (typeof CATEGORIES)[number]['slug'];

type SeedRow = {
  title: string;
  categorySlug: CategorySlug;
  ratePerDay: number;
  county: string;
  condition: Condition;
  totalUnits: number;
  imageUrl: string;
  description: string;
};

const EQUIPMENT: SeedRow[] = [
  // power-tools (7)
  { title: 'Bosch GBH 2-26 Rotary Hammer', categorySlug: 'power-tools', ratePerDay: 1200, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 3, imageUrl: '/equipment/bosch-gbh-2-26.jpg', description: 'SDS-plus rotary hammer, 800W, ideal for concrete drilling.' },
  { title: 'Makita Angle Grinder 230mm', categorySlug: 'power-tools', ratePerDay: 900, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 4, imageUrl: '/equipment/makita-angle-grinder.jpg', description: '230mm disc, 2200W, for cutting and grinding metal/masonry.' },
  { title: 'DeWalt Circular Saw 185mm', categorySlug: 'power-tools', ratePerDay: 850, county: 'Kiambu', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/dewalt-circular-saw.jpg', description: '185mm blade, 1400W, rip and cross-cut timber.' },
  { title: 'Hilti TE 3000 Breaker', categorySlug: 'power-tools', ratePerDay: 6500, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 1, imageUrl: '/equipment/hilti-te-3000.jpg', description: 'Heavy demolition breaker, 30kg, for concrete slabs.' },
  { title: 'Bosch GWS 750 Grinder', categorySlug: 'power-tools', ratePerDay: 600, county: 'Nakuru', condition: Condition.FAIR, totalUnits: 5, imageUrl: '/equipment/bosch-gws-750.jpg', description: '115mm angle grinder, 750W, light-duty.' },
  { title: 'Makita Jigsaw 4350CT', categorySlug: 'power-tools', ratePerDay: 700, county: 'Mombasa', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/makita-jigsaw.jpg', description: 'Variable speed jigsaw for curved cuts in wood/metal.' },
  { title: 'Stanley Heat Gun 2000W', categorySlug: 'power-tools', ratePerDay: 400, county: 'Nairobi', condition: Condition.NEW, totalUnits: 6, imageUrl: '/equipment/stanley-heat-gun.jpg', description: '2000W heat gun, paint stripping and shrink-wrapping.' },

  // heavy-machinery (7)
  { title: 'JCB 3CX Backhoe Loader', categorySlug: 'heavy-machinery', ratePerDay: 28000, county: 'Kiambu', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/jcb-3cx-backhoe.jpg', description: 'Backhoe loader, 4x4, dig and load on site.' },
  { title: 'Caterpillar 320 Excavator', categorySlug: 'heavy-machinery', ratePerDay: 42000, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 1, imageUrl: '/equipment/cat-320-excavator.jpg', description: '20-tonne tracked excavator with operator.' },
  { title: 'Bomag BW 213 Roller', categorySlug: 'heavy-machinery', ratePerDay: 18000, county: 'Nakuru', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/bomag-bw-213-roller.jpg', description: 'Single-drum vibratory roller for compaction.' },
  { title: 'Komatsu D65 Bulldozer', categorySlug: 'heavy-machinery', ratePerDay: 55000, county: 'Mombasa', condition: Condition.FAIR, totalUnits: 1, imageUrl: '/equipment/komatsu-d65-bulldozer.jpg', description: 'Crawler dozer, 19-tonne, for bulk earthworks.' },
  { title: 'Bobcat S570 Skid Steer', categorySlug: 'heavy-machinery', ratePerDay: 12000, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/bobcat-s570.jpg', description: 'Skid-steer loader with bucket, tight-site capable.' },
  { title: 'Dynapac CA30D Roller', categorySlug: 'heavy-machinery', ratePerDay: 15000, county: 'Kiambu', condition: Condition.GOOD, totalUnits: 1, imageUrl: '/equipment/dynapac-ca30d.jpg', description: 'Soil compaction roller, 12-tonne.' },
  { title: 'Hitachi ZX210 Excavator', categorySlug: 'heavy-machinery', ratePerDay: 38000, county: 'Nakuru', condition: Condition.GOOD, totalUnits: 1, imageUrl: '/equipment/hitachi-zx210.jpg', description: '21-tonne excavator, long-reach option available.' },

  // hand-tools (7)
  { title: 'Spirit Level 1.2m', categorySlug: 'hand-tools', ratePerDay: 300, county: 'Nairobi', condition: Condition.FAIR, totalUnits: 10, imageUrl: '/equipment/spirit-level-12m.jpg', description: '1.2m aluminium spirit level, 3 vials.' },
  { title: 'Stanley Claw Hammer 16oz', categorySlug: 'hand-tools', ratePerDay: 150, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 15, imageUrl: '/equipment/stanley-claw-hammer.jpg', description: '16oz fibreglass-handle claw hammer.' },
  { title: 'Bahco Adjustable Wrench 12"', categorySlug: 'hand-tools', ratePerDay: 200, county: 'Mombasa', condition: Condition.GOOD, totalUnits: 8, imageUrl: '/equipment/bahco-adjustable-wrench.jpg', description: '12-inch adjustable wrench, chrome vanadium.' },
  { title: 'Tape Measure 8m', categorySlug: 'hand-tools', ratePerDay: 100, county: 'Nakuru', condition: Condition.NEW, totalUnits: 20, imageUrl: '/equipment/tape-measure-8m.jpg', description: '8m retractable tape measure, magnetic tip.' },
  { title: 'Bolt Cutter 24"', categorySlug: 'hand-tools', ratePerDay: 250, county: 'Kiambu', condition: Condition.GOOD, totalUnits: 6, imageUrl: '/equipment/bolt-cutter-24.jpg', description: '24-inch bolt cutter, hardened jaws.' },
  { title: 'Pry Bar 1.5m', categorySlug: 'hand-tools', ratePerDay: 200, county: 'Nairobi', condition: Condition.FAIR, totalUnits: 4, imageUrl: '/equipment/pry-bar-15m.jpg', description: '1.5m wrecking bar, forged steel.' },
  { title: 'Hacksaw 12"', categorySlug: 'hand-tools', ratePerDay: 120, county: 'Mombasa', condition: Condition.GOOD, totalUnits: 10, imageUrl: '/equipment/hacksaw-12.jpg', description: '12-inch hacksaw with spare blades.' },

  // lifting-equipment (7)
  { title: '5-Tonne Chain Hoist', categorySlug: 'lifting-equipment', ratePerDay: 2500, county: 'Mombasa', condition: Condition.NEW, totalUnits: 3, imageUrl: '/equipment/chain-hoist-5t.jpg', description: '5-tonne manual chain hoist, 3m lift.' },
  { title: '2-Tonne Lever Hoist', categorySlug: 'lifting-equipment', ratePerDay: 1500, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 4, imageUrl: '/equipment/lever-hoist-2t.jpg', description: '2-tonne lever hoist, 1.5m lift.' },
  { title: '10-Tonne Hydraulic Jack', categorySlug: 'lifting-equipment', ratePerDay: 1800, county: 'Kiambu', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/hydraulic-jack-10t.jpg', description: '10-tonne bottle jack, for heavy lifting.' },
  { title: 'Pallet Truck 2.5T', categorySlug: 'lifting-equipment', ratePerDay: 800, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 5, imageUrl: '/equipment/pallet-truck-25t.jpg', description: '2.5-tonne manual pallet truck.' },
  { title: 'Scissor Lift 8m', categorySlug: 'lifting-equipment', ratePerDay: 9000, county: 'Mombasa', condition: Condition.GOOD, totalUnits: 1, imageUrl: '/equipment/scissor-lift-8m.jpg', description: '8m electric scissor lift, indoor use.' },
  { title: 'Chain Sling 3T', categorySlug: 'lifting-equipment', ratePerDay: 400, county: 'Nakuru', condition: Condition.NEW, totalUnits: 8, imageUrl: '/equipment/chain-sling-3t.jpg', description: '3-tonne 2-leg chain sling, 2m.' },
  { title: 'Beam Trolley 3T', categorySlug: 'lifting-equipment', ratePerDay: 1200, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 3, imageUrl: '/equipment/beam-trolley-3t.jpg', description: '3-tonne beam trolley for I-beam mounting.' },

  // concrete-masonry (6)
  { title: 'Concrete Mixer 400L', categorySlug: 'concrete-masonry', ratePerDay: 4500, county: 'Nakuru', condition: Condition.GOOD, totalUnits: 3, imageUrl: '/equipment/concrete-mixer-400l.jpg', description: '400L diesel concrete mixer, towable.' },
  { title: 'Concrete Vibrator 1.5m', categorySlug: 'concrete-masonry', ratePerDay: 1500, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/concrete-vibrator.jpg', description: '1.5m poker vibrator, petrol engine.' },
  { title: 'Plate Compactor 90kg', categorySlug: 'concrete-masonry', ratePerDay: 2200, county: 'Kiambu', condition: Condition.GOOD, totalUnits: 4, imageUrl: '/equipment/plate-compactor.jpg', description: '90kg plate compactor, petrol.' },
  { title: 'Block Making Machine', categorySlug: 'concrete-masonry', ratePerDay: 7500, county: 'Mombasa', condition: Condition.FAIR, totalUnits: 1, imageUrl: '/equipment/block-making-machine.jpg', description: 'Manual block-making machine, 6-inch moulds.' },
  { title: 'Cement Mixer 200L', categorySlug: 'concrete-masonry', ratePerDay: 3000, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 3, imageUrl: '/equipment/cement-mixer-200l.jpg', description: '200L electric cement mixer.' },
  { title: 'Power Trowel 900mm', categorySlug: 'concrete-masonry', ratePerDay: 3500, county: 'Nakuru', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/power-trowel-900.jpg', description: '900mm walk-behind power trowel.' },

  // safety-access (6)
  { title: 'Aluminium Scaffolding Tower', categorySlug: 'safety-access', ratePerDay: 3800, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 2, imageUrl: '/equipment/aluminium-scaffolding.jpg', description: '6m aluminium scaffolding tower with outriggers.' },
  { title: 'Safety Harness Kit', categorySlug: 'safety-access', ratePerDay: 350, county: 'Mombasa', condition: Condition.NEW, totalUnits: 10, imageUrl: '/equipment/safety-harness.jpg', description: 'Full-body harness with lanyard and karabiner.' },
  { title: 'Hard Hat (Pack of 5)', categorySlug: 'safety-access', ratePerDay: 250, county: 'Nairobi', condition: Condition.NEW, totalUnits: 8, imageUrl: '/equipment/hard-hat-pack.jpg', description: '5x ANSI-rated hard hats, assorted colours.' },
  { title: 'Safety Boots (Pair)', categorySlug: 'safety-access', ratePerDay: 200, county: 'Kiambu', condition: Condition.NEW, totalUnits: 12, imageUrl: '/equipment/safety-boots.jpg', description: 'Steel-toe safety boots, sizes 6–12.' },
  { title: 'Extension Ladder 6m', categorySlug: 'safety-access', ratePerDay: 800, county: 'Nakuru', condition: Condition.GOOD, totalUnits: 4, imageUrl: '/equipment/extension-ladder-6m.jpg', description: '6m aluminium extension ladder.' },
  { title: 'Traffic Cones (Pack of 10)', categorySlug: 'safety-access', ratePerDay: 300, county: 'Nairobi', condition: Condition.GOOD, totalUnits: 6, imageUrl: '/equipment/traffic-cones.jpg', description: '10x reflective traffic cones, 700mm.' },
];

async function main() {
  const categoryIdBySlug = new Map<CategorySlug, number>();
  for (const c of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name },
      create: { name: c.name, slug: c.slug },
    });
    categoryIdBySlug.set(c.slug, row.id);
  }

  const users = [
    { email: 'admin@zana.co.ke', name: 'Zana Admin', password: 'admin123', role: Role.ADMIN, phone: '+254700000001', county: 'Nairobi' },
    { email: 'owner@zana.co.ke', name: 'Mwangi Equipment Ltd', password: 'owner123', role: Role.USER, phone: '+254700000002', county: 'Nairobi' },
    { email: 'renter@zana.co.ke', name: 'Anthony Rentals', password: 'renter123', role: Role.USER, phone: '+254700000003', county: 'Kiambu' },
  ];

  for (const u of users) {
    const hash = await bcrypt.hash(u.password, 10);
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        password: hash,
        role: u.role,
        phone: u.phone,
        county: u.county,
      },
    });
  }

  const owner = await prisma.user.findUnique({ where: { email: 'owner@zana.co.ke' } });
  if (!owner) {
    throw new Error('Owner user owner@zana.co.ke was not found after upsert.');
  }

  for (const item of EQUIPMENT) {
    const categoryId = categoryIdBySlug.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug: ${item.categorySlug}`);
    }

    const existing = await prisma.equipment.findFirst({
      where: { title: item.title, county: item.county, ownerId: owner.id },
    });

    const data = {
      title: item.title,
      description: item.description,
      imageUrl: item.imageUrl,
      categoryId,
      ownerId: owner.id,
      county: item.county,
      ratePerDay: item.ratePerDay,
      condition: item.condition,
      totalUnits: item.totalUnits,
      availableUnits: item.totalUnits,
      status: ListingStatus.APPROVED,
    };

    if (existing) {
      await prisma.equipment.update({ where: { id: existing.id }, data });
    } else {
      await prisma.equipment.create({ data });
    }
  }

  const approvedCount = await prisma.equipment.count({
    where: { status: ListingStatus.APPROVED },
  });
  console.log(`Seeded ${EQUIPMENT.length} equipment listings. Total APPROVED in DB: ${approvedCount}.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
