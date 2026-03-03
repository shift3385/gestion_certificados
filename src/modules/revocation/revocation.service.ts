import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CertificateEntity } from '../certificates/entities/certificate.entity';
import { CaService } from '../ca/ca.service';
import { CryptoService } from '../../shared/crypto/crypto.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class RevocationService {
  constructor(
    @InjectRepository(CertificateEntity)
    private readonly certificateRepository: Repository<CertificateEntity>,
    private readonly caService: CaService,
    private readonly cryptoService: CryptoService,
    private readonly auditService: AuditService,
  ) {}

  async generateCrl(caId: string): Promise<string> {
    const ca = await this.caService.findOne(caId);
    const caPrivateKeyPem = await this.caService.getDecryptedPrivateKey(ca.id);

    const revokedCerts = await this.certificateRepository.find({
      where: { ca: { id: caId }, status: 'revoked' },
    });

    const revokedData = revokedCerts.map(cert => ({
      serialNumber: cert.serialNumber,
      revocationDate: cert.revokedAt,
      reason: cert.revocationReason,
    }));

    const crl = this.cryptoService.createCrl(
      ca.certificatePem,
      caPrivateKeyPem,
      revokedData,
    );

    // Audit log for CRL generation
    await this.auditService.logAction('GENERATE_CRL', 'CA', ca.id, { revokedCount: revokedData.length });

    return crl;
  }

  async checkStatus(serialNumber: string, caId: string): Promise<any> {
    const cert = await this.certificateRepository.findOne({
      where: { serialNumber, ca: { id: caId } },
    });

    if (!cert) {
      throw new NotFoundException(`Certificate with serial number ${serialNumber} not found for this CA`);
    }

    return {
      serialNumber: cert.serialNumber,
      status: cert.status,
      revokedAt: cert.revokedAt,
      revocationReason: cert.revocationReason,
    };
  }
}
