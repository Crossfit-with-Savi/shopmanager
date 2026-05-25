import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { Order } from '../orders/order.entity';
import { OrderItem } from '../orders/order-item.entity';
import { Product } from '../products/product.entity';
import { Customer } from '../customers/customer.entity';

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    @InjectRepository(Order)     private orderRepo: Repository<Order>,
    @InjectRepository(OrderItem) private itemRepo: Repository<OrderItem>,
    @InjectRepository(Product)   private productRepo: Repository<Product>,
    @InjectRepository(Customer)  private customerRepo: Repository<Customer>,
    private readonly httpService: HttpService,
    private readonly config: ConfigService,
  ) {}

  // Dashboard statistics
  async getDashboardStats() {
    const [
      totalProducts, totalCustomers, totalOrders,
      revenueResult, lowStockProducts, recentOrders,
    ] = await Promise.all([
      this.productRepo.count({ where: { isActive: true } }),
      this.customerRepo.count({ where: { isActive: true } }),
      this.orderRepo.count(),
      this.orderRepo.createQueryBuilder('o')
        .select('SUM(o.total)', 'revenue')
        .addSelect('COUNT(o.id)', 'count')
        .where('o.status != :s', { s: 'cancelled' })
        .getRawOne(),
      this.productRepo.createQueryBuilder('p')
        .where('p.stockQty <= p.minStock')
        .andWhere('p.isActive = :a', { a: true })
        .getCount(),
      this.orderRepo.createQueryBuilder('o')
        .leftJoinAndSelect('o.customer', 'c')
        .orderBy('o.createdAt', 'DESC')
        .limit(5)
        .getMany(),
    ]);

    return {
      totalProducts,
      totalCustomers,
      totalOrders,
      revenue: parseFloat(revenueResult?.revenue || '0'),
      avgOrderValue: totalOrders > 0 ? parseFloat(revenueResult?.revenue || '0') / totalOrders : 0,
      lowStockProducts,
      recentOrders,
    };
  }

  // Orders by period (SELECT + GROUP BY + aggregation)
  async getOrdersByPeriod(from: string, to: string) {
    return this.orderRepo.createQueryBuilder('o')
      .select("CONVERT(date, o.created_at)", 'date')
      .addSelect('COUNT(o.id)', 'count')
      .addSelect('SUM(o.total)', 'revenue')
      .where('o.created_at BETWEEN :from AND :to', { from, to })
      .andWhere('o.status != :s', { s: 'cancelled' })
      .groupBy("CONVERT(date, o.created_at)")
      .orderBy("CONVERT(date, o.created_at)", 'ASC')
      .getRawMany();
  }

  // Orders by customer (JOIN + GROUP BY)
  async getOrdersByCustomer(limit = 20) {
    return this.orderRepo.createQueryBuilder('o')
      .innerJoin('o.customer', 'c')
      .select('c.id', 'customerId')
      .addSelect('c.name', 'customerName')
      .addSelect('c.email', 'email')
      .addSelect('COUNT(o.id)', 'totalOrders')
      .addSelect('SUM(o.total)', 'totalSpent')
      .addSelect('AVG(o.total)', 'avgOrder')
      .where('o.status != :s', { s: 'cancelled' })
      .groupBy('c.id, c.name, c.email')
      .orderBy('totalSpent', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  // Best-selling products (JOIN + GROUP BY + ORDER)
  async getBestSellingProducts(limit = 10) {
    return this.itemRepo.createQueryBuilder('oi')
      .innerJoin('oi.product', 'p')
      .innerJoin('oi.order', 'o')
      .select('p.id', 'productId')
      .addSelect('p.name', 'productName')
      .addSelect('p.sku', 'sku')
      .addSelect('SUM(oi.qty)', 'totalSold')
      .addSelect('SUM(oi.total)', 'totalRevenue')
      .where('o.status != :s', { s: 'cancelled' })
      .groupBy('p.id, p.name, p.sku')
      .orderBy('totalSold', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  // Low stock products
  async getLowStockReport() {
    return this.productRepo.createQueryBuilder('p')
      .leftJoin('p.category', 'c')
      .leftJoin('p.supplier', 's')
      .select('p.id', 'id')
      .addSelect('p.sku', 'sku')
      .addSelect('p.name', 'name')
      .addSelect('p.stockQty', 'stockQty')
      .addSelect('p.minStock', 'minStock')
      .addSelect('c.name', 'category')
      .addSelect('s.name', 'supplier')
      .where('p.stockQty <= p.minStock')
      .andWhere('p.isActive = :a', { a: true })
      .orderBy('p.stockQty', 'ASC')
      .getRawMany();
  }

  // Stock value report
  async getStockValueReport() {
    return this.productRepo.createQueryBuilder('p')
      .leftJoin('p.category', 'c')
      .select('c.name', 'category')
      .addSelect('COUNT(p.id)', 'products')
      .addSelect('SUM(p.stockQty)', 'totalQty')
      .addSelect('SUM(p.stockQty * p.costPrice)', 'costValue')
      .addSelect('SUM(p.stockQty * p.price)', 'saleValue')
      .where('p.isActive = :a', { a: true })
      .groupBy('c.name')
      .orderBy('saleValue', 'DESC')
      .getRawMany();
  }

  // ===== THIRD-PARTY API: Exchange Rates =====
  async getExchangeRates(baseCurrency = 'EUR') {
    try {
      const apiKey = this.config.get('EXCHANGE_API_KEY');
      const baseUrl = this.config.get('EXCHANGE_API_URL', 'https://v6.exchangerate-api.com/v6');

      if (!apiKey) {
        // Return mock data if no API key configured
        return {
          base: baseCurrency,
          date: new Date().toISOString().split('T')[0],
          rates: { ALL: 108.5, USD: 1.08, GBP: 0.86, CHF: 0.97 },
          source: 'mock (no API key configured)',
        };
      }

      const url = `${baseUrl}/${apiKey}/latest/${baseCurrency}`;
      const { data } = await firstValueFrom(this.httpService.get(url));

      return {
        base: baseCurrency,
        date: data.time_last_update_utc,
        rates: {
          ALL: data.conversion_rates?.ALL,
          USD: data.conversion_rates?.USD,
          GBP: data.conversion_rates?.GBP,
          CHF: data.conversion_rates?.CHF,
        },
        source: 'exchangerate-api.com',
      };
    } catch (error) {
      this.logger.error(`Exchange rate API error: ${error.message}`);
      return {
        base: baseCurrency,
        date: new Date().toISOString().split('T')[0],
        rates: { ALL: 108.5, USD: 1.08, GBP: 0.86, CHF: 0.97 },
        source: 'fallback (API unavailable)',
      };
    }
  }
}
