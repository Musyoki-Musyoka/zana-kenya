import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateEquipmentDto {
  @IsString() title!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() imageUrl?: string;
  @IsInt() categoryId!: number;
  @IsString() county!: string;
  @IsInt() @Min(1) ratePerDay!: number;
  @IsOptional() @IsString() condition?: 'NEW' | 'GOOD' | 'FAIR' | 'WORN';
  @IsOptional() @IsInt() @Min(1) totalUnits?: number;
}
