import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Author } from './author.entity';
import { Tag } from './tag.entity';

@Entity({ name: 'books' })
export class Book {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  title!: string;

  @Index('IDX_books_authorId')
  @Column()
  authorId!: number;

  @ManyToOne(() => Author, (author) => author.books, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'authorId' })//Nói rõ rằng quan hệ author sử dụng cột foreign key có tên authorId.
  author!: Author;

  @ManyToMany(() => Tag, (tag) => tag.books)
  @JoinTable({
    name: 'book_tags',

    joinColumn: {
      name: 'bookId',
      referencedColumnName: 'id',
    },

    inverseJoinColumn: {
      name: 'tagId',
      referencedColumnName: 'id',
    },
  })
  tags!: Tag[];
}