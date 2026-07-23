# Library Relations

## Challenge description

Dự án này mô hình hóa domain thư viện bằng NestJS, TypeORM và PostgreSQL thật chạy qua Docker.

Các quan hệ cần có:

- `Author` có nhiều `Book` bằng `@OneToMany(() => Book)`.
- `Book` thuộc về một `Author` bằng `@ManyToOne(() => Author)` và là phía sở hữu khóa ngoại `authorId`.
- `Book` có nhiều `Tag` qua quan hệ nhiều-nhiều bằng `@ManyToMany(() => Tag)` và `@JoinTable()`.
- Bảng nối nhiều-nhiều được đặt tên rõ ràng là `book_tags`.

Các endpoint cần có:

- `POST /authors` nhận `{ "name": string }` và trả `{ "id": number, "name": string }`.
- `POST /tags` nhận `{ "name": string }` và trả `{ "id": number, "name": string }`.
- `POST /books` nhận `{ "title": string, "authorId": number, "tagIds": number[] }` và trả `{ "id": number, "title": string, "authorId": number, "tagIds": number[] }`.
- `GET /authors/:id` trả `{ "id": number, "name": string, "books": [{ "id": number, "title": string, "tags": [{ "id": number, "name": string }] }] }`.

## How to run

Cài dependency:

```bash
npm install
```

Chạy PostgreSQL bằng Docker:

```bash
docker run --name lib-pg -e POSTGRES_PASSWORD=pass -e POSTGRES_DB=library -p 5432:5432 -d postgres:16
```

Nếu container `lib-pg` đã tồn tại, chạy lại bằng:

```bash
docker start lib-pg
```

Chạy API ở chế độ development:

```bash
npm run start:dev
```

API chạy tại:

```text
http://localhost:3000
```

Kiểm tra build:

```bash
npm run build
```

## Architecture/Stack

- Framework: NestJS
- ORM: TypeORM
- Database: PostgreSQL 16 qua Docker
- Database driver: `pg`
- Validation: `class-validator`, `class-transformer` và global `ValidationPipe`

Các file chính:

- `src/entities/author.entity.ts`: khai báo bảng `authors` và quan hệ một-nhiều `Author -> Book`.
- `src/entities/book.entity.ts`: khai báo bảng `books`, khóa ngoại `authorId` và bảng nối `book_tags`.
- `src/entities/tag.entity.ts`: khai báo bảng `tags` và phía inverse của quan hệ nhiều-nhiều.
- `src/app.module.ts`: cấu hình kết nối TypeORM tới PostgreSQL với `synchronize: true` cho demo.
- `src/library/authors.service.ts`: tạo author và đọc author kèm nested `books.tags`.
- `src/library/books.service.ts`: tìm author và tags bằng repository trước khi lưu book với quan hệ đúng.
- `src/library/tags.service.ts`: tạo tag.

## Smoke Test

Các lệnh đã dùng:

```bash
curl -X POST http://localhost:3000/authors \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"George Orwell\"}"

curl -X POST http://localhost:3000/tags \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Dystopian\"}"

curl -X POST http://localhost:3000/tags \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Classic\"}"

curl -X POST http://localhost:3000/books \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"1984\",\"authorId\":2,\"tagIds\":[3,4]}"

curl http://localhost:3000/authors/2
```

Response thật của `GET /authors/2`:

```json
{
  "id": 2,
  "name": "George Orwell",
  "books": [
    {
      "id": 2,
      "title": "1984",
      "tags": [
        {
          "id": 3,
          "name": "Dystopian"
        },
        {
          "id": 4,
          "name": "Classic"
        }
      ]
    }
  ]
}
```

Response trên chứng minh API đọc dữ liệu lồng nhau qua TypeORM relations theo luồng `author -> books -> tags`.

## Code Execution Trace

Trace luồng xử lý chính trong code:

1. Tạo author qua `POST /authors`

