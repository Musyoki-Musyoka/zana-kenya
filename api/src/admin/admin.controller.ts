import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service.js';
import {
  UpdateListingDetailsDto,
  UpdateListingDto,
  UpdateUserRoleDto,
} from './dto/admin.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

/**
 * Every route here is admin-only. The guard is the door; the UI hiding a
 * button is decoration. Anyone with curl can call any endpoint.
 */
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private admin: AdminService) {}

  // ---- listings -----------------------------------------------------
  @Get('equipment')
  findAllListings() {
    return this.admin.findAllListings();
  }

  /** Approve or reject. This is what makes a PENDING listing rentable. */
  @Patch('equipment/:id')
  setListingStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateListingDto,
  ) {
    return this.admin.setListingStatus(id, dto.status);
  }

  @Patch('equipment/:id/details')
  updateListing(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateListingDetailsDto,
  ) {
    return this.admin.updateListing(id, dto);
  }

  // ---- users --------------------------------------------------------
  @Get('users')
  findAllUsers() {
    return this.admin.findAllUsers();
  }

  @Patch('users/:id/role')
  setUserRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserRoleDto,
  ) {
    return this.admin.setUserRole(id, dto.role);
  }

  // ---- collection windows -------------------------------------------
  @Get('slots')
  findAllSlots() {
    return this.admin.findAllSlots();
  }

  @Delete('slots/:id')
  deleteSlot(@Param('id', ParseIntPipe) id: number) {
    return this.admin.deleteSlot(id);
  }

  // ---- reviews (Z-27) -----------------------------------------------
  @Delete('reviews/:id')
  deleteReview(@Param('id', ParseIntPipe) id: number) {
    return this.admin.deleteReview(id);
  }
}
