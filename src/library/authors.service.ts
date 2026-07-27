import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Author } from '../entities/author.entity';
import { CreateAuthorDto } from './dto/create-author.dto';

@Injectable()
export class AuthorsService {
  constructor(
    @InjectRepository(Author)
    private readonly authorRepository: Repository<Author>,
  ) {}

  async create(dto: CreateAuthorDto) {
    const author = this.authorRepository.create({
      name: dto.name,
    });

    const savedAuthor =
      await this.authorRepository.save(author);

    return {
      id: savedAuthor.id,
      name: savedAuthor.name,
    };
  }

  async findOneWithBooks(id: number) {
    const author = await this.authorRepository.findOne({
      where: {
        id,
      },

      relations: {
        books: {
          tags: true,
        },
      },
    });

    if (!author) {
      throw new NotFoundException(
        `Author with ID ${id} not found`,
      );
    }

    return {
      id: author.id,
      name: author.name,

      books: (author.books ?? []).map((book) => ({//map là đi qua từng phẩn từ trong mảng cũ và tạp mảng mới
        id: book.id,
        title: book.title,

        tags: (book.tags ?? []).map((tag) => ({
          id: tag.id,
          name: tag.name,
        })),
      })),
    };
  }
  async remove(id: number) {
  const result = await this.authorRepository.delete(id);

  if (result.affected === 0) {
    throw new NotFoundException(
      `Author with id ${id} not found`,
    );
  }

  return {
    message: 'Author deleted successfully',
    authorId: id,
  };
}

}