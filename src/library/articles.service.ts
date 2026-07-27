import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Article, ArticleStatus } from '../entities/article.entity';
import { Author } from '../entities/author.entity';
import { CreateArticleDto } from './dto/create-article.dto';

@Injectable()
export class ArticlesService {
  constructor(
    @InjectRepository(Article)
    private readonly articleRepository: Repository<Article>,

    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,
  ) {}

  async create(dto: CreateArticleDto): Promise<Article> {
    const author = await this.authorRepository.findOneBy({
      id: dto.authorId,
    });

    if (!author) {
      throw new NotFoundException(
        `Author with id ${dto.authorId} not found`,
      );
    }

    const article = this.articleRepository.create({
      title: dto.title,
      status: dto.status,
      metadata: dto.metadata,
      authorId: dto.authorId,
      author,
    });

    return this.articleRepository.save(article);
  }
   async searchByStatus(status: ArticleStatus) {
    const [items, count] = await this.articleRepository
      .createQueryBuilder('article')
      .leftJoinAndSelect('article.author', 'author')
      .where('article.status = :status', { status })
      .orderBy('article.id', 'ASC')
      .getManyAndCount();

    return {
      count,
      items,
    };
  }
  async findByTag(tag: string) {
  const [items, count] = await this.articleRepository
    .createQueryBuilder('article')
    .leftJoinAndSelect('article.author', 'author')
    .where(`article.metadata -> 'tags' ? :tag`, { tag })
    .orderBy('article.id', 'ASC')
    .getManyAndCount();

  return {
    count,
    items,
  };
}
}