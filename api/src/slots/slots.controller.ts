import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { SlotsService } from './slots.service.js';
import { CreateSlotDto } from './dto/create-slot.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';

@Controller('slots')
@UseGuards(JwtAuthGuard)
export class SlotsController {
  constructor(private slots: SlotsService) {}

  @Post()
  create(@Req() req: AuthenticatedRequest, @Body() dto: CreateSlotDto) {
    return this.slots.create(req.user.userId, dto);
  }

  @Get('me')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.slots.findMine(req.user.userId);
  }
}
