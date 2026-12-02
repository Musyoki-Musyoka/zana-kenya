import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { EquipmentModule } from './equipment/equipment.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CategoriesModule,
    EquipmentModule,
    ReviewsModule,
  ],
})
export class AppModule {}
