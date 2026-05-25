import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ProductsService, CreateProductDto, UpdateProductDto, ProductFilterDto } from './products.service';

@ApiTags('products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly svc: ProductsService) {}

  @Get()
  findAll(@Query() filter: ProductFilterDto) { return this.svc.findAll(filter); }

  @Get('low-stock')
  getLowStock() { return this.svc.getLowStock(); }

  @Get('stock-value')
  getStockValue() { return this.svc.getStockValue(); }

  @Get(':id')
  findOne(@Param('id') id: number) { return this.svc.findOne(+id); }

  @Post()
  create(@Body() dto: CreateProductDto) { return this.svc.create(dto); }

  @Put(':id')
  update(@Param('id') id: number, @Body() dto: UpdateProductDto) { return this.svc.update(+id, dto); }

  @Put(':id/stock')
  updateStock(@Param('id') id: number, @Body('qty') qty: number) { return this.svc.updateStock(+id, qty); }

  @Delete(':id')
  remove(@Param('id') id: number) { return this.svc.remove(+id); }
}
