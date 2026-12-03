import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateListingDto {
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status!: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export class UpdateListingDetailsDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsInt() @Min(1) ratePerDay?: number;
  @IsOptional() @IsString() county?: string;
  @IsOptional() @IsInt() @Min(1) totalUnits?: number;
}

export class UpdateUserRoleDto {
  @IsIn(['USER', 'ADMIN'])
  role!: 'USER' | 'ADMIN';
}

export class AdminSlotDto {
  @IsInt() rentalId!: number;
  @IsOptional() @IsString() date?: string;
  @IsOptional() @IsString() startTime?: string;
  @IsOptional() @IsString() endTime?: string;
}
