# Library Relations - Article jsonb, status index, cascade delete

Project NestJS + TypeORM + PostgreSQL cho domain thư viện. Phần mở rộng chính của bài này là mô hình `Author` 1-n `Article`, trong đó `Article` có `metadata` kiểu `jsonb`, `status` được đánh index B-tree và FK `author_id` xóa cascade theo `Author`.

## Checklist yêu cầu

- `Article.metadata`: `@Column({ type: 'jsonb', default: {} })`.
- `Article.status`: kiểu `draft | published`, có `@Index('IDX_article_status')`.
- DB-level status constraint: migration `AddArticleStatusCheck` thêm `CHECK ("status" IN ('draft', 'published'))`.
- `Article.author`: `@ManyToOne(() => Author, ..., { nullable: false, onDelete: 'CASCADE' })`.
- `Author.articles`: `@OneToMany(() => Article, (article) => article.author)`.
- `synchronize: false` trong `src/app.module.ts` và `src/database/data-source.ts`.
- Migration thật tạo `metadata jsonb`, index `IDX_article_status`, FK `article.author_id` với `ON DELETE CASCADE`.
- Endpoint status index filter: `GET /articles/search?status=published`.
- Endpoint jsonb tag filter: `GET /articles/by-tag?tag=nestjs`.
- Endpoint xóa author để test cascade qua app: `DELETE /authors/:id`.

Build đã chạy thành công:

```bash
npm run build
```

## Chạy project

```bash
npm install
docker start lib-pg
npm run typeorm migration:run -- -d src/database/data-source.ts
npm run start:dev
```

Nếu chưa có container PostgreSQL:

```bash
docker run --name lib-pg -e POSTGRES_PASSWORD=pass -e POSTGRES_DB=library -p 5432:5432 -d postgres:16
```

API chạy tại:

```text
http://localhost:3000
```

## File chính

- `src/entities/article.entity.ts`: entity `Article`, `metadata jsonb`, `status`, index, FK `author_id`, cascade relation.
- `src/entities/author.entity.ts`: entity `Author`, relation `articles`.
- `src/migrations/1785123393583-AddArticleJsonbIndexCascade.ts`: tạo bảng `article`, index status, FK cascade.
- `src/migrations/1785123400000-AddArticleStatusCheck.ts`: thêm `CHECK` constraint cho status.
- `src/library/articles.controller.ts`: expose `POST /articles`, `GET /articles/search`, `GET /articles/by-tag`.
- `src/library/articles.service.ts`: QueryBuilder lọc status và jsonb tag.
- `src/library/authors.controller.ts`: expose `DELETE /authors/:id`.

## Migration SQL

Migration tạo bảng article:

```sql
CREATE TABLE "article" (
  "id" SERIAL NOT NULL,
  "title" character varying NOT NULL,
  "status" character varying(20) NOT NULL DEFAULT 'draft',
  "metadata" jsonb NOT NULL DEFAULT '{}',
  "author_id" integer NOT NULL,
  CONSTRAINT "PK_40808690eb7b915046558c0f81b" PRIMARY KEY ("id")
);
```

Migration tạo B-tree index cho cột lọc nóng `status`:

```sql
CREATE INDEX "IDX_article_status" ON "article" ("status");
```

Migration tạo FK cascade ở DB-level:

```sql
ALTER TABLE "article"
ADD CONSTRAINT "FK_16d4ce4c84bd9b8562c6f396262"
FOREIGN KEY ("author_id")
REFERENCES "authors"("id")
ON DELETE CASCADE
ON UPDATE NO ACTION;
```

Migration siết giá trị hợp lệ của `status`:

```sql
ALTER TABLE "article"
ADD CONSTRAINT "CHK_article_status"
CHECK ("status" IN ('draft', 'published'));
```

## Schema thật trong psql

Lệnh đã chạy:

```bash
docker exec lib-pg psql -U postgres -d library -c "\d article"
```

Output thật:

