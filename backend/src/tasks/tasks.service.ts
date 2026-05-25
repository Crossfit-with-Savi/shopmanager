import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../products/product.entity';
import { ActivityLog } from './activity-log.entity';
import { MailService } from '../mail/mail.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Product) private productRepo: Repository<Product>,
    @InjectRepository(ActivityLog) private logRepo: Repository<ActivityLog>,
    private readonly mailService: MailService,
  ) {}

  // Every day at 8:00 AM - check low stock
  @Cron('0 8 * * *')
  async checkLowStockProducts() {
    this.logger.log('Running low stock check...');
    try {
      const lowStock = await this.productRepo
        .createQueryBuilder('p')
        .where('p.stockQty <= p.minStock')
        .andWhere('p.isActive = :a', { a: true })
        .getMany();

      if (lowStock.length > 0) {
        this.logger.warn(`Found ${lowStock.length} low stock products`);
        for (const product of lowStock) {
          await this.mailService.sendLowStockAlert(product.name, product.stockQty);
        }
        await this.log('system', 'LOW_STOCK_CHECK', 'Product', null,
          `Found ${lowStock.length} products with low stock`);
      } else {
        this.logger.log('All products have sufficient stock');
      }
    } catch (err) {
      this.logger.error('Low stock check failed: ' + err.message);
    }
  }

  // Every hour - cleanup old logs (keep 90 days)
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupOldLogs() {
    try {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 90);
      const result = await this.logRepo
        .createQueryBuilder()
        .delete()
        .where('created_at < :cutoff', { cutoff })
        .execute();
      if (result.affected > 0) {
        this.logger.log(`Cleaned up ${result.affected} old log entries`);
      }
    } catch (err) {
      this.logger.error('Log cleanup failed: ' + err.message);
    }
  }

  // Every midnight - daily stats log
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async dailyStatsLog() {
    try {
      const stats = await this.productRepo
        .createQueryBuilder('p')
        .select('COUNT(*)', 'total')
        .addSelect('SUM(p.stockQty)', 'totalQty')
        .getRawOne();

      await this.log('system', 'DAILY_STATS', 'System', null,
        `Daily snapshot: ${stats.total} products, ${stats.totalQty} total units`);

      this.logger.log(`Daily stats logged: ${JSON.stringify(stats)}`);
    } catch (err) {
      this.logger.error('Daily stats log failed: ' + err.message);
    }
  }

  async log(
    source: string,
    action: string,
    entity: string,
    entityId: number | null,
    description: string,
    userId?: number,
    ipAddress?: string,
  ) {
    try {
      const entry = this.logRepo.create({
        userId: userId || null,
        action,
        entity,
        entityId,
        description,
        ipAddress,
      });
      await this.logRepo.save(entry);
    } catch (err) {
      this.logger.error('Failed to save activity log: ' + err.message);
    }
  }
}
