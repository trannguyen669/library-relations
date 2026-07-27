# Library Relations - Author 1-n Article, jsonb, index, cascade

Project NestJS + TypeORM + PostgreSQL mô hình hóa thư viện với các quan hệ:

- `Author` 1-n `Book`.
- `Book` n-n `Tag` qua bảng nối `book_tags`.
- `Author` 1-n `Article`.
- `Article` có `metadata` kiểu `jsonb`, `status` được đánh B-tree index, và foreign key `author_id` xóa cascade theo `Author`.

## Trạng thái yêu cầu

Code hiện tại đã đáp ứng các yêu cầu chính của bài:

- `Article.metadata` khai báo `@Column({ type: 'jsonb', default: {} })`.
- `Article.status` chỉ nhận `draft | published` ở DTO và được khai báo `@Index('IDX_article_status')`.
- `Article.author` dùng `@ManyToOne(() => Author, ..., { nullable: false, onDelete: 'CASCADE' })`.
- `Author.articles` dùng `@OneToMany(() => Article, (article) => article.author)`.
- `synchronize: false` trong cả `src/app.module.ts` và `src/database/data-source.ts`.
- Migration thật `src/migrations/1785123393583-AddArticleJsonbIndexCascade.ts` tạo bảng `article`, cột `metadata jsonb`, index `IDX_article_status`, và FK `article.author_id` với `ON DELETE CASCADE`.
- Có endpoint lọc theo status: `GET /articles/search?status=published`.
- Có endpoint lọc theo jsonb tag: `GET /articles/by-tag?tag=nestjs`.
- Có endpoint xóa author để kiểm tra cascade: `DELETE /authors/:id`.

Đã kiểm tra build:

```bash
npm run build
```

Kết quả: build thành công.

## Stack

- NestJS
- TypeORM
- PostgreSQL
- `pg`
- `class-validator`, `class-transformer`
- Migration TypeORM với `synchronize: false`

## Cấu trúc file chính

- `src/entities/article.entity.ts`: entity `Article`, gồm `status`, `metadata jsonb`, `author_id`, relation `ManyToOne` về `Author`.
- `src/entities/author.entity.ts`: entity `Author`, gồm relation `articles`.
- `src/migrations/1785123393583-AddArticleJsonbIndexCascade.ts`: migration tạo schema article, index và FK cascade.
- `src/library/articles.controller.ts`: endpoint tạo article, search theo status, lọc theo tag.
- `src/library/articles.service.ts`: QueryBuilder cho `status` và jsonb `metadata -> 'tags' ? :tag`.
- `src/library/authors.controller.ts`: endpoint tạo, đọc, xóa author.
- `src/library/authors.service.ts`: logic tạo, đọc author kèm books/tags và xóa author.
- `src/database/data-source.ts`: cấu hình datasource dùng cho TypeORM CLI.

## Chạy project

Cài dependency:

```bash
npm install
```

Chạy PostgreSQL bằng Docker:

```bash
docker run --name lib-pg -e POSTGRES_PASSWORD=pass -e POSTGRES_DB=library -p 5432:5432 -d postgres:16
```

Nếu container đã tồn tại:

```bash
docker start lib-pg
```

Chạy migration:

```bash
npm run typeorm migration:run -- -d src/database/data-source.ts
```

Chạy API:

```bash
npm run start:dev
```

API chạy tại:

```text
http://localhost:3000
```

## Migration article

Migration hiện tại tạo schema article bằng SQL:

```sql
CREATE TABLE "article" (
  "id" SERIAL NOT NULL,
  "title" character varying NOT NULL,
  "status" character varying(20) NOT NULL DEFAULT 'draft',
  "metadata" jsonb NOT NULL DEFAULT '{}',
  "author_id" integer NOT NULL,
  CONSTRAINT "PK_40808690eb7b915046558c0f81b" PRIMARY KEY ("id")
);

CREATE INDEX "IDX_article_status" ON "article" ("status");

ALTER TABLE "article"
ADD CONSTRAINT "FK_16d4ce4c84bd9b8562c6f396262"
FOREIGN KEY ("author_id")
REFERENCES "authors"("id")
ON DELETE CASCADE
ON UPDATE NO ACTION;
```

Kiểm tra trong psql:

```bash
docker exec -it lib-pg psql -U postgres -d library
```

Trong psql:

```sql
\d article
```

Cần thấy các phần quan trọng:

```text
metadata  jsonb                not null default '{}'
status    character varying(20) not null default 'draft'
author_id integer              not null
Indexes:
  "IDX_article_status" btree (status)
Foreign-key constraints:
  ... FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
```

## API

### Tạo author

```bash
curl -X POST http://localhost:3000/authors ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Martin Fowler\"}"
```

Response mẫu:

```json
{
  "id": 1,
  "name": "Martin Fowler"
}
```

### Tạo article

