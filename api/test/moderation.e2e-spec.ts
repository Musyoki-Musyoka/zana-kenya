import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

/**
 * Z-68 — the moderation boundary.
 *
 * A listing created through the public API is born PENDING. The public
 * catalog must not show it; the admin list must. Approving it must be the
 * only thing that makes it visible.
 *
 * This is the highest-value thing in the app to test: if the filter ever
 * regresses, unapproved junk appears on the storefront and nobody notices
 * until a customer does.
 */
describe('Moderation — PENDING listings (e2e)', () => {
  const prisma = new PrismaClient();
  const stamp = Date.now();
  const PREFIX = `E2E Moderation Rig ${stamp}`;

  let app: INestApplication<App>;
  let ownerToken: string;
  let adminToken: string;
  let renterToken: string;
  let categoryId: number;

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

  const createListing = async (title: string): Promise<number> => {
    const res = await http()
      .post('/equipment')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title,
        description: 'Created by the moderation e2e test.',
        imageUrl: '/equipment/jcb-3cx-backhoe.jpg',
        categoryId,
        county: 'Nairobi',
        ratePerDay: 1000,
        condition: 'GOOD',
        totalUnits: 1,
      });
    expect(res.status).toBe(201);
    return res.body.id as number;
  };

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    // Mirror main.ts. Without this the test app skips DTO validation and
    // would pass where production rejects.
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();

    [ownerToken, adminToken, renterToken] = await Promise.all([
      login('owner@zana.co.ke', 'owner123'),
      login('admin@zana.co.ke', 'admin123'),
      login('renter@zana.co.ke', 'renter123'),
    ]);

    const cats = await http().get('/categories').expect(200);
    expect(Array.isArray(cats.body)).toBe(true);
    expect(cats.body.length).toBeGreaterThan(0);
    categoryId = cats.body[0].id;
  });

  afterAll(async () => {
    // Leave the database as we found it.
    await prisma.equipment.deleteMany({ where: { title: { startsWith: PREFIX } } });
    await prisma.$disconnect();
    if (app) await app.close();
  });

  it('creates a listing as PENDING, not APPROVED', async () => {
    const id = await createListing(`${PREFIX} A`);

    const row = await prisma.equipment.findUnique({ where: { id } });
    expect(row).not.toBeNull();
    expect(row!.status).toBe('PENDING');
  });

  it('keeps a PENDING listing out of the public catalog', async () => {
    const title = `${PREFIX} B`;
    await createListing(title);

    // search is scoped to our unique prefix, so seeded data cannot leak in
    const res = await http().get('/equipment').query({ search: PREFIX }).expect(200);

    expect(res.body.meta.total).toBe(0);
    expect(res.body.data).toHaveLength(0);
  });

  it('shows the same PENDING listing to an admin', async () => {
    const res = await http()
      .get('/admin/equipment')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const mine = res.body.filter((e: { title: string }) =>
      e.title.startsWith(PREFIX),
    );
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((e: { status: string }) => e.status === 'PENDING')).toBe(true);
  });

  it('makes the listing public only after admin approval', async () => {
    const title = `${PREFIX} C`;
    const id = await createListing(title);

    const before = await http().get('/equipment').query({ search: title }).expect(200);
    expect(before.body.meta.total).toBe(0);

    const approved = await http()
      .patch(`/admin/equipment/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' })
      .expect(200);
    expect(approved.body.status).toBe('APPROVED');

    const after = await http().get('/equipment').query({ search: title }).expect(200);
    expect(after.body.meta.total).toBe(1);
    expect(after.body.data[0].id).toBe(id);
    expect(after.body.data[0].title).toBe(title);
  });

  it('keeps a REJECTED listing out of the public catalog for good', async () => {
    const title = `${PREFIX} D`;
    const id = await createListing(title);

    await http()
      .patch(`/admin/equipment/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED' })
      .expect(200);

    const res = await http().get('/equipment').query({ search: title }).expect(200);
    expect(res.body.meta.total).toBe(0);

    // ...but it is still on record for the admin
    const adminView = await http()
      .get('/admin/equipment')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    const row = adminView.body.find((e: { id: number }) => e.id === id);
    expect(row.status).toBe('REJECTED');
  });

  it('refuses a double approval with 400, not a silent no-op', async () => {
    const id = await createListing(`${PREFIX} E`);

    await http()
      .patch(`/admin/equipment/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' })
      .expect(200);

    const again = await http()
      .patch(`/admin/equipment/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    expect(again.status).toBe(400);
    expect(String(again.body.message)).toContain('already');
  });

  it('guards the moderation power: 401 without a token, 403 as a renter', async () => {
    await http()
      .get('/admin/equipment')
      .expect(401);

    await http()
      .get('/admin/equipment')
      .set('Authorization', `Bearer ${renterToken}`)
      .expect(403);

    await http()
      .patch('/admin/equipment/1')
      .set('Authorization', `Bearer ${renterToken}`)
      .send({ status: 'APPROVED' })
      .expect(403);

    await http()
      .post('/equipment')
      .send({ title: 'anonymous listing attempt' })
      .expect(401);
  });
});
