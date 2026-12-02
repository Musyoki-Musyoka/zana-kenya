import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { EquipmentService } from './equipment.service.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';

@Controller('equipment')
export class EquipmentController {
  constructor(private equipment: EquipmentService) {}

  @Get()
  findAll(
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('county') county?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('available') available?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.equipment.findAll({
      search,
      categoryId: categoryId ? Number(categoryId) : undefined,
      county,
      maxPrice: maxPrice ? Number(maxPrice) : undefined,
      available: available === 'true' ? true : undefined,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.equipment.findOne(id);
  }

  @Get(':id/booked-dates')
  bookedDates(@Param('id', ParseIntPipe) id: number) {
    return this.equipment.bookedRanges(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateEquipmentDto) {
    return this.equipment.create(req.user.userId, dto);
  }
}
