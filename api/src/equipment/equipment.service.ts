import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';

type ListQuery = {
  search?: string;
  categoryId?: number;
  county?: string;
  maxPrice?: number;
  available?: boolean;
  page?: number;
  limit?: number;
};

@Injectable()
export class EquipmentService {
  constructor(private prisma: PrismaService) {}

  private withRating(item: any) {
    const { reviews, ...rest } = item;
    const reviewCount = reviews.length;
    const avgRating = reviewCount
      ? Number(
          (reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviewCount).toFixed(1),
        )
      : null;
    return { ...rest, avgRating, reviewCount };
  }

  async findAll(q: ListQuery) {
    const page = Number(q.page) || 1;
    const limit = Math.min(Number(q.limit) || 12, 50);
    const where: any = { status: 'APPROVED' };

    if (q.search) {
      where.OR = [
        { title: { contains: q.search, mode: 'insensitive' } },
        { description: { contains: q.search, mode: 'insensitive' } },
        { county: { contains: q.search, mode: 'insensitive' } },
      ];
    }
    if (q.categoryId) where.categoryId = Number(q.categoryId);
    if (q.county) where.county = { equals: q.county, mode: 'insensitive' };
    if (q.maxPrice) where.ratePerDay = { lte: Number(q.maxPrice) };
    if (q.available === true) where.availableUnits = { gt: 0 };

    const [total, rows] = await Promise.all([
      this.prisma.equipment.count({ where }),
      this.prisma.equipment.findMany({
        where,
        include: {
          category: true,
          owner: { select: { id: true, name: true, county: true } },
          reviews: { select: { rating: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: rows.map((r) => this.withRating(r)),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(id: number) {
    const item = await this.prisma.equipment.findUnique({
      where: { id },
      include: {
        category: true,
        owner: { select: { id: true, name: true, county: true, phone: true } },
        reviews: { select: { rating: true } },
      },
    });
    if (!item) throw new NotFoundException('Equipment not found');
    return this.withRating(item);
  }

  async create(ownerId: number, dto: CreateEquipmentDto) {
    const units = dto.totalUnits ?? 1;
    return this.prisma.equipment.create({
      data: {
        title: dto.title,
        description: dto.description,
        imageUrl: dto.imageUrl,
        categoryId: dto.categoryId,
        county: dto.county,
        ratePerDay: dto.ratePerDay,
        condition: (dto.condition as any) ?? 'GOOD',
        totalUnits: units,
        availableUnits: units,
        ownerId,
        status: 'PENDING',
      },
    });
  }

  async bookedRanges(equipmentId: number) {
    return this.prisma.rentalRequest.findMany({
      where: {
        equipmentId,
        status: { in: ['APPROVED', 'OUT_FOR_DELIVERY', 'DELIVERED'] },
      },
      select: { startDate: true, endDate: true },
    });
  }
}
