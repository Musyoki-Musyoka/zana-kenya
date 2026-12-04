import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

/**
 * Z-71 — the review gate.
 *
 * A rating is only meaningful if it comes from somebody who actually rented
 * the thing and returned it. This suite walks a rental through the whole
 * status graph and proves that every shortcut is refused.
 *
 * Status chain: REQUESTED -> APPROVED -> OUT_FOR_DELIVERY -> DELIVERED -> RETURNED
 *
 * Every test builds its own listing. A listing has finite units, so reusing
 * one would make the second booking fail on stock — correctly — and hide the
 * behaviour the test is actually about.
 */
describe('Reviews — only from your own RETURNED rental (e2e)', () => {
  const prisma = new PrismaClient();
  const stamp = Date.now();
  const PREFIX = `E2E Review Rig ${stamp}`;

  // Far enough out that the seeded rentals cannot overlap these dates.
  const START = '2027-03-01T08:00:00.000Z';
  const END = '2027-03-03T08:00:00.000Z';

  let app: INestApplication<App>;
  let adminToken: string;
  let ownerToken: string;
  let renterToken: string;
  let categoryId: number;

  /** every listing this run created, so cleanup can find them all */
  const created: number[] = [];

  const http = () => request(app.getHttpServer());

  const login = async (email: string, password: string): Promise<string> => {
    const res = await http().post('/auth/login').send({ email, password });
    if (!res.body?.access_token) {
      throw new Error(
        `Login failed for ${email}: ${res.status} ${JSON.stringify(res.body)}`,
      );
    }
    return res.body.access_token as string;
  };

  /** Create an APPROVED listing owned by owner@zana.co.ke. */
  const makeListing = async (label: string): Promise<number> => {
    const created_ = await http()
      .post('/equipment')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: `${PREFIX} ${label}`,
        description: 'Created by the reviews e2e test.',
        imageUrl: '/equipment/jcb-3cx-backhoe.jpg',
        categoryId,
        county: 'Nairobi',
        ratePerDay: 2000,
        condition: 'GOOD',
        totalUnits: 1,
      });
    expect(created_.status).toBe(201);

    const id = created_.body.id as number;
    created.push(id);

    const approved = await http()
      .patch(`/admin/equipment/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });
    expect(approved.status).toBe(200);

    return id;
  };

  /** Rent a listing as the renter. Returns the rental id, still REQUESTED. */
  const makeRental = async (equipmentId: number): Promise<number> => {
    const res = await http()
      .post('/rentals')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ equipmentId, units: 1, startDate: START, endDate: END });
    if (res.status !== 201) {
      throw new Error(
        `Could not create rental: ${res.status} ${JSON.stringify(res.body)}`,
      );
    }
    return res.body.id as number;
  };

  /** Walk a rental from REQUESTED to RETURNED, as the admin. */
  const walkToReturned = async (rentalId: number): Promise<void> => {
    for (const status of [
      'APPROVED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
      'RETURNED',
    ]) {
      const res = await http()
        .patch(`/rentals/${rentalId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe(status);
    }
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    [adminToken, ownerToken, renterToken] = await Promise.all([
      login('admin@zana.co.ke', 'admin123'),
      login('owner@zana.co.ke', 'owner123'),
      login('renter@zana.co.ke', 'renter123'),
    ]);

    const cats = await http().get('/categories').expect(200);
    categoryId = cats.body[0].id;
  });

  afterAll(async () => {
    if (created.length) {
      await prisma.review.deleteMany({ where: { equipmentId: { in: created } } });
      await prisma.collectionSlot.deleteMany({
        where: { rental: { equipmentId: { in: created } } },
      });
      await prisma.rentalRequest.deleteMany({
        where: { equipmentId: { in: created } },
      });
      await prisma.equipment.deleteMany({ where: { id: { in: created } } });
    }
    await prisma.$disconnect();
    if (app) await app.close();
  });

  it('refuses a review on a rental that has not been returned', async () => {
    const listing = await makeListing('early');
    const rentalId = await makeRental(listing);

    const res = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 5, comment: 'Too early.' });

    expect(res.status).toBe(400);
    expect(String(res.body.message)).toContain('completed rental');
  });

  it("refuses a review on somebody else's rental with 403", async () => {
    const listing = await makeListing('other-user');
    const rentalId = await makeRental(listing);

    // owner@zana.co.ke did not rent this; the renter did.
    const res = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ rentalId, rating: 5, comment: 'Not mine.' });

    expect(res.status).toBe(403);
    expect(String(res.body.message)).toContain('your own rentals');
  });

  it('refuses a rental id that does not exist with 404', async () => {
    const listing = await makeListing('ghost-rental');

    const res = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId: 99999999, rating: 5 });

    expect(res.status).toBe(404);
  });

  it('refuses a review posted against the wrong listing', async () => {
    const rentedListing = await makeListing('wrong-a');
    const otherListing = await makeListing('wrong-b');
    const rentalId = await makeRental(rentedListing);
    await walkToReturned(rentalId);

    // the rental is for rentedListing, but we post it to otherListing
    const res = await http()
      .post(`/equipment/${otherListing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 4, comment: 'Wrong listing.' });

    expect(res.status).toBe(400);
    expect(String(res.body.message)).toContain('different item');
  });

  it('accepts a review once the rental is RETURNED, and stores the author', async () => {
    const listing = await makeListing('happy-path');
    const rentalId = await makeRental(listing);
    await walkToReturned(rentalId);

    const res = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        rentalId,
        rating: 5,
        comment: 'Delivered on time, machine ran perfectly.',
      });

    expect(res.status).toBe(201);
    expect(res.body.rating).toBe(5);
    expect(res.body.rentalId).toBe(rentalId);
    expect(res.body.equipmentId).toBe(listing);
    expect(res.body.author).toBeDefined();
    expect(res.body.author.name).toBe('Anthony Rentals');
    // the password hash must never travel with the author
    expect(JSON.stringify(res.body)).not.toContain('$2b$');
  });

  it('refuses a second review for the same rental with 409', async () => {
    const listing = await makeListing('duplicate');
    const rentalId = await makeRental(listing);
    await walkToReturned(rentalId);

    await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 4, comment: 'First.' })
      .expect(201);

    const second = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 1, comment: 'Second, trying my luck.' });

    expect(second.status).toBe(409);
    expect(String(second.body.message)).toContain('already been reviewed');
  });

  it('rejects ratings outside 1-5 and a missing rentalId', async () => {
    const listing = await makeListing('bad-ratings');
    const rentalId = await makeRental(listing);
    await walkToReturned(rentalId);

    const tooHigh = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 6 });
    expect(tooHigh.status).toBe(400);

    const tooLow = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 0 });
    expect(tooLow.status).toBe(400);

    const noRental = await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rating: 5 });
    expect(noRental.status).toBe(400);
  });

  it('requires a token to review at all', async () => {
    const listing = await makeListing('anonymous');

    const res = await http()
      .post(`/equipment/${listing}/reviews`)
      .send({ rentalId: 1, rating: 5 });

    expect(res.status).toBe(401);
  });

  it('feeds the published rating: the review shows on the listing', async () => {
    const listing = await makeListing('published-rating');
    const rentalId = await makeRental(listing);
    await walkToReturned(rentalId);

    await http()
      .post(`/equipment/${listing}/reviews`)
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ rentalId, rating: 5, comment: 'Ran the JCB all week.' })
      .expect(201);

    const list = await http().get(`/equipment/${listing}/reviews`).expect(200);
    expect(Array.isArray(list.body)).toBe(true);
    expect(list.body.length).toBe(1);
    expect(list.body[0].rating).toBe(5);

    const detail = await http().get(`/equipment/${listing}`).expect(200);
    expect(detail.body.reviewCount).toBe(1);
    expect(detail.body.avgRating).toBe(5);
  });
});
