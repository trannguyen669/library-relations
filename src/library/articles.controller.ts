import {
  Body,
  Controller,
  Get,
  Post,
  Query,
} from '@nestjs/common';

import { ArticlesService } from './articles.service';
import { CreateArticleDto } from './dto/create-article.dto';
import { SearchArticlesDto } from './dto/search-articles.dto';
import { TagQueryDto } from './dto/tag-query.dto';

@Controller('articles')
export class ArticlesController {
  constructor(
    private readonly articlesService: ArticlesService,
  ) {}

  @Post()
  create(@Body() dto: CreateArticleDto) {
    return this.articlesService.create(dto);
  }

  @Get('search')
  search(@Query() query: SearchArticlesDto) {
    return this.articlesService.searchByStatus(query.status);
  }
  
   @Get('by-tag')
  findByTag(@Query() query: TagQueryDto) {
    return this.articlesService.findByTag(query.tag);
  }
}