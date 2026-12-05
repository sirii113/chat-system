import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateMessageDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  chatId: number;

  @ApiProperty({ example: 'Hello!' })
  @IsString()
  content: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  replyToId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  replyPreview?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  attachmentName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  attachmentType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  attachmentData?: string;
}
