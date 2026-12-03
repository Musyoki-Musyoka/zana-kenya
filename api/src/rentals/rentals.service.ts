import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateRentalDto } from './dto/create-rental.dto.js';
import type { RentalStatus } from './dto/update-rental-status.dto.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Statuses that still hold stock. RETURNED and CANCELLED do not. */
const ACTIVE_RENTAL_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
] as const;

/**
 * The only moves the state machine allows.
 * Anything not listed here is a 400 — including going backwards.
 */
const ALLOWED_TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  REQUESTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: ['RETURNED'],
  RETURNED: [],
  CANCELLED: [],
};

/**
 * Z-18 — late fee.
 * A rental is late from the day AFTER it was due. Each late day costs
 * the daily rate for every unit that was out.
 */
export function calculateLateFee(
  dueDate: Date,
  returnedAt: Date,
  ratePerDay: number,
  units: number,
): { lateDays: number; fineAmount: number } {
  const msPerDay = 24 * 60 * 60 * 1000;

  const due = new Date(dueDate);
  due.setHours(23, 59, 59, 999); // still on time all through the due day

  if (returnedAt <= due) return { lateDays: 0, fineAmount: 0 };

  const lateDays = Math.ceil((returnedAt.getTime() - due.getTime()) / msPerDay);
  return { lateDays, fineAmount: lateDays * ratePerDay * units };
}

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

  /**
   * Z-17 — move a rental through its lifecycle and keep the equipment's
   * available stock in step. Both writes happen in ONE transaction: if the
   * stock update fails, the status change rolls back with it.
   */
  async updateStatus(rentalId: number, next: RentalStatus) {
    const rental = await this.prisma.rentalRequest.findUnique({
      where: { id: rentalId },
      include: { equipment: { select: { id: true, availableUnits: true } } },
    });
    if (!rental) throw new NotFoundException('Rental not found');

    const current = rental.status as RentalStatus;

    if (current === next) {
      throw new BadRequestException(`This rental is already ${next}`);
    }

    const allowed = ALLOWED_TRANSITIONS[current];
    if (!allowed.includes(next)) {
      throw new BadRequestException(
        `Cannot go from ${current} to ${next}. Allowed: ${
          allowed.length ? allowed.join(', ') : 'nothing — this is final'
        }`,
      );
    }

    // How the equipment's available stock must move.
    let stockDelta = 0;
    if (next === 'APPROVED') stockDelta = -rental.units;
    if (next === 'RETURNED') stockDelta = +rental.units;
    if (next === 'CANCELLED' && current === 'APPROVED') stockDelta = +rental.units;

    // Z-18 — if it is coming back, work out what it owes first.
    const returnedAt = new Date();
    const { lateDays, fineAmount } =
      next === 'RETURNED'
        ? calculateLateFee(
            rental.dueDate,
            returnedAt,
            rental.ratePerDay,
            rental.units,
          )
        : { lateDays: 0, fineAmount: rental.fineAmount };

    return this.prisma.$transaction(async (tx) => {
      // Guard: never let stock go below zero.
      if (stockDelta < 0) {
        const fresh = await tx.equipment.findUnique({
          where: { id: rental.equipmentId },
          select: { availableUnits: true, totalUnits: true },
        });
        if (!fresh || fresh.availableUnits + stockDelta < 0) {
          throw new ConflictException(
            'Not enough units available to approve this rental',
          );
        }
      }

      if (stockDelta !== 0) {
        await tx.equipment.update({
          where: { id: rental.equipmentId },
          data: { availableUnits: { increment: stockDelta } },
        });
      }

      return tx.rentalRequest.update({
        where: { id: rentalId },
        data: {
          status: next,
          // stamped the moment it comes back
          returnDate: next === 'RETURNED' ? returnedAt : undefined,
          // Z-18 — 0 unless it came back late
          fineAmount: next === 'RETURNED' ? fineAmount : undefined,
        },
        include: {
          equipment: {
            select: {
              id: true,
              title: true,
              availableUnits: true,
              totalUnits: true,
            },
          },
        },
      });
    }).then((updated) => ({
      ...updated,
      // computed for the client's benefit; the stored truth is fineAmount
      lateDays,
    }));
  }

  async findAll() {
    return this.prisma.rentalRequest.findMany({
      include: {
        user: { select: { id: true, name: true, email: true } },
        equipment: { select: { id: true, title: true, county: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
