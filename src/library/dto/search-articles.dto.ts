import { IsIn } from 'class-validator';

export class SearchArticlesDto {
  @IsIn(['draft', 'published'])
  status!: 'draft' | 'published';
}