import { Controller, Get, Post, Body, Param, Delete, Res, StreamableFile, Query, UseInterceptors } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import { CaService } from './ca.service';
import { CreateCaDto } from './dto/create-ca.dto';
import { PaginationDto } from '../../shared/utils/pagination.dto';
import type { Response } from 'express';

@ApiTags('ca')
@Controller('api/ca')
export class CaController {
  constructor(private readonly caService: CaService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new Certificate Authority (CA)' })
  @ApiResponse({ status: 201, description: 'CA created successfully' })
  create(@Body() createCaDto: CreateCaDto) {
    return this.caService.create(createCaDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all CAs (paginated)' })
  findAll(@Query() paginationDto: PaginationDto) {
    return this.caService.findAll(paginationDto);
  }

  @Get(':id')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(300) // 5 minutes cache for specific CA info
  @ApiOperation({ summary: 'Get CA information' })
  findOne(@Param('id') id: string) {
    return this.caService.findOne(id);
  }

  @Get(':id/certificate')
  @UseInterceptors(CacheInterceptor)
  @CacheTTL(600) // 10 minutes cache for the cert download
  @ApiOperation({ summary: 'Download CA certificate (PEM or DER)' })
  async getCertificate(
    @Param('id') id: string, 
    @Query('format') format: 'pem' | 'der' = 'pem',
    @Res({ passthrough: true }) res: Response
  ) {
    const certPem = await this.caService.getCertificate(id);
    
    if (format === 'der') {
      const der = this.caService.getDerCertificate(certPem);
      res.set({
        'Content-Type': 'application/x-x509-ca-cert',
        'Content-Disposition': `attachment; filename="ca-${id}.der"`,
      });
      return new StreamableFile(der);
    }

    res.set({
      'Content-Type': 'application/x-x509-ca-cert',
      'Content-Disposition': `attachment; filename="ca-${id}.crt"`,
    });
    return new StreamableFile(Buffer.from(certPem));
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a CA (soft delete)' })
  remove(@Param('id') id: string) {
    return this.caService.remove(id);
  }
}
