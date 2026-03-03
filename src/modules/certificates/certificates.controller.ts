import { Controller, Get, Post, Body, Param, Delete, Query, UseInterceptors, Res, StreamableFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CacheInterceptor, CacheTTL } from '@nestjs/cache-manager';
import { CertificatesService } from './certificates.service';
import { GenerateCsrDto } from './dto/generate-csr.dto';
import { SignCertificateDto } from './dto/sign-certificate.dto';
import { PaginationDto } from '../../shared/utils/pagination.dto';
import type { Response } from 'express';

@ApiTags('certificates')
@Controller('api/certificates')
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Post('csr')
  @ApiOperation({ summary: 'Generate a CSR and private key' })
  generateCsr(@Body() generateCsrDto: GenerateCsrDto) {
    return this.certificatesService.generateCsr(generateCsrDto);
  }

  @Post('sign')
  @ApiOperation({ summary: 'Sign a CSR with a CA' })
  sign(@Body() signCertificateDto: SignCertificateDto) {
    return this.certificatesService.sign(signCertificateDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all issued certificates (paginated)' })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.certificatesService.findAll(paginationDto);
  }

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300) // 5 minutes cache for certificate info
  @ApiOperation({ summary: 'Get a specific certificate' })
  findOne(@Param('id') id: string) {
    return this.certificatesService.findOne(id);
  }

  @Get(':id/download')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(600)
  @ApiOperation({ summary: 'Download certificate (PEM or DER)' })
  async download(
    @Param('id') id: string,
    @Query('format') format: 'pem' | 'der' = 'pem',
    @Res({ passthrough: true }) res: Response,
  ) {
    const cert = await this.certificatesService.findOne(id);
    
    if (format === 'der') {
      const der = this.certificatesService.getDerCertificate(cert.certificatePem);
      res.set({
        'Content-Type': 'application/x-x509-ca-cert',
        'Content-Disposition': `attachment; filename="cert-${id}.der"`,
      });
      return new StreamableFile(der);
    }

    res.set({
      'Content-Type': 'application/x-x509-ca-cert',
      'Content-Disposition': `attachment; filename="cert-${id}.crt"`,
    });
    return new StreamableFile(Buffer.from(cert.certificatePem));
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Revoke a certificate' })
  revoke(@Param('id') id: string, @Query('reason') reason: string) {
    return this.certificatesService.revoke(id, reason);
  }
}
