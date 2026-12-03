import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { RentalsService } from './rentals.service.js';
import { CreateRentalDto } from './dto/create-rental.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';

@Controller('rentals')
@UseGuards(JwtAuthGuard)
export class RentalsController {
  constructor(private rentals: RentalsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateRentalDto) {
    return this.rentals.create(req.user.userId, dto);
  }

  @Get('me')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.rentals.findMine(req.user.userId);
  }
}
