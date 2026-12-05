
import {
  PrismaClient,
  Condition,
  ListingStatus,
  RentalStatus,
} from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting review seed...');

  // 1. Retrieve existing users
  const owner = await prisma.user.findUnique({
    where: { email: 'owner@zana.co.ke' },
  });

  const renter = await prisma.user.findUnique({
    where: { email: 'renter@zana.co.ke' },
  });

  if (!owner || !renter) {
    throw new Error('Required users not found. Run seed.ts first.');
  }

  // 2. Retrieve existing categories
  const categorySlugs = [
    'power-tools',
    'heavy-machinery',
    'hand-tools',
    'lifting-equipment',
    'concrete-masonry',
    'safety-access',
  ];

  const categories = await prisma.category.findMany({
    where: { slug: { in: categorySlugs } },
  });

  const categoryMap = new Map(
    categories.map((category) => [category.slug, category.id]),
  );

  for (const slug of categorySlugs) {
    if (!categoryMap.has(slug)) {
      throw new Error(`Category not found: ${slug}`);
    }
  }

  // 3. Equipment listings
  const equipmentData = [
    {
      title: 'Bosch Professional Cordless Drill',
      description: 'Professional cordless drill suitable for construction and household projects.',
      categorySlug: 'power-tools',
      county: 'Nairobi',
      ratePerDay: 800,
      condition: Condition.GOOD,
    },
    {
      title: 'Concrete Mixer Machine',
      description: 'Reliable concrete mixer for small and medium construction projects.',
      categorySlug: 'heavy-machinery',
      county: 'Kiambu',
      ratePerDay: 2500,
      condition: Condition.GOOD,
    },
    {
      title: 'Professional Hand Tool Set',
      description: 'A comprehensive collection of essential construction hand tools.',
      categorySlug: 'hand-tools',
      county: 'Nairobi',
      ratePerDay: 500,
      condition: Condition.NEW,
    },
    {
      title: 'Hydraulic Floor Jack',
      description: 'Heavy-duty hydraulic lifting equipment for workshop and construction use.',
      categorySlug: 'lifting-equipment',
      county: 'Machakos',
      ratePerDay: 1200,
      condition: Condition.GOOD,
    },
    {
      title: 'Electric Concrete Breaker',
      description: 'Electric demolition hammer for breaking concrete and masonry.',
      categorySlug: 'concrete-masonry',
      county: 'Nairobi',
      ratePerDay: 1800,
      condition: Condition.FAIR,
    },
    {
      title: 'Industrial Safety Harness',
      description: 'Safety harness designed for elevated construction and maintenance work.',
      categorySlug: 'safety-access',
      county: 'Kiambu',
      ratePerDay: 400,
      condition: Condition.GOOD,
    },
  ];

  const equipmentRecords = [];

  for (const item of equipmentData) {
    const { categorySlug, ...equipment } = item;

    const data = {
      ...equipment,
      categoryId: categoryMap.get(categorySlug)!,
      ownerId: owner.id,
      status: ListingStatus.APPROVED,
      totalUnits: 1,
      availableUnits: 1,
    };

    const existing = await prisma.equipment.findFirst({
      where: {
        title: equipment.title,
        ownerId: owner.id,
      },
    });

    const record = existing
      ? await prisma.equipment.update({
          where: { id: existing.id },
          data,
        })
      : await prisma.equipment.create({ data });

    equipmentRecords.push(record);
  }

  console.log('Created/updated 6 equipment listings.');

  // 4. Review data
  const reviewData = [
    { equipmentIndex: 0, rating: 5, comment: 'Excellent drill. Worked perfectly throughout the project.' },
    { equipmentIndex: 0, rating: 4, comment: 'Good performance and easy to operate. Would rent again.' },
    { equipmentIndex: 0, rating: 5, comment: 'Very reliable equipment. Saved us a lot of time.' },
    { equipmentIndex: 0, rating: 4, comment: 'Good condition and straightforward collection process.' },

    { equipmentIndex: 1, rating: 5, comment: 'Mixer performed exceptionally well. Highly recommended.' },
    { equipmentIndex: 1, rating: 4, comment: 'Worked well and was worth the rental price.' },
    { equipmentIndex: 1, rating: 5, comment: 'Great machine. Made our concrete work much easier.' },
    { equipmentIndex: 1, rating: 4, comment: 'Reliable and productive throughout the rental period.' },

    { equipmentIndex: 2, rating: 5, comment: 'The tools were in excellent condition and very useful.' },
    { equipmentIndex: 2, rating: 4, comment: 'Good collection of tools. Everything worked as expected.' },
    { equipmentIndex: 2, rating: 5, comment: 'Exactly what we needed for the job.' },

    { equipmentIndex: 3, rating: 4, comment: 'Solid lifting equipment. Handled the workload well.' },
    { equipmentIndex: 3, rating: 5, comment: 'Very effective and easy to use.' },
    { equipmentIndex: 3, rating: 4, comment: 'Good equipment and smooth rental experience.' },

    { equipmentIndex: 4, rating: 5, comment: 'Powerful breaker. Made demolition work much faster.' },
    { equipmentIndex: 4, rating: 4, comment: 'Performed well, even on tough concrete.' },
    { equipmentIndex: 4, rating: 5, comment: 'Excellent tool. Would definitely recommend it.' },

    { equipmentIndex: 5, rating: 5, comment: 'Comfortable, secure and in great condition.' },
    { equipmentIndex: 5, rating: 4, comment: 'Good quality safety equipment.' },
    { equipmentIndex: 5, rating: 5, comment: 'Reliable safety harness. Exactly as described.' },
  ];

  // 5. Create returned rentals and their reviews
  for (let i = 0; i < reviewData.length; i++) {
    const reviewDataItem = reviewData[i];
    const equipment = equipmentRecords[reviewDataItem.equipmentIndex];

    const startDate = new Date(Date.UTC(2026, 0, 1 + i * 3));

    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 2);

    const existingRental = await prisma.rentalRequest.findFirst({
      where: {
        userId: renter.id,
        equipmentId: equipment.id,
        startDate,
        endDate,
      },
    });

    const rentalData = {
      userId: renter.id,
      equipmentId: equipment.id,
      equipmentName: equipment.title,
      ratePerDay: equipment.ratePerDay,
      units: 1,
      startDate,
      endDate,
      dueDate: endDate,
      returnDate: endDate,
      totalCost: equipment.ratePerDay * 3,
      status: RentalStatus.RETURNED,
    };

    const rental = existingRental
      ? await prisma.rentalRequest.update({
          where: { id: existingRental.id },
          data: {
            status: RentalStatus.RETURNED,
            returnDate: endDate,
          },
        })
      : await prisma.rentalRequest.create({
          data: rentalData,
        });

    // 6. Create or update the review
    await prisma.review.upsert({
      where: { rentalId: rental.id },
      update: {
        rating: reviewDataItem.rating,
        comment: reviewDataItem.comment,
        equipmentId: equipment.id,
        authorId: renter.id,
      },
      create: {
        rentalId: rental.id,
        equipmentId: equipment.id,
        authorId: renter.id,
        rating: reviewDataItem.rating,
        comment: reviewDataItem.comment,
      },
    });

    console.log(`Seeded review ${i + 1}/20`);
  }

  console.log('\nReview seed completed successfully!');
  console.log('6 equipment listings');
  console.log('20 returned rentals');
  console.log('20 reviews');
}

main()
  .catch((error) => {
    console.error('Review seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
