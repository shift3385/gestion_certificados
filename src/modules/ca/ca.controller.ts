import { Controller, Get, Post, Body, Param, Delete, Res, StreamableFile } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { CaService } from './ca.service';
import { CreateCaDto } from './dto/create-ca.dto';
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
  @ApiOperation({ summary: 'List all CAs' })
  findAll() {
    return this.caService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get CA information' })
  findOne(@Param('id') id: string) {
    return this.caService.findOne(id);
  }

  @Get(':id/certificate')
  @ApiOperation({ summary: 'Download CA certificate' })
  async getCertificate(@Param('id') id: string, @Res({ passthrough: true }) res: Response) {
    const cert = await this.caService.getCertificate(id);
    res.set({
      'Content-Type': 'application/x-x509-ca-cert',
      'Content-Disposition': `attachment; filename="ca-${id}.crt"`,
    });
    return new StreamableFile(Buffer.from(cert));
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a CA (soft delete)' })
  remove(@Param('id') id: string) {
    return this.caService.remove(id);
  }
}