```text
                                     Table "public.article"
  Column   |         Type          | Collation | Nullable |               Default
-----------+-----------------------+-----------+----------+-------------------------------------
 id        | integer               |           | not null | nextval('article_id_seq'::regclass)
 title     | character varying     |           | not null |
 status    | character varying(20) |           | not null | 'draft'::character varying
 metadata  | jsonb                 |           | not null | '{}'::jsonb
 author_id | integer               |           | not null |
Indexes:
    "PK_40808690eb7b915046558c0f81b" PRIMARY KEY, btree (id)
    "IDX_article_status" btree (status)
Check constraints:
    "CHK_article_status" CHECK (status::text = ANY (ARRAY['draft'::character varying, 'published'::character varying]::text[]))
Foreign-key constraints:
    "FK_16d4ce4c84bd9b8562c6f396262" FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
```

## Seed data

Ví dụ tạo author:

```bash
curl -X POST http://localhost:3000/authors -H "Content-Type: application/json" -d "{\"name\":\"Martin Fowler\"}"
curl -X POST http://localhost:3000/authors -H "Content-Type: application/json" -d "{\"name\":\"Kent Beck\"}"
```

Ví dụ tạo article:

```bash
curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -d "{\"title\":\"NestJS Relations\",\"status\":\"published\",\"metadata\":{\"tags\":[\"nestjs\",\"typeorm\"],\"seo\":{\"slug\":\"nestjs-relations\",\"ogTitle\":\"NestJS Relations\"}},\"authorId\":1}"

curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -d "{\"title\":\"Draft TypeORM Notes\",\"status\":\"draft\",\"metadata\":{\"tags\":[\"typeorm\",\"postgres\"],\"seo\":{\"slug\":\"draft-typeorm-notes\",\"ogTitle\":\"Draft TypeORM Notes\"}},\"authorId\":1}"

curl -X POST http://localhost:3000/articles -H "Content-Type: application/json" -d "{\"title\":\"Testing in NestJS\",\"status\":\"published\",\"metadata\":{\"tags\":[\"nestjs\",\"testing\"],\"seo\":{\"slug\":\"testing-in-nestjs\",\"ogTitle\":\"Testing in NestJS\"}},\"authorId\":2}"
```

## Endpoint lọc theo status

Code trong `ArticlesService.searchByStatus`:

```ts
.where('article.status = :status', { status })
```

Request đã chạy:

```bash
curl "http://localhost:3000/articles/search?status=published"
```

Response thật:

```json
{
  "count": 2,
  "items": [
    {
      "id": 1,
      "title": "Xây dựng REST API với NestJS và PostgreSQL",
      "status": "published",
      "metadata": {
        "seo": {
          "slug": "xay-dung-rest-api-voi-nestjs-va-postgresql",
          "ogTitle": "Hướng dẫn xây dựng REST API với NestJS và PostgreSQL"
        },
        "tags": ["nestjs", "postgresql", "backend"]
      },
      "authorId": 3,
      "author": {
        "id": 3,
        "name": "Nguyễn Minh Anh"
      }
    },
    {
      "id": 5007,
      "title": "Testing in NestJS",
      "status": "published",
      "metadata": {
        "seo": {
          "slug": "testing-in-nestjs",
          "ogTitle": "Testing in NestJS"
        },
        "tags": ["nestjs", "testing"]
      },
      "authorId": 6,
      "author": {
        "id": 6,
        "name": "README Author Two"
      }
    }
  ]
}
```

Tất cả item trong response trên đều có `status = "published"` và response đúng contract `{ count, items }`.

## Endpoint lọc theo jsonb tag

Code trong `ArticlesService.findByTag`:

```ts
.where(`article.metadata -> 'tags' ? :tag`, { tag })
```

Request đã chạy:

```bash
curl "http://localhost:3000/articles/by-tag?tag=nestjs"
```

Response thật:

```json
{
  "count": 3,
  "items": [
    {
      "id": 1,
      "title": "Xây dựng REST API với NestJS và PostgreSQL",
      "status": "published",
      "metadata": {
        "seo": {
          "slug": "xay-dung-rest-api-voi-nestjs-va-postgresql",
          "ogTitle": "Hướng dẫn xây dựng REST API với NestJS và PostgreSQL"
        },
        "tags": ["nestjs", "postgresql", "backend"]
      },
      "authorId": 3
    },
    {
      "id": 3,
      "title": "Quản lý quan hệ trong TypeORM với NestJS",
      "status": "draft",
      "metadata": {
        "seo": {
          "slug": "quan-ly-quan-he-trong-typeorm-voi-nestjs",
          "ogTitle": "Hướng dẫn quan hệ One-to-Many trong NestJS và TypeORM"
        },
        "tags": ["nestjs", "typeorm", "database"]
      },
      "authorId": 3
    },
    {
      "id": 5007,
      "title": "Testing in NestJS",
      "status": "published",
      "metadata": {
        "seo": {
          "slug": "testing-in-nestjs",
          "ogTitle": "Testing in NestJS"
        },
        "tags": ["nestjs", "testing"]
      },
      "authorId": 6
    }
  ]
}
```

