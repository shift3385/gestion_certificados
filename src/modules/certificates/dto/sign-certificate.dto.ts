import { IsString, IsNotEmpty, IsUUID, IsInt, Min, Max, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SignCertificateDto {
  @ApiProperty({ description: 'The CSR in PEM format' })
  @IsString()
  @IsNotEmpty()
  csrPem: string;

  @ApiProperty({ description: 'The CA ID to sign with' })
  @IsUUID()
  @IsNotEmpty()
  caId: string;

  @ApiProperty({ example: 365, required: false })
  @IsInt()
  @Min(1)
  @Max(3650)
  @IsOptional()
  validityDays?: number = 365;
}
