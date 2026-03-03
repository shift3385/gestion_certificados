import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { CacheModule } from '@nestjs/cache-manager';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CaModule } from './modules/ca/ca.module';
import { CertificatesModule } from './modules/certificates/certificates.module';
import { RevocationModule } from './modules/revocation/revocation.module';
import { CryptoModule } from './shared/crypto/crypto.module';
import { AuditModule } from './modules/audit/audit.module';
import { typeOrmConfig } from './config/typeorm.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: typeOrmConfig,
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 10,
    }]),
    CacheModule.register({
      isGlobal: true,
      ttl: 600, // 10 minutes default
      max: 100, // maximum number of items in cache
    }),
    CaModule,
    CertificatesModule,
    RevocationModule,
    CryptoModule,
    AuditModule,
  ],

    AuditModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
