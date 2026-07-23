import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Author } from '../entities/author.entity';
import { Book } from '../entities/book.entity';
import { Tag } from '../entities/tag.entity';
import { CreateBookDto } from './dto/create-book.dto';

@Injectable()
export class BooksService {
  constructor(
    @InjectRepository(Book)
    private readonly bookRepository: Repository<Book>,

    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,

    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async create(dto: CreateBookDto) {
    const author =
      await this.authorRepository.findOneBy({
        id: dto.authorId,
      });

    if (!author) {
      throw new NotFoundException(
        `Author with ID ${dto.authorId} not found`,
      );
    }

    const tags = await this.tagRepository.findBy({
      id: In(dto.tagIds),
    });

    const foundTagIds = new Set(
      tags.map((tag) => tag.id),
    );

    const missingTagIds = dto.tagIds.filter(
      (tagId) => !foundTagIds.has(tagId),
    );

    if (missingTagIds.length > 0) {
      throw new NotFoundException(
        `Tag(s) not found: ${missingTagIds.join(', ')}`,
      );
    }

    const book = this.bookRepository.create({
      title: dto.title,
      author,
      tags,
    });

    const savedBook =
      await this.bookRepository.save(book);

    return {
      id: savedBook.id,
      title: savedBook.title,
      authorId: author.id,
      tagIds: tags.map((tag) => tag.id),
    };
  }
}