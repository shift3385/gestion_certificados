import { Controller, Get, Post, Body, Query, Res, StreamableFile } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RevocationService } from './revocation.service';
import type { Response } from 'express';

@ApiTags('revocation')
@Controller('api/revocation')
export class RevocationController {
  constructor(private readonly revocationService: RevocationService) {}

  @Get('crl')
  @ApiOperation({ summary: 'Generate and download CRL for a CA' })
  async getCrl(@Query('caId') caId: string, @Res({ passthrough: true }) res: Response) {
    const crl = await this.revocationService.generateCrl(caId);
    res.set({
      'Content-Type': 'application/x-pkcs7-crl',
      'Content-Disposition': `attachment; filename="ca-${caId}.crl"`,
    });
    return new StreamableFile(Buffer.from(crl));
  }

  @Post('check')
  @ApiOperation({ summary: 'Check status of a certificate' })
  checkStatus(@Body() body: { serialNumber: string; caId: string }) {
    return this.revocationService.checkStatus(body.serialNumber, body.caId);
  }
}
