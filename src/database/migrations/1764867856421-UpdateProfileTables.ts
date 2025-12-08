import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateProfileTables1764867856421 implements MigrationInterface {
    name = 'UpdateProfileTables1764867856421'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if columns exist before trying to drop/modify them
        const tableInfo = await queryRunner.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'bookings'
            AND column_name IN ('number_of_nights', 'stay_plan', 'check_in_date', 'check_out_date')
        `);

        const existingColumns = tableInfo.map((c: any) => c.column_name);

        // Drop number_of_nights only if it exists
        if (existingColumns.includes('number_of_nights')) {
            await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "number_of_nights"`);
        }

        // Drop foreign key constraint if it exists
        try {
            await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_0b0fc32fe6bd0119e281628df7a"`);
        } catch (error) {
            console.log('FK constraint might not exist:', error);
        }

        // Make room_id NOT NULL if it exists
        if (existingColumns.includes('room_id')) {
            await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "room_id" SET NOT NULL`);
        }

        // Update check_in_date from DATE to TIMESTAMP if it exists
        if (existingColumns.includes('check_in_date')) {
            // First check the current type
            const columnType = await queryRunner.query(`
                SELECT data_type
                FROM information_schema.columns
                WHERE table_name = 'bookings'
                AND column_name = 'check_in_date'
            `);

            if (columnType[0]?.data_type === 'date') {
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "check_in_date"`);
                await queryRunner.query(`ALTER TABLE "bookings" ADD "check_in_date" TIMESTAMP NOT NULL`);
            }
        }

        // Update check_out_date from DATE to TIMESTAMP if it exists
        if (existingColumns.includes('check_out_date')) {
            const columnType = await queryRunner.query(`
                SELECT data_type
                FROM information_schema.columns
                WHERE table_name = 'bookings'
                AND column_name = 'check_out_date'
            `);

            if (columnType[0]?.data_type === 'date') {
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "check_out_date"`);
                await queryRunner.query(`ALTER TABLE "bookings" ADD "check_out_date" TIMESTAMP NOT NULL`);
            }
        }

        // Set default for number_of_guests if it exists
        if (existingColumns.includes('number_of_guests')) {
            await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "number_of_guests" SET DEFAULT '1'`);
        }

        // Update stay_plan if it exists
        if (existingColumns.includes('stay_plan')) {
            await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "stay_plan"`);
            await queryRunner.query(`ALTER TABLE "bookings" ADD "stay_plan" character varying(50) NOT NULL`);
        }

        // Check if bookings_status_enum exists and update it
        const enumExists = await queryRunner.query(`
            SELECT typname
            FROM pg_type
            WHERE typcategory = 'E'
            AND typname = 'bookings_status_enum'
        `);

        if (enumExists.length > 0) {
            // Check current enum values
            const currentEnumValues = await queryRunner.query(`
                SELECT enumlabel
                FROM pg_enum
                JOIN pg_type ON pg_enum.enumtypid = pg_type.oid
                WHERE pg_type.typname = 'bookings_status_enum'
            `);

            const currentValues = currentEnumValues.map((v: any) => v.enumlabel);

            // Only proceed with migration if we have old values to update
            if (currentValues.includes('checked_in') || currentValues.includes('checked_out')) {
                // Create a temporary text column to hold the transformed values
                await queryRunner.query(`ALTER TABLE "bookings" ADD COLUMN "status_temp" text`);

                // Copy and transform data
                await queryRunner.query(`
                    UPDATE "bookings"
                    SET "status_temp" =
                        CASE
                            WHEN status::text IN ('checked_in', 'checked_out') THEN 'completed'
                            ELSE status::text
                        END
                `);

                // Drop the old enum column
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "status"`);

                // Create new enum type
                await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum_new" AS ENUM('pending', 'confirmed', 'cancelled', 'completed')`);

                // Add new column with the new enum type
                await queryRunner.query(`ALTER TABLE "bookings" ADD COLUMN "status" "public"."bookings_status_enum_new" DEFAULT 'pending'::bookings_status_enum_new`);

                // Copy data from temp column to new column
                await queryRunner.query(`
                    UPDATE "bookings"
                    SET "status" = status_temp::"public"."bookings_status_enum_new"
                    WHERE status_temp IS NOT NULL
                `);

                // Drop the temporary column
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "status_temp"`);

                // Drop the old enum type
                await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);

                // Rename the new enum type
                await queryRunner.query(`ALTER TYPE "public"."bookings_status_enum_new" RENAME TO "bookings_status_enum"`);

                // Set the default value
                await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" SET DEFAULT 'pending'::bookings_status_enum`);
            } else {
                // Check if we need to add 'completed' to the enum
                if (!currentValues.includes('completed')) {
                    // Try to add 'completed' to existing enum
                    try {
                        await queryRunner.query(`
                            ALTER TYPE "public"."bookings_status_enum"
                            ADD VALUE 'completed' AFTER 'cancelled'
                        `);
                    } catch (error) {
                        console.log('Error adding completed to enum:', error);
                    }
                }
            }
        } else {
            // Create the enum if it doesn't exist
            await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum" AS ENUM('pending', 'confirmed', 'cancelled', 'completed')`);

            // If status column exists, update it to use the new enum
            if (existingColumns.includes('status')) {
                // First convert any old values
                await queryRunner.query(`
                    UPDATE "bookings"
                    SET "status" = 'completed'
                    WHERE "status" IN ('checked_in', 'checked_out')
                `);

                // Convert column to text temporarily
                await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" TYPE text`);

                // Convert to new enum type
                await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" TYPE "public"."bookings_status_enum" USING status::"public"."bookings_status_enum"`);
                await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" SET DEFAULT 'pending'`);
            }
        }

        // Re-add foreign key constraint
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_0b0fc32fe6bd0119e281628df7a" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraint
        try {
            await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT "FK_0b0fc32fe6bd0119e281628df7a"`);
        } catch (error) {
            console.log('Error dropping constraint:', error);
        }

        // Handle enum reversion
        const enumExists = await queryRunner.query(`
            SELECT typname
            FROM pg_type
            WHERE typcategory = 'E'
            AND typname = 'bookings_status_enum'
        `);

        if (enumExists.length > 0) {
            // Check current enum values
            const currentEnumValues = await queryRunner.query(`
                SELECT enumlabel
                FROM pg_enum
                JOIN pg_type ON pg_enum.enumtypid = pg_type.oid
                WHERE pg_type.typname = 'bookings_status_enum'
            `);

            const currentValues = currentEnumValues.map((v: any) => v.enumlabel);

            // If we have 'completed' value (from our migration), revert to old enum
            if (currentValues.includes('completed')) {
                // Create a temporary text column
                await queryRunner.query(`ALTER TABLE "bookings" ADD COLUMN "status_temp" text`);

                // Copy and transform data - convert 'completed' back to 'checked_out'
                await queryRunner.query(`
                    UPDATE "bookings"
                    SET "status_temp" =
                        CASE
                            WHEN status::text = 'completed' THEN 'checked_out'
                            ELSE status::text
                        END
                `);

                // Drop the current enum column
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "status"`);

                // Create old enum type
                await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum_old" AS ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')`);

                // Add new column with old enum type
                await queryRunner.query(`ALTER TABLE "bookings" ADD COLUMN "status" "public"."bookings_status_enum_old" DEFAULT 'pending'::bookings_status_enum_old`);

                // Copy data from temp column
                await queryRunner.query(`
                    UPDATE "bookings"
                    SET "status" = status_temp::"public"."bookings_status_enum_old"
                    WHERE status_temp IS NOT NULL
                `);

                // Drop temporary column
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "status_temp"`);

                // Drop the new enum type
                await queryRunner.query(`DROP TYPE "public"."bookings_status_enum"`);

                // Rename old enum type back to original name
                await queryRunner.query(`ALTER TYPE "public"."bookings_status_enum_old" RENAME TO "bookings_status_enum"`);

                // Set default value
                await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "status" SET DEFAULT 'pending'::bookings_status_enum`);
            }
        }

        // Get current columns for down migration
        const tableInfo = await queryRunner.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'bookings'
        `);

        const existingColumns = tableInfo.map((c: any) => c.column_name);

        // Revert stay_plan changes
        if (existingColumns.includes('stay_plan')) {
            await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "stay_plan"`);
            await queryRunner.query(`ALTER TABLE "bookings" ADD "stay_plan" character varying(100)`);
        }

        // Revert number_of_guests default
        if (existingColumns.includes('number_of_guests')) {
            await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "number_of_guests" DROP DEFAULT`);
        }

        // Revert check_out_date to DATE
        if (existingColumns.includes('check_out_date')) {
            const columnType = await queryRunner.query(`
                SELECT data_type
                FROM information_schema.columns
                WHERE table_name = 'bookings'
                AND column_name = 'check_out_date'
            `);

            if (columnType[0]?.data_type === 'timestamp without time zone') {
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "check_out_date"`);
                await queryRunner.query(`ALTER TABLE "bookings" ADD "check_out_date" date NOT NULL`);
            }
        }

        // Revert check_in_date to DATE
        if (existingColumns.includes('check_in_date')) {
            const columnType = await queryRunner.query(`
                SELECT data_type
                FROM information_schema.columns
                WHERE table_name = 'bookings'
                AND column_name = 'check_in_date'
            `);

            if (columnType[0]?.data_type === 'timestamp without time zone') {
                await queryRunner.query(`ALTER TABLE "bookings" DROP COLUMN "check_in_date"`);
                await queryRunner.query(`ALTER TABLE "bookings" ADD "check_in_date" date NOT NULL`);
            }
        }

        // Revert room_id to nullable
        if (existingColumns.includes('room_id')) {
            await queryRunner.query(`ALTER TABLE "bookings" ALTER COLUMN "room_id" DROP NOT NULL`);
        }

        // Re-add foreign key constraint
        await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_0b0fc32fe6bd0119e281628df7a" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);

        // Add number_of_nights back if it doesn't exist
        if (!existingColumns.includes('number_of_nights')) {
            await queryRunner.query(`ALTER TABLE "bookings" ADD "number_of_nights" integer NOT NULL`);
        }
    }
}