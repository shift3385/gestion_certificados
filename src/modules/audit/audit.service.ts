import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntity } from './entities/audit-log.entity';

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly auditRepository: Repository<AuditLogEntity>,
  ) {}

  async logAction(
    action: string,
    entityType: string,
    entityId?: string,
    payload?: any,
    ipAddress?: string,
    userAgent?: string,
  ): Promise<void> {
    const log = this.auditRepository.create({
      action,
      entityType,
      entityId,
      payload,
      ipAddress,
      userAgent,
    });
    
    // Asynchronous save to avoid blocking the main flow
    this.auditRepository.save(log).catch(err => {
      console.error('Audit Log Error:', err);
    });
  }
}
