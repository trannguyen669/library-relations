import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddArticleStatusCheck1785123400000 implements MigrationInterface {
  name = 'AddArticleStatusCheck1785123400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "article"
      ADD CONSTRAINT "CHK_article_status"
      CHECK ("status" IN ('draft', 'published'))
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "article"
      DROP CONSTRAINT "CHK_article_status"
    `);
  }
}
