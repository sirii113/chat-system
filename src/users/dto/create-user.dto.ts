import { ApiProperty } from '@nestjs/swagger';

export class CreateUserDto {

  @ApiProperty({
    example: 'user1',
  })
  username: string;


  @ApiProperty({
    example: 'user1@gmail.com',
  })
  email: string;


  @ApiProperty({
    example: '123456',
  })
  password: string;

}