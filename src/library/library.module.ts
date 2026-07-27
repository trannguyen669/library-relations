import { Module } from '@nestjs/common';
import { AuthorsController } from './authors.controller';
import { AuthorsService } from './authors.service';
import { TagsController } from './tags.controller';
import { TagsService } from './tags.service';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Author } from 'src/entities/author.entity';
import { Book } from 'src/entities/book.entity';
import { Tag } from 'src/entities/tag.entity';
import { Article } from 'src/entities/article.entity';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Author, Book, Tag, Article])
  ],
  controllers: [AuthorsController, TagsController, BooksController, ArticlesController  ],
  providers: [AuthorsService, TagsService, BooksService, ArticlesService],
})
export class LibraryModule {}
