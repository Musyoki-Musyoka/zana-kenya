
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

describe('Zana API (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let renterToken: string;
  let adminRole: string;
  let equipmentId: number;
  let units: number;

  const createdRentalIds: number[] = [];

  const adminCredentials = {
    email: 'admin@zana.co.ke',
    password: 'admin123',
  };

  const renterCredentials = {
    email: 'renter@zana.co.ke',
    password: 'renter123',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Log in as admin.
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send(adminCredentials)
      .expect(201);

    adminToken = adminLogin.body.access_token;
    adminRole = adminLogin.body.user.role;

    // Log in as renter.
    const renterLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send(renterCredentials)
      .expect(201);

    renterToken = renterLogin.body.access_token;

    const renterId = renterLogin.body.user.id;

    // Fetch listings through the admin endpoint.
    const listingsResponse = await request(app.getHttpServer())
      .get('/admin/equipment')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Find an approved listing that the renter does not own.
    const listing = listingsResponse.body.find(
      (item: any) =>
        item.status === 'APPROVED' &&
        item.owner?.id !== renterId &&
        item.totalUnits >= 1,
    );

    if (!listing) {
      throw new Error(
        'No approved equipment listing available for E2E booking tests.',
      );
    }

    equipmentId = listing.id;
    units = listing.totalUnits;
  });

  afterAll(async () => {
    if (app) {
      // Remove only rentals created by this test suite.
      if (createdRentalIds.length > 0) {
        const prisma = app.get(PrismaService);

        await prisma.rentalRequest.deleteMany({
          where: {
            id: { in: createdRentalIds },
          },
        });
      }

      await app.close();
    }
  });

  it('allows an admin to log in', () => {
    expect(adminToken).toBeTruthy();
    expect(adminRole).toBe('ADMIN');
  });

  it('allows an admin to access the rentals endpoint', async () => {
    await request(app.getHttpServer())
      .get('/rentals')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('prevents a renter from accessing the admin-only rentals endpoint', async () => {
    await request(app.getHttpServer())
      .get('/rentals')
      .set('Authorization', `Bearer ${renterToken}`)
      .expect(403);
  });

  it('rejects overlapping bookings but accepts back-to-back bookings', async () => {
    // Far-future dates avoid interfering with ordinary seeded bookings.
    const firstBooking = await request(app.getHttpServer())
      .post('/rentals')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        equipmentId,
        units,
        startDate: '2099-01-10',
        endDate: '2099-01-12',
      })
      .expect(201);

    createdRentalIds.push(firstBooking.body.id);

    // This booking overlaps the first booking on January 12.
    await request(app.getHttpServer())
      .post('/rentals')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        equipmentId,
        units,
        startDate: '2099-01-12',
        endDate: '2099-01-14',
      })
      .expect(409);

    // This booking starts the day after the first booking ends.
    const backToBackBooking = await request(app.getHttpServer())
      .post('/rentals')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({
        equipmentId,
        units,
        startDate: '2099-01-13',
        endDate: '2099-01-15',
      })
      .expect(201);

    createdRentalIds.push(backToBackBooking.body.id);
  });
});
