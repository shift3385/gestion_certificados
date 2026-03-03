import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CaEntity } from './entities/ca.entity';
import { CreateCaDto } from './dto/create-ca.dto';
import { CryptoService } from '../../shared/crypto/crypto.service';

@Injectable()
export class CaService {
  constructor(
    @InjectRepository(CaEntity)
    private readonly caRepository: Repository<CaEntity>,
    private readonly cryptoService: CryptoService,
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

    return await this.caRepository.save(ca);
  }

  async findAll(): Promise<CaEntity[]> {
    return await this.caRepository.find();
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

  async remove(id: string): Promise<void> {
    const ca = await this.findOne(id);
    await this.caRepository.softRemove(ca);
  }

  async getDecryptedPrivateKey(id: string): Promise<string> {
    const ca = await this.findOne(id);
    return this.cryptoService.decryptPrivateKey(ca.encryptedPrivateKey);
  }
}
