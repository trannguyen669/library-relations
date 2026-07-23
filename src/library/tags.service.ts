import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tag } from '../entities/tag.entity';
import { CreateTagDto } from './dto/create-tag.dto';

@Injectable()
export class TagsService {
  constructor(
    @InjectRepository(Tag)
    private readonly tagRepository: Repository<Tag>,
  ) {}

  async create(dto: CreateTagDto) {
    const tag = this.tagRepository.create({
      name: dto.name,
    });

    const savedTag =
      await this.tagRepository.save(tag);

    return {
      id: savedTag.id,
      name: savedTag.name,
    };
  }
}