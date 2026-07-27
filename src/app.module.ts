import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LibraryModule } from './library/library.module';
import { Tag } from './entities/tag.entity';
import { Book } from './entities/book.entity';
import { Author } from './entities/author.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Article } from './entities/article.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'pass',
      database: 'library',

      entities: [Author, Book, Tag, Article],

      synchronize: false,
    }),
    LibraryModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
