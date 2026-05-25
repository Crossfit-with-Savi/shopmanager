import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SuppliersService, CreateSupplierDto, UpdateSupplierDto } from './suppliers.service';

@ApiTags('suppliers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly svc: SuppliersService) {}

  @Get()      findAll() { return this.svc.findAll(); }
  @Get(':id') findOne(@Param('id') id: number) { return this.svc.findOne(+id); }
  @Post()     create(@Body() dto: CreateSupplierDto) { return this.svc.create(dto); }
  @Put(':id') update(@Param('id') id: number, @Body() dto: UpdateSupplierDto) { return this.svc.update(+id, dto); }
  @Delete(':id') remove(@Param('id') id: number) { return this.svc.remove(+id); }
}
