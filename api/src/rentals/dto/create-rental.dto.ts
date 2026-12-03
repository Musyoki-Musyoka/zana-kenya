import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateRentalDto {
  @IsInt()
  equipmentId!: number;

  @IsInt()
  @Min(1)
  units!: number;

  /** ISO date string, e.g. "2026-12-10" or "2026-12-10T08:00:00Z" */
  @IsDateString()
  startDate!: string;

  /** ISO date string. Must be on or after startDate. */
  @IsDateString()
  endDate!: string;

  @IsOptional() @IsString() deliveryName?: string;
  @IsOptional() @IsString() deliveryPhone?: string;
  @IsOptional() @IsString() deliveryNotes?: string;
}
