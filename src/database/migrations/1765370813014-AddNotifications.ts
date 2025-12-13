import { MigrationInterface, QueryRunner } from "typeorm";

export class AddNotifications1765370813014 implements MigrationInterface {
    name = 'AddNotifications1765370813014'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if the ENUM type already exists
        const enumExists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM pg_type
                WHERE typname = 'room_availability_notifications_status_enum'
            )
        `);

        // Only create the ENUM if it doesn't exist
        if (!enumExists[0].exists) {
            await queryRunner.query(`
                CREATE TYPE "public"."room_availability_notifications_status_enum"
                AS ENUM('pending', 'notified_1month', 'notified_3weeks', 'notified_2weeks', 'notified_1week', 'notified_2days', 'available', 'expired')
            `);
        }

        // Check if table exists before creating
        const tableExists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_schema = 'public'
                AND table_name = 'room_availability_notifications'
            )
        `);

        if (!tableExists[0].exists) {
            await queryRunner.query(`
                CREATE TABLE "room_availability_notifications" (
                    "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                    "user_id" uuid NOT NULL,
                    "room_id" uuid NOT NULL,
                    "notification_date" TIMESTAMP NOT NULL,
                    "status" "public"."room_availability_notifications_status_enum" NOT NULL DEFAULT 'pending',
                    "send_countdown" boolean NOT NULL DEFAULT true,
                    "language" character varying(10) NOT NULL DEFAULT 'en',
                    "is_active" boolean NOT NULL DEFAULT true,
                    "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                    "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                    CONSTRAINT "PK_370770b9da409956657b3c694d7" PRIMARY KEY ("id")
                )
            `);
        }

        // Check if foreign key constraints exist before adding them
        // First FK: FK_08abd0f22a68069276f520aa6bd
        const fk1Exists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_schema = 'public'
                AND table_name = 'room_availability_notifications'
                AND constraint_name = 'FK_08abd0f22a68069276f520aa6bd'
            )
        `);

        if (!fk1Exists[0].exists) {
            await queryRunner.query(`
                ALTER TABLE "room_availability_notifications"
                ADD CONSTRAINT "FK_08abd0f22a68069276f520aa6bd"
                FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            `);
        }

        // Second FK: FK_35f465ecf8d91955c116b1aaaa7
        const fk2Exists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_schema = 'public'
                AND table_name = 'room_availability_notifications'
                AND constraint_name = 'FK_35f465ecf8d91955c116b1aaaa7'
            )
        `);

        if (!fk2Exists[0].exists) {
            await queryRunner.query(`
                ALTER TABLE "room_availability_notifications"
                ADD CONSTRAINT "FK_35f465ecf8d91955c116b1aaaa7"
                FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
            `);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Check and drop foreign key constraints if they exist
        const fk2Exists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_schema = 'public'
                AND table_name = 'room_availability_notifications'
                AND constraint_name = 'FK_35f465ecf8d91955c116b1aaaa7'
            )
        `);

        if (fk2Exists[0].exists) {
            await queryRunner.query(`
                ALTER TABLE "room_availability_notifications"
                DROP CONSTRAINT "FK_35f465ecf8d91955c116b1aaaa7"
            `);
        }

        const fk1Exists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.table_constraints
                WHERE constraint_schema = 'public'
                AND table_name = 'room_availability_notifications'
                AND constraint_name = 'FK_08abd0f22a68069276f520aa6bd'
            )
        `);

        if (fk1Exists[0].exists) {
            await queryRunner.query(`
                ALTER TABLE "room_availability_notifications"
                DROP CONSTRAINT "FK_08abd0f22a68069276f520aa6bd"
            `);
        }

        // Drop table if it exists
        const tableExists = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_schema = 'public'
                AND table_name = 'room_availability_notifications'
            )
        `);

        if (tableExists[0].exists) {
            await queryRunner.query(`DROP TABLE "room_availability_notifications"`);
        }

        // Check if any table is using the ENUM before dropping it
        const enumInUse = await queryRunner.query(`
            SELECT COUNT(*)
            FROM pg_type t
            JOIN pg_enum e ON t.oid = e.enumtypid
            WHERE t.typname = 'room_availability_notifications_status_enum'
        `);

        if (parseInt(enumInUse[0].count) === 0) {
            // Check if ENUM type exists before dropping
            const enumExists = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT 1 FROM pg_type
                    WHERE typname = 'room_availability_notifications_status_enum'
                )
            `);

            if (enumExists[0].exists) {
                await queryRunner.query(`DROP TYPE "public"."room_availability_notifications_status_enum"`);
            }
        }
    }
}