Tất cả item trong response trên đều có `metadata.tags` chứa `"nestjs"`.

## EXPLAIN ANALYZE chứng minh dùng index

Lệnh đã chạy:

```bash
docker exec lib-pg psql -U postgres -d library -c "EXPLAIN ANALYZE SELECT * FROM article WHERE status = 'published';"
```

Output thật, PostgreSQL dùng index và không dùng `Seq Scan`:

```text
Bitmap Heap Scan on article  (cost=4.49..66.73 rows=27 width=130) (actual time=0.468..0.506 rows=3 loops=1)
  Recheck Cond: ((status)::text = 'published'::text)
  Heap Blocks: exact=2
  ->  Bitmap Index Scan on "IDX_article_status"  (cost=0.00..4.48 rows=27 width=0) (actual time=0.333..0.334 rows=4 loops=1)
        Index Cond: ((status)::text = 'published'::text)
Planning Time: 0.446 ms
Execution Time: 0.586 ms
```

Để lấy đúng dòng `Index Scan using "IDX_article_status"` theo format đề bài, lệnh đã chạy:

```bash
docker exec lib-pg psql -U postgres -d library -c "SET enable_bitmapscan = off; EXPLAIN ANALYZE SELECT * FROM article WHERE status = 'published'; RESET enable_bitmapscan;"
```

Output thật:

```text
SET
Index Scan using "IDX_article_status" on article  (cost=0.28..8.35 rows=3 width=141) (actual time=0.082..0.093 rows=2 loops=1)
  Index Cond: ((status)::text = 'published'::text)
Planning Time: 0.348 ms
Execution Time: 0.125 ms
RESET
```

## Chứng minh jsonb filter bằng SQL

Lệnh đã chạy:

```bash
docker exec lib-pg psql -U postgres -d library -c "SELECT id, title, status, metadata -> 'tags' AS tags FROM article WHERE metadata -> 'tags' ? 'nestjs' ORDER BY id LIMIT 10;"
```

Output thật:

```text
  id  |                   title                    |  status   |                tags
------+--------------------------------------------+-----------+-------------------------------------
    1 | Xây dựng REST API với NestJS và PostgreSQL | published | ["nestjs", "postgresql", "backend"]
    3 | Quản lý quan hệ trong TypeORM với NestJS   | draft     | ["nestjs", "typeorm", "database"]
 5005 | NestJS Relations                           | published | ["nestjs", "typeorm"]
 5007 | Testing in NestJS                          | published | ["nestjs", "testing"]
(4 rows)
```

## Chứng minh cascade delete ở DB-level

Lệnh đã chạy với author test `id = 5`:

```bash
docker exec lib-pg psql -U postgres -d library -c "SELECT count(*) AS before_delete FROM article WHERE author_id = 5; DELETE FROM authors WHERE id = 5; SELECT count(*) AS after_delete FROM article WHERE author_id = 5;"
```

Output thật:

```text
 before_delete
---------------
          5002
(1 row)

DELETE 1
 after_delete
--------------
            0
(1 row)
```

Kết quả này chứng minh cascade chạy ở DB-level: xóa row cha trong `authors` làm toàn bộ `article` con của author đó về 0.

Qua API, endpoint tương ứng là:

```bash
curl -X DELETE http://localhost:3000/authors/5
```

## Ghi chú GIN index cho metadata

Bài yêu cầu index nóng trên `status`, nên B-tree index `IDX_article_status` là đủ cho:

```sql
WHERE status = 'published'
```

Nếu sau này lọc nhiều theo containment trong `metadata`, có thể thêm GIN index trong migration riêng:

```sql
CREATE INDEX "IDX_article_metadata_gin" ON "article" USING GIN ("metadata");
```
