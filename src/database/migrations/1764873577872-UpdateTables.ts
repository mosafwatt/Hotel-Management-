import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateTables1764873577872 implements MigrationInterface {
    name = 'UpdateTables1764873577872'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "preferred_bed_type"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."booking_preferences_preferred_bed_type_enum"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "preferred_room_type"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "special_requests"`);
        await queryRunner.query(`CREATE TYPE "public"."booking_preferences_room_type_preference_enum" AS ENUM('single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room')`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "room_type_preference" "public"."booking_preferences_room_type_preference_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."booking_preferences_bed_type_preference_enum" AS ENUM('single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed')`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "bed_type_preference" "public"."booking_preferences_bed_type_preference_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."booking_preferences_payment_method_preference_enum" AS ENUM('credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing')`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "payment_method_preference" "public"."booking_preferences_payment_method_preference_enum"`);
        await queryRunner.query(`CREATE TYPE "public"."booking_preferences_vip_status_enum" AS ENUM('regular_guest', 'silver', 'gold', 'platinum', 'diamond', 'high_profile')`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "vip_status" "public"."booking_preferences_vip_status_enum" DEFAULT 'regular_guest'`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "special_request" jsonb`);

        // Update rooms table
        await queryRunner.query(`ALTER TYPE "public"."rooms_room_type_enum" RENAME TO "rooms_room_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."rooms_room_type_enum" AS ENUM('single', 'double', 'standard', 'deluxe', 'twin', 'suite', 'executive_suite', 'connecting_room')`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "room_type" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "room_type" TYPE "public"."rooms_room_type_enum" USING "room_type"::"text"::"public"."rooms_room_type_enum"`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "room_type" SET DEFAULT 'standard'`);
        await queryRunner.query(`DROP TYPE "public"."rooms_room_type_enum_old"`);

        // First update the bed_type enum type
        // Check if column has default and drop it first
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" DROP DEFAULT`);

        await queryRunner.query(`ALTER TYPE "public"."rooms_bed_type_enum" RENAME TO "rooms_bed_type_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."rooms_bed_type_enum" AS ENUM('single_bed', 'twin_beds', 'queen_bed', 'king_bed', 'extra_bed', 'sofa_bed', 'bunk_bed')`);

        // Temporarily convert to text to update values
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" TYPE text USING "bed_type"::text`);

        // Now update the values with text values
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'single_bed' WHERE "bed_type" = 'single'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'queen_bed' WHERE "bed_type" = 'queen'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'king_bed' WHERE "bed_type" = 'king'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'twin_beds' WHERE "bed_type" = 'twin'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'queen_bed' WHERE "bed_type" = 'double'`);

        // Now convert back to the new enum type
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" TYPE "public"."rooms_bed_type_enum" USING "bed_type"::"public"."rooms_bed_type_enum"`);

        // Set new default
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" SET DEFAULT 'queen_bed'`);
        await queryRunner.query(`DROP TYPE "public"."rooms_bed_type_enum_old"`);

        // Update users table
        await queryRunner.query(`ALTER TYPE "public"."users_profile_status_enum" RENAME TO "users_profile_status_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."users_profile_status_enum" AS ENUM('active', 'inactive')`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "profile_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "profile_status" TYPE "public"."users_profile_status_enum" USING "profile_status"::"text"::"public"."users_profile_status_enum"`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "profile_status" SET DEFAULT 'active'`);
        await queryRunner.query(`DROP TYPE "public"."users_profile_status_enum_old"`);

        // Update vip_status
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "vip_status"`);
        await queryRunner.query(`CREATE TYPE "public"."users_vip_status_enum" AS ENUM('regular_guest', 'vip', 'vip_gold', 'vip_platinum', 'corporate_vip', 'high_profile')`);
        await queryRunner.query(`ALTER TABLE "users" ADD "vip_status" "public"."users_vip_status_enum" NOT NULL DEFAULT 'regular_guest'`);

        // Update payments table
        await queryRunner.query(`ALTER TYPE "public"."payments_payment_method_enum" RENAME TO "payments_payment_method_enum_old"`);
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum" AS ENUM('credit_card', 'debit_card', 'cash', 'online_payment', 'bank_transfer', 'pos_terminal', 'loyalty_points', 'corporate_billing')`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" TYPE "public"."payments_payment_method_enum" USING "payment_method"::"text"::"public"."payments_payment_method_enum"`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_method_enum_old"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum_old" AS ENUM('bank_transfer', 'cash', 'credit_card', 'debit_card')`);
        await queryRunner.query(`ALTER TABLE "payments" ALTER COLUMN "payment_method" TYPE "public"."payments_payment_method_enum_old" USING "payment_method"::"text"::"public"."payments_payment_method_enum_old"`);
        await queryRunner.query(`DROP TYPE "public"."payments_payment_method_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."payments_payment_method_enum_old" RENAME TO "payments_payment_method_enum"`);

        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "vip_status"`);
        await queryRunner.query(`DROP TYPE "public"."users_vip_status_enum"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "vip_status" boolean NOT NULL DEFAULT false`);

        await queryRunner.query(`CREATE TYPE "public"."users_profile_status_enum_old" AS ENUM('active', 'inactive', 'suspended')`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "profile_status" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "profile_status" TYPE "public"."users_profile_status_enum_old" USING "profile_status"::"text"::"public"."users_profile_status_enum_old"`);
        await queryRunner.query(`ALTER TABLE "users" ALTER COLUMN "profile_status" SET DEFAULT 'active'`);
        await queryRunner.query(`DROP TYPE "public"."users_profile_status_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."users_profile_status_enum_old" RENAME TO "users_profile_status_enum"`);

        // Revert bed_type changes
        await queryRunner.query(`CREATE TYPE "public"."rooms_bed_type_enum_old" AS ENUM('double', 'king', 'queen', 'single', 'twin')`);

        // Drop default before conversion
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" DROP DEFAULT`);

        // Temporarily convert to text for data update
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" TYPE text USING "bed_type"::text`);

        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'single' WHERE "bed_type" = 'single_bed'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'queen' WHERE "bed_type" = 'queen_bed'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'king' WHERE "bed_type" = 'king_bed'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'twin' WHERE "bed_type" = 'twin_beds'`);
        await queryRunner.query(`UPDATE "rooms" SET "bed_type" = 'double' WHERE "bed_type" = 'queen_bed' AND "bed_type" != 'queen'`);

        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" TYPE "public"."rooms_bed_type_enum_old" USING "bed_type"::"public"."rooms_bed_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "bed_type" SET DEFAULT 'double'`);
        await queryRunner.query(`DROP TYPE "public"."rooms_bed_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."rooms_bed_type_enum_old" RENAME TO "rooms_bed_type_enum"`);

        await queryRunner.query(`CREATE TYPE "public"."rooms_room_type_enum_old" AS ENUM('double', 'single', 'twin')`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "room_type" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "room_type" TYPE "public"."rooms_room_type_enum_old" USING "room_type"::"text"::"public"."rooms_room_type_enum_old"`);
        await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "room_type" SET DEFAULT 'double'`);
        await queryRunner.query(`DROP TYPE "public"."rooms_room_type_enum"`);
        await queryRunner.query(`ALTER TYPE "public"."rooms_room_type_enum_old" RENAME TO "rooms_room_type_enum"`);

        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "special_request"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "vip_status"`);
        await queryRunner.query(`DROP TYPE "public"."booking_preferences_vip_status_enum"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "payment_method_preference"`);
        await queryRunner.query(`DROP TYPE "public"."booking_preferences_payment_method_preference_enum"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "bed_type_preference"`);
        await queryRunner.query(`DROP TYPE "public"."booking_preferences_bed_type_preference_enum"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" DROP COLUMN "room_type_preference"`);
        await queryRunner.query(`DROP TYPE "public"."booking_preferences_room_type_preference_enum"`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "special_requests" text`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "preferred_room_type" character varying(50)`);
        await queryRunner.query(`CREATE TYPE "public"."booking_preferences_preferred_bed_type_enum" AS ENUM('double', 'king', 'queen', 'single', 'twin')`);
        await queryRunner.query(`ALTER TABLE "booking_preferences" ADD "preferred_bed_type" "public"."booking_preferences_preferred_bed_type_enum"`);
    }
}