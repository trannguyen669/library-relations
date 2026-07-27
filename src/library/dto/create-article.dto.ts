import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

class SeoDto {
  @IsString()
  @IsNotEmpty()
  slug!: string;

  @IsString()
  @IsNotEmpty()
  ogTitle!: string;
}

class ArticleMetadataDto {
  @IsArray()
  @IsString({ each: true })
  tags!: string[];

  @ValidateNested()
  @Type(() => SeoDto)
  seo!: SeoDto;
}

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsIn(['draft', 'published'])
  status!: 'draft' | 'published';

  @ValidateNested()
  @Type(() => ArticleMetadataDto)
  metadata!: ArticleMetadataDto;

  @IsInt()
  @Min(1)
  authorId!: number;
}