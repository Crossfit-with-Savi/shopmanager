import { Controller, Get, Post, Put, Delete, Param, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CustomersService, CreateCustomerDto, UpdateCustomerDto } from './customers.service';

@ApiTags('customers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('customers')
export class CustomersController {
  constructor(private readonly svc: CustomersService) {}

  @Get()          findAll(@Query('search') s?: string) { return this.svc.findAll(s); }
  @Get('top')     top() { return this.svc.getTopCustomers(); }
  @Get(':id')     findOne(@Param('id') id: number) { return this.svc.findOne(+id); }
  @Post()         create(@Body() dto: CreateCustomerDto) { return this.svc.create(dto); }
  @Put(':id')     update(@Param('id') id: number, @Body() dto: UpdateCustomerDto) { return this.svc.update(+id, dto); }
  @Delete(':id')  remove(@Param('id') id: number) { return this.svc.remove(+id); }
}
