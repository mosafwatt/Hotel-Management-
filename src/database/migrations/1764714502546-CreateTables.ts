import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateTables1764714502546 implements MigrationInterface {
    name = 'CreateTables1764714502546'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "token_hash" character varying(500) NOT NULL, "user_id" uuid NOT NULL, "expires_at" TIMESTAMP NOT NULL, "is_revoked" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_7d8bee0204106019488c4c50ffa" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "full_name" character varying(255) NOT NULL, "mobile_number" character varying(20) NOT NULL, "email" character varying(255) NOT NULL, "password" character varying(255) NOT NULL, "is_verified" boolean NOT NULL DEFAULT false, "otp_code" character varying(10), "otp_expiry" TIMESTAMP, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
    await queryRunner.query(`CREATE TABLE "buildings" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "type" character varying(50) NOT NULL,
        "name_en" character varying(255) NOT NULL,
        "name_ar" character varying(255) NOT NULL,
        "description_en" text NOT NULL,
        "description_ar" text NOT NULL,
        "image_url" character varying(500),
        "offer_kind_en" character varying(255),
        "offer_kind_ar" character varying(255),
        "packages_en" text,
        "packages_ar" text,
        "badge" character varying(100),
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),r
        CONSTRAINT "PK_bc65c1acce268c383e41a69003a" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_buildings_type" UNIQUE ("type")
    )`);
            await queryRunner.query(`CREATE TABLE "facilities" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "facility_type" character varying(50) NOT NULL, "title_en" character varying(255) NOT NULL, "title_ar" character varying(255) NOT NULL, "options" jsonb, "category" character varying(100), "service_type" character varying(50), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_2e6c685b2e1195e6d6394a22bc7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_78710d83553ccb02b9d2474f9f" ON "facilities" ("facility_type") `);
        await queryRunner.query(`CREATE TYPE "public"."rooms_room_type_enum" AS ENUM('single', 'double', 'twin')`);
        await queryRunner.query(`CREATE TYPE "public"."rooms_bed_type_enum" AS ENUM('single', 'double', 'queen', 'king', 'twin')`);
        await queryRunner.query(`CREATE TABLE "rooms" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name_en" character varying(255) NOT NULL, "name_ar" character varying(255) NOT NULL, "building_type" character varying(50) NOT NULL, "room_type" "public"."rooms_room_type_enum" NOT NULL DEFAULT 'double', "bed_type" "public"."rooms_bed_type_enum" NOT NULL DEFAULT 'double', "max_guests" integer NOT NULL, "room_count" integer NOT NULL DEFAULT '1', "is_available" boolean NOT NULL DEFAULT true, "season" character varying(20) NOT NULL DEFAULT 'medium', "price_sar" numeric(10,2) NOT NULL, "price_usd" numeric(10,2) NOT NULL, "currency_sar_ar" character varying(20) NOT NULL DEFAULT 'ر.س', "currency_sar_en" character varying(20) NOT NULL DEFAULT 'SAR', "currency_usd_en" character varying(20) NOT NULL DEFAULT 'USD', "currency_usd_ar" character varying(20) NOT NULL DEFAULT 'دولار', "main_image" character varying(500) NOT NULL, "show_dosh" boolean NOT NULL DEFAULT false, "show_screen" boolean NOT NULL DEFAULT false, "show_wifi" boolean NOT NULL DEFAULT false, "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0368a2d7c215f2d0458a54933f2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "packages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "building_type" character varying(50), "name_en" character varying(255), "name_ar" character varying(255), "description_en" character varying(500) NOT NULL, "description_ar" character varying(500) NOT NULL, "price_sar" numeric(10,2) NOT NULL, "price_usd" numeric(10,2) NOT NULL, "currency_sar_ar" character varying(20) NOT NULL DEFAULT 'ر.س', "currency_sar_en" character varying(20) NOT NULL DEFAULT 'SAR', "currency_usd_ar" character varying(20) NOT NULL DEFAULT 'دولار', "currency_usd_en" character varying(20) NOT NULL DEFAULT 'USD', "image" character varying(500) NOT NULL, "badge" character varying(100), "offer_kind_en" character varying(255), "offer_kind_ar" character varying(255), "packages_en" character varying(500), "packages_ar" character varying(500), "duration_months" integer NOT NULL DEFAULT '1', "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_020801f620e21f943ead9311c98" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "room_facilities" ("room_id" uuid NOT NULL, "facility_id" uuid NOT NULL, CONSTRAINT "PK_207393af1616e12f01c81826da1" PRIMARY KEY ("room_id", "facility_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_498a00b14747f58a48ef85cc29" ON "room_facilities" ("room_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_95cf3174a66516f562c3544f4f" ON "room_facilities" ("facility_id") `);
        await queryRunner.query(`CREATE TABLE "package_facilities" ("package_id" uuid NOT NULL, "facility_id" uuid NOT NULL, CONSTRAINT "PK_5bc3bdd80c72790fc3e76d520d0" PRIMARY KEY ("package_id", "facility_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_03617367d9788fa9eb0b259da6" ON "package_facilities" ("package_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_423f164a1c055b83fbd5963caa" ON "package_facilities" ("facility_id") `);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" ADD CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "packages" ADD CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b" FOREIGN KEY ("building_type") REFERENCES "buildings"("type") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "room_facilities" ADD CONSTRAINT "FK_498a00b14747f58a48ef85cc29e" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "room_facilities" ADD CONSTRAINT "FK_95cf3174a66516f562c3544f4f4" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "package_facilities" ADD CONSTRAINT "FK_03617367d9788fa9eb0b259da6c" FOREIGN KEY ("package_id") REFERENCES "packages"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "package_facilities" ADD CONSTRAINT "FK_423f164a1c055b83fbd5963caab" FOREIGN KEY ("facility_id") REFERENCES "facilities"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "package_facilities" DROP CONSTRAINT "FK_423f164a1c055b83fbd5963caab"`);
        await queryRunner.query(`ALTER TABLE "package_facilities" DROP CONSTRAINT "FK_03617367d9788fa9eb0b259da6c"`);
        await queryRunner.query(`ALTER TABLE "room_facilities" DROP CONSTRAINT "FK_95cf3174a66516f562c3544f4f4"`);
        await queryRunner.query(`ALTER TABLE "room_facilities" DROP CONSTRAINT "FK_498a00b14747f58a48ef85cc29e"`);
        await queryRunner.query(`ALTER TABLE "packages" DROP CONSTRAINT "FK_5ae1a78786f0fc0afe74453643b"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);
        await queryRunner.query(`ALTER TABLE "refresh_tokens" DROP CONSTRAINT "FK_3ddc983c5f7bcf132fd8732c3f4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_423f164a1c055b83fbd5963caa"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_03617367d9788fa9eb0b259da6"`);
        await queryRunner.query(`DROP TABLE "package_facilities"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_95cf3174a66516f562c3544f4f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_498a00b14747f58a48ef85cc29"`);
        await queryRunner.query(`DROP TABLE "room_facilities"`);
        await queryRunner.query(`DROP TABLE "packages"`);
        await queryRunner.query(`DROP TABLE "rooms"`);
        await queryRunner.query(`DROP TYPE "public"."rooms_bed_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."rooms_room_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_78710d83553ccb02b9d2474f9f"`);
        await queryRunner.query(`DROP TABLE "facilities"`);
        await queryRunner.query(`DROP TABLE "buildings"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TABLE "refresh_tokens"`);
    }

}
