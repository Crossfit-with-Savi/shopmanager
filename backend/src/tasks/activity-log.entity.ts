import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('ActivityLogs')
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', nullable: true })
  userId: number;

  @Column({ length: 50 })
  action: string;

  @Column({ length: 50 })
  entity: string;

  @Column({ name: 'entity_id', nullable: true })
  entityId: number;

  @Column({ length: 500, nullable: true })
  description: string;

  @Column({ name: 'ip_address', length: 50, nullable: true })
  ipAddress: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
