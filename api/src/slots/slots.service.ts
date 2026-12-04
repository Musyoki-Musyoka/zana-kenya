import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSlotDto } from './dto/create-slot.dto.js';

@Injectable()
export class SlotsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateSlotDto) {
    const rental = await this.prisma.rentalRequest.findUnique({
      where: { id: dto.rentalId },
      include: { slot: true },
    });
    if (!rental) throw new NotFoundException('Rental not found');

    // only the person who booked it may choose a collection window
    if (rental.userId !== userId) {
      throw new ForbiddenException('This is not your rental');
    }

    if (rental.status !== 'APPROVED') {
      throw new BadRequestException(
        `You can book a collection window once the rental is APPROVED (it is ${rental.status})`,
      );
    }

    if (rental.slot) {
      throw new ConflictException(
        'This rental already has a collection window',
      );
    }

    // ---- time sanity -------------------------------------------------
    if (dto.startTime >= dto.endTime) {
      throw new BadRequestException('End time must be after the start time');
    }

    // ---- the window must sit inside the rental period -----------------
    const day = new Date(dto.date);
    const startOfDay = new Date(day);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(day);
    endOfDay.setHours(23, 59, 59, 999);

    const rentalStart = new Date(rental.startDate);
    rentalStart.setHours(0, 0, 0, 0);
    const rentalEnd = new Date(rental.endDate);
    rentalEnd.setHours(23, 59, 59, 999);

    if (startOfDay < rentalStart || startOfDay > rentalEnd) {
      throw new BadRequestException(
        'The collection date must fall inside the rental period',
      );
    }

    // ---- overlap check -----------------------------------------------
    // Two windows overlap unless one finishes before the other starts.
    // Equal edges (09:00-11:00 then 11:00-13:00) do NOT overlap — that is
    // back-to-back and it is allowed.
    const sameDay = await this.prisma.collectionSlot.findMany({
      where: { equipmentId: rental.equipmentId, date: day },
    });

    const clash = sameDay.find(
      (s) => dto.startTime < s.endTime && dto.endTime > s.startTime,
    );
    if (clash) {
      throw new ConflictException(
        `That window overlaps an existing collection (${clash.startTime}-${clash.endTime})`,
      );
    }

    return this.prisma.collectionSlot.create({
      data: {
        rentalId: rental.id,
        equipmentId: rental.equipmentId,
        date: day,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
    });
  }

  async findMine(userId: number) {
    return this.prisma.collectionSlot.findMany({
      where: { rental: { userId } },
      include: {
        rental: { select: { id: true, equipmentName: true, status: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }
}
