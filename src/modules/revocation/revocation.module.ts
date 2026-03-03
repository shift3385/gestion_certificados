import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RevocationService } from './revocation.service';
import { RevocationController } from './revocation.controller';
import { CertificateEntity } from '../certificates/entities/certificate.entity';
import { CaEntity } from '../ca/entities/ca.entity';
import { CaModule } from '../ca/ca.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CertificateEntity, CaEntity]),
    CaModule,
  ],
  controllers: [RevocationController],
  providers: [RevocationService],
})
export class RevocationModule {}
