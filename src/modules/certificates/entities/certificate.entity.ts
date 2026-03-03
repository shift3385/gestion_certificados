import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, DeleteDateColumn, ManyToOne } from 'typeorm';
import { CaEntity } from '../../ca/entities/ca.entity';

@Entity('certificates')
export class CertificateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  commonName: string;

  @Column()
  organization: string;

  @Column()
  country: string;

  @Column({ type: 'text' })
  csrPem: string;

  @Column({ type: 'text' })
  certificatePem: string;

  @Column({ nullable: true })
  serialNumber: string;

  @Column({ default: 'active' })
  status: 'active' | 'revoked' | 'expired';

  @Column({ nullable: true })
  revocationReason: string;

  @Column({ nullable: true })
  revokedAt: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;

  @ManyToOne(() => CaEntity)
  ca: CaEntity;
}
