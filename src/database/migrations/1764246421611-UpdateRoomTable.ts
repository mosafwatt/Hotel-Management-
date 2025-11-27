import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateRoomTable1764246421611 implements MigrationInterface {
    name = 'UpdateRoomTable1764246421611'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rooms" ADD "building" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "room_type" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "max_guests" integer NOT NULL`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "room_count" integer NOT NULL DEFAULT '1'`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "is_available" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD "season" character varying(20) NOT NULL DEFAULT 'medium'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "season"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "is_available"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "room_count"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "max_guests"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "room_type"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "building"`);
    }

}
