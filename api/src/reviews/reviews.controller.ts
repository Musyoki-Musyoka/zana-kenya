import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';

@Controller('equipment/:equipmentId/reviews')
export class ReviewsController {
  constructor(private reviews: ReviewsService) {}

  @Get()
  list(@Param('equipmentId', ParseIntPipe) equipmentId: number) {
    return this.reviews.findByEquipment(equipmentId);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() req: AuthenticatedRequest,
    @Param('equipmentId', ParseIntPipe) equipmentId: number,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviews.create(req.user.userId, equipmentId, dto);
  }
}
