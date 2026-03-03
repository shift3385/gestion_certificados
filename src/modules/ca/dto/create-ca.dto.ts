import { IsString, IsNotEmpty, IsInt, Min, Max, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCaDto {
  @ApiProperty({ example: 'My Root CA' })
  @IsString()
  @IsNotEmpty()
  commonName: string;

  @ApiProperty({ example: 'My Organization' })
  @IsString()
  @IsNotEmpty()
  organization: string;

  @ApiProperty({ example: 'US' })
  @IsString()
  @IsNotEmpty()
  country: string;

  @ApiProperty({ example: 3650, required: false })
  @IsInt()
  @Min(365)
  @Max(7300)
  @IsOptional()
  validityDays?: number = 3650;
}
