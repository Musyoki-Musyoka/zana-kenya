import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ShortlistService {
  constructor(private prisma: PrismaService) {}

  async add(userId: number, equipmentId: number) {
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: equipmentId },
      select: { id: true, status: true },
    });
    if (!equipment) throw new NotFoundException('Equipment not found');

    // You can only save listings the public can actually see.
    if (equipment.status !== 'APPROVED') {
      throw new NotFoundException('Equipment not found');
    }

    const existing = await this.prisma.shortlistItem.findUnique({
      where: { userId_equipmentId: { userId, equipmentId } },
    });
    if (existing) {
      throw new ConflictException('This item is already on your shortlist');
    }

    return this.prisma.shortlistItem.create({
      data: { userId, equipmentId },
      include: {
        equipment: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            county: true,
            ratePerDay: true,
          },
        },
      },
    });
  }

  async remove(userId: number, equipmentId: number) {
    const existing = await this.prisma.shortlistItem.findUnique({
      where: { userId_equipmentId: { userId, equipmentId } },
    });
    if (!existing) {
      throw new NotFoundException('This item is not on your shortlist');
    }

    await this.prisma.shortlistItem.delete({ where: { id: existing.id } });
    return { removed: true, equipmentId };
  }

  /** Full cards, not just ids — the /shortlist page renders straight from this. */
  async findMine(userId: number) {
    const rows = await this.prisma.shortlistItem.findMany({
      where: { userId },
      include: {
        equipment: {
          include: {
            category: { select: { id: true, name: true } },
            reviews: { select: { rating: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => {
      const ratings = row.equipment.reviews.map((r) => r.rating);
      const avgRating = ratings.length
        ? ratings.reduce((a, b) => a + b, 0) / ratings.length
        : 0;

      const { reviews, ...equipment } = row.equipment;

      return {
        id: row.id,
        savedAt: row.createdAt,
        equipment: { ...equipment, avgRating, reviewCount: ratings.length },
      };
    });
  }
}