```text
src/library/authors.controller.ts:18 -> @Post()
src/library/authors.controller.ts:19 -> AuthorsController.create()
src/library/authors.controller.ts:20 -> this.authorsService.create(dto)
src/library/authors.service.ts:17 -> AuthorsService.create()
src/library/authors.service.ts:18 -> authorRepository.create({ name: dto.name })
src/library/authors.service.ts:23 -> authorRepository.save(author)
src/library/authors.service.ts:25 -> trả { id, name }
```

2. Tạo tag qua `POST /tags`

```text
src/library/tags.controller.ts:15 -> @Post()
src/library/tags.controller.ts:16 -> TagsController.create()
src/library/tags.controller.ts:17 -> this.tagsService.create(dto)
src/library/tags.service.ts:14 -> TagsService.create()
src/library/tags.service.ts:15 -> tagRepository.create({ name: dto.name })
src/library/tags.service.ts:20 -> tagRepository.save(tag)
src/library/tags.service.ts:22 -> trả { id, name }
```

3. Tạo book và gắn quan hệ qua `POST /books`

```text
src/library/books.controller.ts:15 -> @Post()
src/library/books.controller.ts:16 -> BooksController.create()
src/library/books.controller.ts:17 -> this.booksService.create(dto)
src/library/books.service.ts:25 -> BooksService.create()
src/library/books.service.ts:27 -> authorRepository.findOneBy({ id: dto.authorId })
src/library/books.service.ts:37 -> tagRepository.findBy({ id: In(dto.tagIds) })
src/library/books.service.ts:55 -> bookRepository.create({ title, author, tags })
src/library/books.service.ts:62 -> bookRepository.save(book)
src/library/books.service.ts:64 -> trả { id, title, authorId, tagIds }
```

4. Đọc nested relation qua `GET /authors/:id`

```text
src/library/authors.controller.ts:23 -> @Get(':id')
src/library/authors.controller.ts:24 -> AuthorsController.findOne()
src/library/authors.controller.ts:27 -> this.authorsService.findOneWithBooks(id)
src/library/authors.service.ts:31 -> AuthorsService.findOneWithBooks()
src/library/authors.service.ts:32 -> authorRepository.findOne(...)
src/library/authors.service.ts:37 -> relations: { books: { tags: true } }
src/library/authors.service.ts:50 -> trả { id, name, books: [{ id, title, tags: [{ id, name }] }] }
```

Kiểm tra build:

```text
> library-relations@0.0.1 build
> nest build
```

Kết quả: build thành công.

Kiểm tra runtime:

```text
[NestApplication] Nest application successfully started
Mapped {/authors, POST} route
Mapped {/authors/:id, GET} route
Mapped {/tags, POST} route
Mapped {/books, POST} route
```

Kiểm tra schema PostgreSQL:

```text
List of relations
authors
book_tags
books
tags
```

Bảng `books`:

```text
authorId integer not null
Foreign key: authorId references authors(id) on delete restrict
Index: IDX_books_authorId
```

Bảng `book_tags`:

```text
bookId integer not null
tagId integer not null
Primary key: (bookId, tagId)
Foreign key: bookId references books(id)
Foreign key: tagId references tags(id)
```

## Design Decisions

- `@JoinTable()` chỉ được đặt ở phía `Book` của quan hệ nhiều-nhiều để TypeORM chỉ tạo một bảng nối.
- Bảng nối được đặt tên là `book_tags`, hai cột là `bookId` và `tagId` để schema dễ đọc và đúng yêu cầu.
- `Book` có cột `authorId` rõ ràng, đồng thời khai báo relation `author` bằng `@ManyToOne` và `@JoinColumn({ name: 'authorId' })`.
- `GET /authors/:id` dùng `relations: { books: { tags: true } }` để TypeORM tự nạp nested relation, thay vì tự ghép dữ liệu bằng nhiều vòng query thủ công.
- `BooksService.create` kiểm tra author tồn tại và kiểm tra đủ toàn bộ tag trong `tagIds` trước khi lưu book.
- Global `ValidationPipe` bật `whitelist`, `forbidNonWhitelisted` và `transform` để validate DTO input và hỗ trợ chuyển đổi dữ liệu đầu vào.
- `synchronize: true` được bật cho mục đích demo để TypeORM tự tạo bảng. Khi lên production nên tắt `synchronize` và dùng migration.
