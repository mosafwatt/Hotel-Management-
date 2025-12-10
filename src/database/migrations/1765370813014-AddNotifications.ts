import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotifications1765370813014 implements MigrationInterface {
    name = 'AddNotifications1765370813014'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."room_availability_notifications_status_enum" AS ENUM('pending', 'notified_1month', 'notified_3weeks', 'notified_2weeks', 'notified_1week', 'notified_2days', 'available', 'expired')`);
        await queryRunner.query(`CREATE TABLE "room_availability_notifications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "room_id" uuid NOT NULL, "notification_date" TIMESTAMP NOT NULL, "status" "public"."room_availability_notifications_status_enum" NOT NULL DEFAULT 'pending', "send_countdown" boolean NOT NULL DEFAULT true, "language" character varying(10) NOT NULL DEFAULT 'en', "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_370770b9da409956657b3c694d7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "room_availability_notifications" ADD CONSTRAINT "FK_08abd0f22a68069276f520aa6bd" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "room_availability_notifications" ADD CONSTRAINT "FK_35f465ecf8d91955c116b1aaaa7" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "room_availability_notifications" DROP CONSTRAINT "FK_35f465ecf8d91955c116b1aaaa7"`);
        await queryRunner.query(`ALTER TABLE "room_availability_notifications" DROP CONSTRAINT "FK_08abd0f22a68069276f520aa6bd"`);
        await queryRunner.query(`DROP TABLE "room_availability_notifications"`);
        await queryRunner.query(`DROP TYPE "public"."room_availability_notifications_status_enum"`);
    }

}
