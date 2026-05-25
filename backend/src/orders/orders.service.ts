import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order, OrderStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { ProductsService } from '../products/products.service';
import { MailService } from '../mail/mail.service';
import { IsNumber, IsOptional, IsString, IsEnum, ValidateNested, IsArray } from 'class-validator';
import { Type } from 'class-transformer';

export class OrderItemDto {
  @IsNumber() productId: number;
  @IsNumber() qty: number;
  @IsNumber() @IsOptional() discount?: number;
}

export class CreateOrderDto {
  @IsNumber() customerId: number;
  @IsArray() @ValidateNested({ each: true }) @Type(() => OrderItemDto) items: OrderItemDto[];
  @IsString() @IsOptional() notes?: string;
  @IsString() @IsOptional() currency?: string;
  @IsNumber() @IsOptional() discount?: number;
  @IsNumber() @IsOptional() tax?: number;
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus) status: OrderStatus;
}

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)  private orderRepo: Repository<Order>,
    @InjectRepository(OrderItem) private itemRepo: Repository<OrderItem>,
    private readonly productsService: ProductsService,
    private readonly mailService: MailService,
  ) {}

  private generateOrderNumber(): string {
    const d = new Date();
    const year = d.getFullYear();
    const rand = Math.floor(Math.random() * 9000) + 1000;
    return `ORD-${year}-${rand}`;
  }

  async findAll(filter: { status?: string; customerId?: number; search?: string } = {}) {
    const qb = this.orderRepo.createQueryBuilder('o')
      .leftJoinAndSelect('o.customer', 'cust')
      .leftJoinAndSelect('o.createdBy', 'usr')
      .leftJoinAndSelect('o.items', 'items')
      .leftJoinAndSelect('items.product', 'prod');

    if (filter.status)     qb.andWhere('o.status = :s', { s: filter.status });
    if (filter.customerId) qb.andWhere('o.customerId = :cid', { cid: filter.customerId });
    if (filter.search)     qb.andWhere('o.orderNumber LIKE :q OR cust.name LIKE :q', { q: `%${filter.search}%` });

    return qb.orderBy('o.createdAt', 'DESC').getMany();
  }

  async findOne(id: number) {
    const o = await this.orderRepo.findOne({
      where: { id },
      relations: ['customer', 'items', 'items.product', 'createdBy'],
    });
    if (!o) throw new NotFoundException(`Porosia #${id} nuk u gjet`);
    return o;
  }

  async create(dto: CreateOrderDto, userId: number) {
    if (!dto.items?.length) throw new BadRequestException('Porosia duhet të ketë të paktën një produkt');

    // Build order items & calculate totals
    let subtotal = 0;
    const orderItems: Partial<OrderItem>[] = [];

    for (const item of dto.items) {
      const product = await this.productsService.findOne(item.productId);
      if (product.stockQty < item.qty) {
        throw new BadRequestException(`Stoku i pamjaftueshëm për "${product.name}". Disponibël: ${product.stockQty}`);
      }
      const itemDiscount = item.discount || 0;
      const itemTotal = (product.price * item.qty) - itemDiscount;
      subtotal += itemTotal;
      orderItems.push({
        productId: item.productId,
        qty: item.qty,
        unitPrice: product.price,
        discount: itemDiscount,
        total: itemTotal,
      });
    }

    const discount  = dto.discount || 0;
    const taxRate   = dto.tax || 0;
    const taxAmount = ((subtotal - discount) * taxRate) / 100;
    const total     = subtotal - discount + taxAmount;

    const order = this.orderRepo.create({
      orderNumber: this.generateOrderNumber(),
      customerId: dto.customerId,
      notes: dto.notes,
      currency: dto.currency || 'ALL',
      createdById: userId,
      subtotal,
      discount,
      tax: taxAmount,
      total,
      status: OrderStatus.PENDING,
    });

    const saved = await this.orderRepo.save(order);

    // Save items
    for (const item of orderItems) {
      await this.itemRepo.save({ ...item, orderId: saved.id });
      // Decrease stock asynchronously
      await this.productsService.updateStock(item.productId, -item.qty);
    }

    // Send confirmation email (background task - non-blocking)
    this.mailService.sendOrderConfirmation(saved.id).catch(() => {});

    return this.findOne(saved.id);
  }

  async updateStatus(id: number, dto: UpdateOrderStatusDto) {
    const order = await this.findOne(id);

    // If cancelling, restore stock
    if (dto.status === OrderStatus.CANCELLED && order.status !== OrderStatus.CANCELLED) {
      for (const item of order.items) {
        await this.productsService.updateStock(item.productId, +item.qty);
      }
    }

    order.status = dto.status;
    return this.orderRepo.save(order);
  }

  async remove(id: number) {
    const order = await this.findOne(id);
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Vetëm porositë në pritje mund të fshihen');
    }
    // Restore stock
    for (const item of order.items) {
      await this.productsService.updateStock(item.productId, +item.qty);
    }
    await this.orderRepo.remove(order);
    return { message: 'Porosia u fshi me sukses' };
  }

  async getStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, todayOrders, revenue, statusCounts] = await Promise.all([
      this.orderRepo.count(),
      this.orderRepo.count({ where: { status: OrderStatus.PENDING } }),
      this.orderRepo.createQueryBuilder('o')
        .select('SUM(o.total)', 'total')
        .where('o.status != :s', { s: OrderStatus.CANCELLED })
        .getRawOne(),
      this.orderRepo.createQueryBuilder('o')
        .select('o.status', 'status')
        .addSelect('COUNT(*)', 'count')
        .groupBy('o.status')
        .getRawMany(),
    ]);

    return { total, pending: todayOrders, revenue: revenue?.total || 0, statusCounts };
  }
}
