import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly svc: ReportsService) {}

  @Get('dashboard')
  dashboard() { return this.svc.getDashboardStats(); }

  @Get('orders-by-period')
  ordersByPeriod(
    @Query('from') from = new Date(new Date().setDate(1)).toISOString().split('T')[0],
    @Query('to')   to   = new Date().toISOString().split('T')[0],
  ) {
    return this.svc.getOrdersByPeriod(from, to);
  }

  @Get('orders-by-customer')
  ordersByCustomer() { return this.svc.getOrdersByCustomer(); }

  @Get('best-selling')
  bestSelling() { return this.svc.getBestSellingProducts(); }

  @Get('low-stock')
  lowStock() { return this.svc.getLowStockReport(); }

  @Get('stock-value')
  stockValue() { return this.svc.getStockValueReport(); }

  @Get('exchange-rates')
  exchangeRates(@Query('base') base = 'EUR') {
    return this.svc.getExchangeRates(base);
  }
}
