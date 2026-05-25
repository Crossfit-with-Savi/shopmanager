import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OrdersService, CreateOrderDto, UpdateOrderStatusDto } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly svc: OrdersService) {}

  @Get()
  findAll(
    @Query('status') status?: string,
    @Query('customerId') customerId?: number,
    @Query('search') search?: string,
  ) {
    return this.svc.findAll({ status, customerId: customerId ? +customerId : undefined, search });
  }

  @Get('stats')
  getStats() { return this.svc.getStats(); }

  @Get(':id')
  findOne(@Param('id') id: number) { return this.svc.findOne(+id); }

  @Post()
  create(@Body() dto: CreateOrderDto, @Request() req) {
    return this.svc.create(dto, req.user.sub);
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: number, @Body() dto: UpdateOrderStatusDto) {
    return this.svc.updateStatus(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: number) { return this.svc.remove(+id); }
}
