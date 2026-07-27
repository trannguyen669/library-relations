import { IsNotEmpty, IsString } from 'class-validator';

export class TagQueryDto {
  @IsString()
  @IsNotEmpty()
  tag!: string;
}