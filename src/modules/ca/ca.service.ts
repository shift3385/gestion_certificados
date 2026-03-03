import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaEntity } from './entities/ca.entity';
import { CreateCaDto } from './dto/create-ca.dto';
import { CryptoService } from '../../shared/crypto/crypto.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CaService {
  constructor(
    @InjectRepository(CaEntity)
    private readonly caRepository: Repository<CaEntity>,
    private readonly cryptoService: CryptoService,
    private readonly auditService: AuditService,
  ) {}

  async create(createCaDto: CreateCaDto): Promise<CaEntity> {
    const existing = await this.caRepository.findOne({ 
      where: { commonName: createCaDto.commonName, isActive: true } 
    });
    
    if (existing) {
      throw new ConflictException(`CA with name ${createCaDto.commonName} already exists`);
    }

    const { certPem, privateKeyPem } = this.cryptoService.createRootCa(
      createCaDto.commonName,
      createCaDto.organization,
      createCaDto.country,
      createCaDto.validityDays,
    );

    const encryptedPrivateKey = this.cryptoService.encryptPrivateKey(privateKeyPem);

    const ca = this.caRepository.create({
      ...createCaDto,
      certificatePem: certPem,
      encryptedPrivateKey,
    });

    const savedCa = await this.caRepository.save(ca);
    
    // Audit log
    await this.auditService.logAction('CREATE_CA', 'CA', savedCa.id, { commonName: savedCa.commonName });
    
    return savedCa;
  }

  async findAll(paginationDto: any): Promise<{ data: CaEntity[], total: number, page: number, lastPage: number }> {
    const { page, limit } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.caRepository.findAndCount({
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

  async findOne(id: string): Promise<CaEntity> {
    const ca = await this.caRepository.findOne({ where: { id } });
    if (!ca) {
      throw new NotFoundException(`CA with ID ${id} not found`);
    }
    return ca;
  }

  async getCertificate(id: string): Promise<string> {
    const ca = await this.findOne(id);
    return ca.certificatePem;
  }

  getDerCertificate(pem: string): Buffer {
    return this.cryptoService.pemToDer(pem);
  }

  async remove(id: string): Promise<void> {
    const ca = await this.findOne(id);
    await this.caRepository.softRemove(ca);
  }

  async getDecryptedPrivateKey(id: string): Promise<string> {
    const ca = await this.findOne(id);
    return this.cryptoService.decryptPrivateKey(ca.encryptedPrivateKey);
  }
}
