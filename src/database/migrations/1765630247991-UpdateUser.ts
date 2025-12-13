import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateUser1765630247991 implements MigrationInterface {
    name = 'UpdateUser1765630247991'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" ADD "secondary_contact_number" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "users" ADD "secondary_email" character varying(255)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "secondary_email"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "secondary_contact_number"`);
    }

}
