import { Controller, Get, Post, Body, Param, Delete, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CertificatesService } from './certificates.service';
import { GenerateCsrDto } from './dto/generate-csr.dto';
import { SignCertificateDto } from './dto/sign-certificate.dto';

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
  @ApiOperation({ summary: 'List all issued certificates' })
  findAll() {
    return this.certificatesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific certificate' })
  findOne(@Param('id') id: string) {
    return this.certificatesService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Revoke a certificate' })
  revoke(@Param('id') id: string, @Query('reason') reason: string) {
    return this.certificatesService.revoke(id, reason);
  }
}
