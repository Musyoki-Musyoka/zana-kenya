import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateListingDetailsDto } from './dto/admin.dto.js';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  /** Every listing, including PENDING ones the public catalog hides. */
  async findAllListings() {
    return this.prisma.equipment.findMany({
      include: {
        owner: { select: { id: true, name: true, email: true } },
        category: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /** Approve or reject a listing. */
  async setListingStatus(
    id: number,
    status: 'PENDING' | 'APPROVED' | 'REJECTED',
  ) {
    const listing = await this.prisma.equipment.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Listing not found');

    if (listing.status === status) {
      throw new BadRequestException(`This listing is already ${status}`);
    }

    return this.prisma.equipment.update({
      where: { id },
      data: { status },
    });
  }

  /** Correct a listing's details — typo fixes, price changes. */
  async updateListing(id: number, dto: UpdateListingDetailsDto) {
    const listing = await this.prisma.equipment.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Listing not found');

    if (
      dto.totalUnits !== undefined &&
      dto.totalUnits < listing.availableUnits
    ) {
      throw new BadRequestException(
        `Cannot set totalUnits below the ${listing.availableUnits} unit(s) currently available`,
      );
    }

    return this.prisma.equipment.update({
      where: { id },
      data: {
        title: dto.title,
        ratePerDay: dto.ratePerDay,
        county: dto.county,
        totalUnits: dto.totalUnits,
      },
    });
  }

  /** All users, without their password hashes. */
  async findAllUsers() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        county: true,
        role: true,
        createdAt: true,
        _count: { select: { listings: true, rentals: true, reviews: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async setUserRole(id: number, role: 'USER' | 'ADMIN') {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.role === role) {
      throw new BadRequestException(`This user is already ${role}`);
    }

    if (user.role === 'ADMIN' && role === 'USER') {
      const admins = await this.prisma.user.count({ where: { role: 'ADMIN' } });
      if (admins <= 1) {
        throw new ConflictException(
          'This is the last admin account — promote somebody else first',
        );
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: { role },
      select: { id: true, email: true, name: true, role: true },
    });
  }

  /** Every collection slot across the platform. */
  async findAllSlots() {
    return this.prisma.collectionSlot.findMany({
      include: {
        rental: {
          select: { id: true, equipmentName: true, userId: true },
        },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async deleteSlot(id: number) {
    const slot = await this.prisma.collectionSlot.findUnique({ where: { id } });
    if (!slot) throw new NotFoundException('Collection window not found');
    await this.prisma.collectionSlot.delete({ where: { id } });
    return { deleted: true, id };
  }

  /**
   * Z-27 — remove a review.
   * Moderation, not deletion of history: the rental keeps its record,
   * only the rating and comment go.
   */
  async deleteReview(id: number) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true } },
        equipment: { select: { id: true, title: true } },
      },
    });
    if (!review) throw new NotFoundException('Review not found');

    await this.prisma.review.delete({ where: { id } });

    return {
      deleted: true,
      id,
      was: {
        rating: review.rating,
        comment: review.comment,
        author: review.author.name,
        equipment: review.equipment.title,
      },
    };
  }
}
