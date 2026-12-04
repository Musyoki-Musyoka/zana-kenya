import { IsIn } from 'class-validator';

export const RENTAL_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'RETURNED',
  'CANCELLED',
] as const;

export type RentalStatus = (typeof RENTAL_STATUSES)[number];

export class UpdateRentalStatusDto {
  @IsIn([...RENTAL_STATUSES])
  status!: RentalStatus;
}
