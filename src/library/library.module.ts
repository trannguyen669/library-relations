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

@Module({
  imports: [
    TypeOrmModule.forFeature([Author, Book, Tag])
  ],
  controllers: [AuthorsController, TagsController, BooksController],
  providers: [AuthorsService, TagsService, BooksService]
})
export class LibraryModule {}
