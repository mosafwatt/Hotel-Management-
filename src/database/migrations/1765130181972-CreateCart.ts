import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCart1765130181972 implements MigrationInterface {
    name = 'CreateCart1765130181972'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."carts_item_type_enum" AS ENUM('room', 'package')`);
        await queryRunner.query(`CREATE TABLE "carts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "room_id" uuid, "package_id" uuid, "item_type" "public"."carts_item_type_enum" NOT NULL, "quantity" integer NOT NULL DEFAULT '1', "price_sar" numeric(10,2) NOT NULL, "price_usd" numeric(10,2) NOT NULL, "currency" character varying(10) NOT NULL DEFAULT 'SAR', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b5f695a59f5ebb50af3c8160816" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "booking_packages" ("booking_id" uuid NOT NULL, "package_id" uuid NOT NULL, CONSTRAINT "PK_6a06d47977a19eb985a094f09ec" PRIMARY KEY ("booking_id", "package_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_320afb4f91fcd96b0e0796d093" ON "booking_packages" ("booking_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_c12021084411dbc45af1b2d7a0" ON "booking_packages" ("package_id") `);
        await queryRunner.query(`ALTER TABLE "bookings" ADD "booking_reference" character varying(50) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "UQ_5ba137683172608bf22d69538a0" UNIQUE ("booking_reference")`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD "currency" character varying(10) NOT NULL DEFAULT 'SAR'`);
        await queryRunner.query(`ALTER TABLE "bookings" ADD "special_requests" text`);
        await queryRunner.query(`ALTER TYPE "public"."bookings_status_enum" RENAME TO "bookings_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum" AS ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')`);
        await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" TYPE "public"."bookings_status_enum" USING "status"::"text"::"public"."bookings_status_enum"`);
        await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" SET DEFAULT 'pending'`);
        await queryRunner.query(`DROP TYPE "public"."bookings_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "carts" ADD CONSTRAINT "FK_2ec1c94a977b940d85a4f498aea" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "carts" ADD CONSTRAINT "FK_714fdb800e5b1e163717e8705a4" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "carts" ADD CONSTRAINT "FK_01ca6f2ac1a7c5e90e2ec02ae50" FOREIGN KEY ("package_id") REFERENCES "packages"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "booking_packages" ADD CONSTRAINT "FK_320afb4f91fcd96b0e0796d0934" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "booking_packages" ADD CONSTRAINT "FK_c12021084411dbc45af1b2d7a01" FOREIGN KEY ("package_id") REFERENCES "packages"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "booking_packages" DROP CONSTRAINT "FK_c12021084411dbc45af1b2d7a01"`);
        await queryRunner.query(`ALTER TABLE "booking_packages" DROP CONSTRAINT "FK_320afb4f91fcd96b0e0796d0934"`);
        await queryRunner.query(`ALTER TABLE "carts" DROP CONSTRAINT "FK_01ca6f2ac1a7c5e90e2ec02ae50"`);
        await queryRunner.query(`ALTER TABLE "carts" DROP CONSTRAINT "FK_714fdb800e5b1e163717e8705a4"`);
        await queryRunner.query(`ALTER TABLE "carts" DROP CONSTRAINT "FK_2ec1c94a977b940d85a4f498aea"`);
        await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum_old" AS ENUM('cancelled', 'completed', 'confirmed', 'pending')`);
        await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" TYPE "public"."bookings_status_enum_old" USING "status"::"text"::"public"."bookings_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" SET DEFAULT 'pending'`);
        await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."bookings_status_enum_old" RENAME TO "bookings_status_enum"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "special_requests"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "currency"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "UQ_5ba137683172608bf22d69538a0"`);
        await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "booking_reference"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_c12021084411dbc45af1b2d7a0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_320afb4f91fcd96b0e0796d093"`);
        await queryRunner.query(`DROP TABLE "booking_packages"`);
        await queryRunner.query(`DROP TABLE "carts"`);
        await queryRunner.query(`DROP TYPE "public"."carts_item_type_enum"`);
    }

}
