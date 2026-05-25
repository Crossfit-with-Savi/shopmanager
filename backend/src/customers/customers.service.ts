import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from './customer.entity';
import { IsString, IsEmail, IsOptional } from 'class-validator';

export class CreateCustomerDto {
  @IsString() name: string;
  @IsEmail()  @IsOptional() email?: string;
  @IsString() @IsOptional() phone?: string;
  @IsString() @IsOptional() address?: string;
  @IsString() @IsOptional() city?: string;
  @IsString() @IsOptional() country?: string;
  @IsString() @IsOptional() taxNumber?: string;
}

export class UpdateCustomerDto extends CreateCustomerDto {
  @IsOptional() isActive?: boolean;
}

@Injectable()
export class CustomersService {
  constructor(@InjectRepository(Customer) private repo: Repository<Customer>) {}

  findAll(search?: string) {
    const qb = this.repo.createQueryBuilder('c');
    if (search) qb.where('c.name LIKE :s OR c.email LIKE :s OR c.phone LIKE :s', { s: `%${search}%` });
    return qb.orderBy('c.name', 'ASC').getMany();
  }

  async findOne(id: number) {
    const c = await this.repo.findOne({ where: { id }, relations: ['orders'] });
    if (!c) throw new NotFoundException(`Klienti #${id} nuk u gjet`);
    return c;
  }

  create(dto: CreateCustomerDto) { return this.repo.save(this.repo.create(dto)); }

  async update(id: number, dto: UpdateCustomerDto) {
    const c = await this.findOne(id);
    Object.assign(c, dto);
    return this.repo.save(c);
  }

  async remove(id: number) {
    const c = await this.findOne(id);
    c.isActive = false;
    return this.repo.save(c);
  }

  async getTopCustomers(limit = 10) {
    return this.repo.createQueryBuilder('c')
      .leftJoin('c.orders', 'o')
      .select('c.id', 'id')
      .addSelect('c.name', 'name')
      .addSelect('c.email', 'email')
      .addSelect('COUNT(o.id)', 'orderCount')
      .addSelect('COALESCE(SUM(o.total), 0)', 'totalSpent')
      .where('c.isActive = :a', { a: true })
      .groupBy('c.id, c.name, c.email')
      .orderBy('totalSpent', 'DESC')
      .limit(limit)
      .getRawMany();
  }
}
