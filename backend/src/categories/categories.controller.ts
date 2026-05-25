import { Controller, Get, Post, Put, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CategoriesService, CreateCategoryDto, UpdateCategoryDto } from './categories.service';

@ApiTags('categories')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly svc: CategoriesService) {}

  @Get()    findAll() { return this.svc.findAll(); }
  @Get(':id') findOne(@Param('id') id: number) { return this.svc.findOne(+id); }
  @Post()   create(@Body() dto: CreateCategoryDto) { return this.svc.create(dto); }
  @Put(':id') update(@Param('id') id: number, @Body() dto: UpdateCategoryDto) { return this.svc.update(+id, dto); }
  @Delete(':id') remove(@Param('id') id: number) { return this.svc.remove(+id); }
}
