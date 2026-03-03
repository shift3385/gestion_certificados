import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CertificatesService } from './certificates.service';
import { CertificatesController } from './certificates.controller';
import { CertificateEntity } from './entities/certificate.entity';
import { CaModule } from '../ca/ca.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CertificateEntity]),
    CaModule,
  ],
  controllers: [CertificatesController],
  providers: [CertificatesService],
})
export class CertificatesModule {}
