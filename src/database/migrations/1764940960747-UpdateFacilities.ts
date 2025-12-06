import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateFacilities1764940960747 implements MigrationInterface {
    name = 'UpdateFacilities1764940960747'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "facilities" ALTER COLUMN "options" SET DEFAULT '[]'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "facilities" ALTER COLUMN "options" DROP DEFAULT`);
    }

}
