import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, equipmentId: number, dto: CreateReviewDto) {
    const rental = await this.prisma.rentalRequest.findUnique({
      where: { id: dto.rentalId },
      include: { review: true, equipment: true },
    });
    if (!rental) throw new NotFoundException('Rental not found');
    if (rental.userId !== userId)
      throw new ForbiddenException('You can only review your own rentals');
    if (rental.equipmentId !== equipmentId)
      throw new BadRequestException('This rental is for a different item');
    if (rental.status !== 'RETURNED')
      throw new BadRequestException('You can only review a completed rental');
    if (rental.review)
      throw new ConflictException('This rental has already been reviewed');
    if (rental.equipment.ownerId === userId)
      throw new ForbiddenException('You cannot review your own listing');

    return this.prisma.review.create({
      data: {
        rentalId: dto.rentalId,
        equipmentId,
        authorId: userId,
        rating: dto.rating,
        comment: dto.comment,
      },
      include: { author: { select: { id: true, name: true } } },
    });
  }

  async findByEquipment(equipmentId: number) {
    return this.prisma.review.findMany({
      where: { equipmentId },
      include: { author: { select: { id: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
