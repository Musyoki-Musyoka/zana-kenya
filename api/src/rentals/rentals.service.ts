import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRentalDto } from './dto/create-rental.dto.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Statuses that still hold stock. RETURNED and CANCELLED do not. */
const ACTIVE_RENTAL_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

@Injectable()
export class RentalsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateRentalDto) {
    // ---- 1. the equipment must exist --------------------------------
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: dto.equipmentId },
    });
    if (!equipment) throw new NotFoundException('Equipment not found');

    // ---- 2. listing must be approved --------------------------------
    if (equipment.status !== 'APPROVED') {
      throw new BadRequestException(
        'This listing is not available for rent yet',
      );
    }

    // ---- 3. you cannot rent your own listing ------------------------
    if (equipment.ownerId === userId) {
      throw new ForbiddenException('You cannot rent your own equipment');
    }

    // ---- 4. the date range must make sense --------------------------
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (start < today) {
      throw new BadRequestException('Start date cannot be in the past');
    }
    if (end < start) {
      throw new BadRequestException(
        'End date must be on or after the start date',
      );
    }

    // ---- 5. you cannot ask for more units than exist ----------------
    const units = dto.units;
    if (units > equipment.totalUnits) {
      throw new BadRequestException(
        `Only ${equipment.totalUnits} unit(s) of this equipment exist`,
      );
    }

    // ---- 6. the units must actually be free on those dates ----------
    const overlapping = await this.prisma.rentalRequest.findMany({
      where: {
        equipmentId: equipment.id,
        status: { in: [...ACTIVE_RENTAL_STATUSES] },
        startDate: { lte: end },
        endDate: { gte: start },
      },
      select: { units: true },
    });

    const unitsHeld = overlapping.reduce((sum, r) => sum + r.units, 0);
    if (unitsHeld + units > equipment.totalUnits) {
      throw new ConflictException(
        `Only ${equipment.totalUnits - unitsHeld} unit(s) free on those dates`,
      );
    }

    // ---- 7. the money is computed here, never trusted from the client
    const days = Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / MS_PER_DAY),
    );
    const totalCost = equipment.ratePerDay * units * days;

    // ---- 8. save it, snapshotting the agreed details ----------------
    return this.prisma.rentalRequest.create({
      data: {
        userId,
        equipmentId: equipment.id,
        // Snapshot: a rental is a historical record. If the owner later
        // renames the listing or changes the price, this must not move.
        equipmentName: equipment.title,
        ratePerDay: equipment.ratePerDay,
        units,
        startDate: start,
        endDate: end,
        dueDate: end,
        totalCost,
        deliveryName: dto.deliveryName,
        deliveryPhone: dto.deliveryPhone,
        deliveryNotes: dto.deliveryNotes,
      },
      include: {
        equipment: {
          select: { id: true, title: true, imageUrl: true, county: true },
        },
      },
    });
  }

  async findMine(userId: number) {
    return this.prisma.rentalRequest.findMany({
      where: { userId },
      include: {
        equipment: {
          select: { id: true, title: true, imageUrl: true, county: true },
        },
        slot: true,
        review: { select: { id: true, rating: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
