import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from '../products/product.entity';
import { ActivityLog } from './activity-log.entity';
import { TasksService } from './tasks.service';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [TypeOrmModule.forFeature([Product, ActivityLog]), MailModule],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