```bash
curl -X POST http://localhost:3000/articles ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"NestJS with PostgreSQL\",\"status\":\"published\",\"metadata\":{\"tags\":[\"nestjs\",\"postgres\",\"typeorm\"],\"seo\":{\"slug\":\"nestjs-postgres\",\"ogTitle\":\"NestJS with PostgreSQL\"}},\"authorId\":1}"
```

Response mẫu:

```json
{
  "id": 1,
  "title": "NestJS with PostgreSQL",
  "status": "published",
  "metadata": {
    "tags": ["nestjs", "postgres", "typeorm"],
    "seo": {
      "slug": "nestjs-postgres",
      "ogTitle": "NestJS with PostgreSQL"
    }
  },
  "authorId": 1
}
```

## Seed dữ liệu kiểm thử

Tạo ít nhất 2 author:

```bash
curl -X POST http://localhost:3000/authors -H "Content-Type: application/json" -d "{\"name\":\"Martin Fowler\"}"
curl -X POST http://localhost:3000/authors -H "Content-Type: application/json" -d "{\"name\":\"Kent Beck\"}"
```

Tạo vài article với status và tags khác nhau:

```bash
curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -d "{\"title\":\"NestJS Relations\",\"status\":\"published\",\"metadata\":{\"tags\":[\"nestjs\",\"typeorm\"],\"seo\":{\"slug\":\"nestjs-relations\",\"ogTitle\":\"NestJS Relations\"}},\"authorId\":1}"

curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -d "{\"title\":\"Draft TypeORM Notes\",\"status\":\"draft\",\"metadata\":{\"tags\":[\"typeorm\",\"postgres\"],\"seo\":{\"slug\":\"draft-typeorm-notes\",\"ogTitle\":\"Draft TypeORM Notes\"}},\"authorId\":1}"

curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -d "{\"title\":\"Testing in NestJS\",\"status\":\"published\",\"metadata\":{\"tags\":[\"nestjs\",\"testing\"],\"seo\":{\"slug\":\"testing-in-nestjs\",\"ogTitle\":\"Testing in NestJS\"}},\"authorId\":2}"
```

## Endpoint lọc theo status

Request:

```bash
curl "http://localhost:3000/articles/search?status=published"
```

Service dùng QueryBuilder:

```ts
.where('article.status = :status', { status })
```

Response mẫu:

```json
{
  "count": 2,
  "items": [
    {
      "id": 1,
      "title": "NestJS Relations",
      "status": "published"
    },
    {
      "id": 3,
      "title": "Testing in NestJS",
      "status": "published"
    }
  ]
}
```

## Endpoint lọc theo jsonb tag

Request:

```bash
curl "http://localhost:3000/articles/by-tag?tag=nestjs"
```

Service dùng QueryBuilder:

```ts
.where(`article.metadata -> 'tags' ? :tag`, { tag })
```

Response mẫu:

```json
{
  "count": 2,
  "items": [
    {
      "title": "NestJS Relations",
      "metadata": {
        "tags": ["nestjs", "typeorm"]
      }
    },
    {
      "title": "Testing in NestJS",
      "metadata": {
        "tags": ["nestjs", "testing"]
      }
    }
  ]
}
```

## Chứng minh index bằng EXPLAIN

Chạy psql:

```bash
docker exec -it lib-pg psql -U postgres -d library
```

Chạy query:

```sql
EXPLAIN ANALYZE
SELECT *
FROM article
WHERE status = 'published';
```

Output mong đợi khi planner dùng index:

```text
Index Scan using "IDX_article_status" on article
  Index Cond: ((status)::text = 'published'::text)
```

Lưu ý: nếu bảng có quá ít dữ liệu, PostgreSQL có thể chọn `Seq Scan` vì chi phí thấp hơn, dù index đã tồn tại. Để chứng minh index hoạt động trong môi trường demo, có thể seed thêm nhiều dòng hoặc tạm kiểm tra bằng:

```sql
SET enable_seqscan = off;

EXPLAIN ANALYZE
SELECT *
FROM article
WHERE status = 'published';
```

Sau khi kiểm tra xong:

```sql
SET enable_seqscan = on;
```

## Chứng minh cascade delete

Đếm article của author trước khi xóa:

```sql
SELECT count(*) FROM article WHERE author_id = 1;
```

Xóa author:

```bash
curl -X DELETE http://localhost:3000/authors/1
```

Đếm lại:

```sql
SELECT count(*) FROM article WHERE author_id = 1;
```

Kết quả mong đợi:

```text
count
-----
0
```

Điều này chứng minh FK `article.author_id` đang dùng `ON DELETE CASCADE`.

## Ghi chú về jsonb index

Bài yêu cầu index nóng trên `status`, nên B-tree index `IDX_article_status` là đủ cho query:

```sql
WHERE status = 'published'
```






