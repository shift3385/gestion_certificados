import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CertificateEntity } from './entities/certificate.entity';
import { GenerateCsrDto } from './dto/generate-csr.dto';
import { SignCertificateDto } from './dto/sign-certificate.dto';
import { CryptoService } from '../../shared/crypto/crypto.service';
import { CaService } from '../ca/ca.service';
import { AuditService } from '../audit/audit.service';
import * as forge from 'node-forge';

@Injectable()
export class CertificatesService {
  constructor(
    @InjectRepository(CertificateEntity)
    private readonly certificateRepository: Repository<CertificateEntity>,
    private readonly cryptoService: CryptoService,
    private readonly caService: CaService,
    private readonly auditService: AuditService,
  ) {}

  async generateCsr(generateCsrDto: GenerateCsrDto) {
    const keys = this.cryptoService.generateKeyPair();
    const csrPem = this.cryptoService.createCsr(
      generateCsrDto.commonName,
      generateCsrDto.organization,
      generateCsrDto.country,
      keys.privateKey,
    );

    // Audit log for CSR generation
    await this.auditService.logAction('GENERATE_CSR', 'CSR', null, { commonName: generateCsrDto.commonName });

    return {
      csrPem,
      privateKeyPem: this.cryptoService.privateKeyToPem(keys.privateKey),
    };
  }

  async sign(signCertificateDto: SignCertificateDto): Promise<CertificateEntity> {
    const ca = await this.caService.findOne(signCertificateDto.caId);
    const caPrivateKeyPem = await this.caService.getDecryptedPrivateKey(ca.id);

    try {
      const certPem = this.cryptoService.signCert(
        signCertificateDto.csrPem,
        ca.certificatePem,
        caPrivateKeyPem,
        signCertificateDto.validityDays,
      );

      const forgeCert = forge.pki.certificateFromPem(certPem);
      const csr = forge.pki.certificationRequestFromPem(signCertificateDto.csrPem);

      const commonName = (csr.subject.getField('CN') as any).value;
      const organization = (csr.subject.getField('O') as any).value;
      const country = (csr.subject.getField('C') as any).value;

      const certificate = this.certificateRepository.create({
        commonName,
        organization,
        country,
        csrPem: signCertificateDto.csrPem,
        certificatePem: certPem,
        serialNumber: forgeCert.serialNumber,
        ca,
      });

      const savedCert = await this.certificateRepository.save(certificate);

      // Audit log for certificate signing
      await this.auditService.logAction('SIGN_CERTIFICATE', 'CERTIFICATE', savedCert.id, { 
        commonName: savedCert.commonName,
        caId: ca.id 
      });

      return savedCert;
    } catch (error) {
      throw new BadRequestException(`Failed to sign certificate: ${error.message}`);
    }
  }

  async findAll(paginationDto: any): Promise<{ data: CertificateEntity[], total: number, page: number, lastPage: number }> {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.certificateRepository.findAndCount({
      relations: ['ca'],
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data,
      total,
      page,
      lastPage: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<CertificateEntity> {
    const cert = await this.certificateRepository.findOne({ where: { id }, relations: ['ca'] });
    if (!cert) {
      throw new NotFoundException(`Certificate with ID ${id} not found`);
    }
    return cert;
  }

  getDerCertificate(pem: string): Buffer {
    return this.cryptoService.pemToDer(pem);
  }

  async revoke(id: string, reason: string = 'unspecified'): Promise<CertificateEntity> {
    const cert = await this.findOne(id);
    cert.status = 'revoked';
    cert.revocationReason = reason;
    cert.revokedAt = new Date();
    
    const revokedCert = await this.certificateRepository.save(cert);

    // Audit log for revocation
    await this.auditService.logAction('REVOKE_CERTIFICATE', 'CERTIFICATE', revokedCert.id, { 
      serialNumber: revokedCert.serialNumber,
      reason 
    });

    return revokedCert;
  }
}
