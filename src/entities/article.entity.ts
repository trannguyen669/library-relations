import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Author } from './author.entity';

export type ArticleStatus = 'draft' | 'published';

export interface ArticleMetadata {
  tags: string[];

  seo: {
    slug: string;
    ogTitle: string;
  };
}

@Entity({ name: 'article' })
@Check('CHK_article_status', `"status" IN ('draft', 'published')`)
export class Article {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  title!: string;

  @Index('IDX_article_status')
  @Column({
    type: 'varchar',
    length: 20,
    default: 'draft',
  })
  status!: ArticleStatus;

  @Column({
    type: 'jsonb',
    default: {},
  })
  metadata!: ArticleMetadata;

  @Column({ name: 'author_id' })
  authorId!: number;

  @ManyToOne(() => Author, (author) => author.articles, {
    nullable: false,
    onDelete: 'CASCADE',//xóa các bản ghi con khi bản ghi cha bị xóa
  })
  @JoinColumn({ name: 'author_id' })
  author!: Author;
}
