import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';
import { IsString, IsOptional } from 'class-validator';

export class CreateCategoryDto {
  @IsString() name: string;
  @IsString() @IsOptional() description?: string;
}

export class UpdateCategoryDto {
  @IsString() @IsOptional() name?: string;
  @IsString() @IsOptional() description?: string;
  @IsOptional() isActive?: boolean;
}

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private repo: Repository<Category>) {}

  findAll() {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  async findOne(id: number) {
    const c = await this.repo.findOne({ where: { id }, relations: ['products'] });
    if (!c) throw new NotFoundException(`Kategoria #${id} nuk u gjet`);
    return c;
  }

  create(dto: CreateCategoryDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const c = await this.findOne(id);
    Object.assign(c, dto);
    return this.repo.save(c);
  }

  async remove(id: number) {
    const c = await this.findOne(id);
    c.isActive = false;
    return this.repo.save(c);
  }
}
