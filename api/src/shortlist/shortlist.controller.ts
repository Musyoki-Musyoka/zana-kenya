import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ShortlistService } from './shortlist.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/authenticated-request.js';

@Controller('shortlist')
@UseGuards(JwtAuthGuard)
export class ShortlistController {
  constructor(private shortlist: ShortlistService) {}

  /** The /shortlist page. Declared before :equipmentId so it is not eaten by it. */
  @Get('me')
  findMine(@Req() req: AuthenticatedRequest) {
    return this.shortlist.findMine(req.user.userId);
  }

  @Post(':equipmentId')
  add(
    @Req() req: AuthenticatedRequest,
    @Param('equipmentId', ParseIntPipe) equipmentId: number,
  ) {
    return this.shortlist.add(req.user.userId, equipmentId);
  }

  @Delete(':equipmentId')
  remove(
    @Req() req: AuthenticatedRequest,
    @Param('equipmentId', ParseIntPipe) equipmentId: number,
  ) {
    return this.shortlist.remove(req.user.userId, equipmentId);
  }
}
