import 'reflect-metadata';
import { DataSource } from 'typeorm';

import { Article } from '../entities/article.entity';
import { Author } from '../entities/author.entity';
import { Book } from '../entities/book.entity';
import { Tag } from '../entities/tag.entity';

const AppDataSource = new DataSource({
  type: 'postgres',

  host: 'localhost',
  port: 5432,
  username: 'postgres',
  password: 'pass',
  database: 'library',

  entities: [
    Author,
    Book,
    Tag,
    Article,
  ],

  migrations: [
    __dirname + '/../migrations/*{.ts,.js}',
  ],

  synchronize: false,
});

export default AppDataSource;
//data-source.ts→ giúp công cụ TypeORM tạo và chạy migration.