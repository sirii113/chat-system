import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class CreateMessageDto {

  @ApiProperty({
    example: 1,
  })
  @IsNumber()
  chatId: number;


  @ApiProperty({
    example: 'Hello from User 2',
  })
  @IsString()
  content: string;

}