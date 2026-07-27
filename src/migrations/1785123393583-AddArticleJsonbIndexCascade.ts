import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddArticleJsonbIndexCascade1785123393583 implements MigrationInterface {
  name = 'AddArticleJsonbIndexCascade1785123393583';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "article" (
        "id" SERIAL NOT NULL,
        "title" character varying NOT NULL,
        "status" character varying(20) NOT NULL DEFAULT 'draft',
        "metadata" jsonb NOT NULL DEFAULT '{}',
        "author_id" integer NOT NULL,
        CONSTRAINT "PK_40808690eb7b915046558c0f81b" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_article_status" ON "article" ("status")
    `);
    await queryRunner.query(`
      ALTER TABLE "article"
      ADD CONSTRAINT "FK_16d4ce4c84bd9b8562c6f396262"
      FOREIGN KEY ("author_id")
      REFERENCES "authors"("id")
      ON DELETE CASCADE
      ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "article"
      DROP CONSTRAINT "FK_16d4ce4c84bd9b8562c6f396262"
    `);
    await queryRunner.query(`DROP INDEX "public"."IDX_article_status"`);
    await queryRunner.query(`DROP TABLE "article"`);
  }
}
