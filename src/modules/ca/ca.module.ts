import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaService } from './ca.service';
import { CaController } from './ca.controller';
import { CaEntity } from './entities/ca.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CaEntity])],
  controllers: [CaController],
  providers: [CaService],
  exports: [CaService],
})
export class CaModule {}
