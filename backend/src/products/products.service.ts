import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, LessThanOrEqual } from 'typeorm';
import { Product } from './product.entity';
import { IsString, IsNumber, IsOptional, IsPositive, Min } from 'class-validator';

export class CreateProductDto {
  @IsString() sku: string;
  @IsString() name: string;
  @IsString() @IsOptional() description?: string;
  @IsNumber() @IsPositive() price: number;
  @IsNumber() @Min(0) costPrice?: number;
  @IsNumber() @Min(0) stockQty?: number;
  @IsNumber() @Min(0) minStock?: number;
  @IsString() @IsOptional() unit?: string;
  @IsString() @IsOptional() imageUrl?: string;
  @IsNumber() categoryId: number;
  @IsNumber() @IsOptional() supplierId?: number;
  @IsNumber() @IsOptional() parentId?: number;
}

export class UpdateProductDto extends CreateProductDto {}

export class ProductFilterDto {
  search?: string;
  categoryId?: number;
  supplierId?: number;
  lowStock?: boolean;
  isActive?: boolean;
}

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private repo: Repository<Product>) {}

  async findAll(filter: ProductFilterDto = {}) {
    const qb = this.repo.createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'cat')
      .leftJoinAndSelect('p.supplier', 'sup')
      .leftJoinAndSelect('p.subProducts', 'sub');

    if (filter.search) {
      qb.andWhere('(p.name LIKE :s OR p.sku LIKE :s)', { s: `%${filter.search}%` });
    }
    if (filter.categoryId) qb.andWhere('p.categoryId = :cid', { cid: filter.categoryId });
    if (filter.supplierId) qb.andWhere('p.supplierId = :sid', { sid: filter.supplierId });
    if (filter.lowStock)   qb.andWhere('p.stockQty <= p.minStock');
    if (filter.isActive !== undefined) qb.andWhere('p.isActive = :a', { a: filter.isActive });

    return qb.orderBy('p.name', 'ASC').getMany();
  }

  async findOne(id: number) {
    const p = await this.repo.findOne({
      where: { id },
      relations: ['category', 'supplier', 'subProducts', 'parent'],
    });
    if (!p) throw new NotFoundException(`Produkti #${id} nuk u gjet`);
    return p;
  }

  async getLowStock() {
    return this.repo.createQueryBuilder('p')
      .leftJoinAndSelect('p.category', 'cat')
      .where('p.stockQty <= p.minStock')
      .andWhere('p.isActive = :a', { a: true })
      .orderBy('p.stockQty', 'ASC')
      .getMany();
  }

  async getStockValue() {
    const result = await this.repo.createQueryBuilder('p')
      .select('SUM(p.stockQty * p.costPrice)', 'totalCostValue')
      .addSelect('SUM(p.stockQty * p.price)', 'totalSaleValue')
      .addSelect('SUM(p.stockQty)', 'totalQty')
      .where('p.isActive = :a', { a: true })
      .getRawOne();
    return result;
  }

  create(dto: CreateProductDto) {
    return this.repo.save(this.repo.create(dto));
  }

  async update(id: number, dto: UpdateProductDto) {
    const p = await this.findOne(id);
    Object.assign(p, dto);
    return this.repo.save(p);
  }

  async updateStock(id: number, qty: number) {
    const p = await this.findOne(id);
    p.stockQty = Math.max(0, p.stockQty + qty);
    return this.repo.save(p);
  }

  async remove(id: number) {
    const p = await this.findOne(id);
    p.isActive = false;
    return this.repo.save(p);
  }
}
