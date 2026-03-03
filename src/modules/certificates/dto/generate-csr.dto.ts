import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GenerateCsrDto {
  @ApiProperty({ example: 'app.example.com' })
  @IsString()
  @IsNotEmpty()
  commonName: string;

  @ApiProperty({ example: 'My App Organization' })
  @IsString()
  @IsNotEmpty()
  organization: string;

  @ApiProperty({ example: 'US' })
  @IsString()
  @IsNotEmpty()
  country: string;
}
