import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatePackages1765294344361 implements MigrationInterface {
    name = 'UpdatePackages1765294344361'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."packages_bed_type_enum" AS ENUM('single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed')`);
        await queryRunner.query(`ALTER TABLE "packages" ADD "bed_type" "public"."packages_bed_type_enum"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "packages" DROP COLUMN "bed_type"`);
        await queryRunner.query(`DROP TYPE "public"."packages_bed_type_enum"`);
    }

}
