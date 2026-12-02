import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const categories = [
    { name: 'Power Tools', slug: 'power-tools' },
    { name: 'Heavy Machinery', slug: 'heavy-machinery' },
    { name: 'Hand Tools', slug: 'hand-tools' },
    { name: 'Lifting Equipment', slug: 'lifting-equipment' },
    { name: 'Concrete & Masonry', slug: 'concrete-masonry' },
    { name: 'Safety & Access', slug: 'safety-access' },
  ];
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: {}, create: c });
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
      create: { email: u.email, name: u.name, password: hash, role: u.role, phone: u.phone, county: u.county },
    });
  }
  console.log('Seeded 6 categories and 3 users.');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(async () => { await prisma.$disconnect(); });
