import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { EquipmentModule } from './equipment/equipment.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { RentalsModule } from './rentals/rentals.module.js';
import { SlotsModule } from './slots/slots.module.js';
import { AdminModule } from './admin/admin.module.js';
import { ShortlistModule } from './shortlist/shortlist.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CategoriesModule,
    EquipmentModule,
    ReviewsModule,
    RentalsModule,
    SlotsModule,
    AdminModule,
    ShortlistModule,
  ],
})
export class AppModule {}
