import { MigrationInterface, QueryRunner } from "typeorm";

export class AddProfileTables1764786834012 implements MigrationInterface {
    name = 'AddProfileTables1764786834012'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if ENUM types already exist before creating them
        const enumTypes = await queryRunner.query(`
            SELECT typname
            FROM pg_type
            WHERE typcategory = 'E'
            AND typname IN (
                'booking_preferences_preferred_bed_type_enum',
                'bookings_status_enum',
                'service_usage_status_enum',
                'payments_payment_method_enum',
                'payments_status_enum',
                'users_gender_enum',
                'users_profile_status_enum'
            )
        `);

        const existingTypes = enumTypes.map((t: any) => t.typname);

        // Create ENUM types if they don't exist
        if (!existingTypes.includes('booking_preferences_preferred_bed_type_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."booking_preferences_preferred_bed_type_enum" AS ENUM('single', 'double', 'queen', 'king', 'twin')`);
        }

        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "booking_preferences" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid NOT NULL,
            "preferred_room_type" character varying(50),
            "preferred_bed_type" "public"."booking_preferences_preferred_bed_type_enum",
            "smoking_preference" boolean NOT NULL DEFAULT false,
            "preferred_floor_level" integer,
            "accessibility_needs" text,
            "special_requests" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "REL_ed2196cde1ea7b77af4b57fb06" UNIQUE ("user_id"),
            CONSTRAINT "PK_1102ad7b02fbbd7e5b783c08e31" PRIMARY KEY ("id")
        )`);

        if (!existingTypes.includes('bookings_status_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."bookings_status_enum" AS ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')`);
        }

        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "bookings" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid NOT NULL,
            "room_id" uuid,
            "stay_plan" character varying(100),
            "check_in_date" date NOT NULL,
            "check_out_date" date NOT NULL,
            "number_of_nights" integer NOT NULL,
            "number_of_guests" integer NOT NULL,
            "monthly_rent" numeric(10,2) NOT NULL,
            "total_rent" numeric(10,2) NOT NULL,
            "status" "public"."bookings_status_enum" NOT NULL DEFAULT 'pending',
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_bee6805982cc1e248e94ce94957" PRIMARY KEY ("id")
        )`);

        if (!existingTypes.includes('service_usage_status_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."service_usage_status_enum" AS ENUM('used', 'pending', 'cancelled')`);
        }

        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "service_usage" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid NOT NULL,
            "booking_id" uuid,
            "service_name" character varying(255) NOT NULL,
            "service_type" character varying(100) NOT NULL,
            "amount" numeric(10,2) NOT NULL,
            "usage_date" TIMESTAMP NOT NULL,
            "status" "public"."service_usage_status_enum" NOT NULL,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_5832b010bf050b5984adef06212" PRIMARY KEY ("id")
        )`);

        if (!existingTypes.includes('payments_payment_method_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."payments_payment_method_enum" AS ENUM('credit_card', 'debit_card', 'bank_transfer', 'cash')`);
        }

        if (!existingTypes.includes('payments_status_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('pending', 'completed', 'failed', 'refunded')`);
        }

        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "payments" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid NOT NULL,
            "booking_id" uuid,
            "payment_method" "public"."payments_payment_method_enum" NOT NULL,
            "card_holder_name" character varying(255),
            "card_last_four" character varying(4),
            "billing_address" text,
            "deposit_required" boolean NOT NULL DEFAULT false,
            "deposit_amount" numeric(10,2),
            "amount" numeric(10,2) NOT NULL,
            "currency" character varying(3) NOT NULL DEFAULT 'SAR',
            "status" "public"."payments_status_enum" NOT NULL DEFAULT 'pending',
            "payment_date" TIMESTAMP NOT NULL,
            "transaction_id" character varying(100),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id")
        )`);

        // Add columns to users table if they don't exist
        const userColumns = await queryRunner.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'users'
            AND column_name IN (
                'profile_image', 'gender', 'date_of_birth', 'nationality',
                'passport_id', 'profile_status', 'loyalty_program_id', 'vip_status'
            )
        `);

        const existingColumns = userColumns.map((c: any) => c.column_name);

        if (!existingColumns.includes('profile_image')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "profile_image" character varying(500)`);
        }

        if (!existingTypes.includes('users_gender_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."users_gender_enum" AS ENUM('male', 'female')`);
        }

        if (!existingColumns.includes('gender')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "gender" "public"."users_gender_enum"`);
        }

        if (!existingColumns.includes('date_of_birth')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "date_of_birth" date`);
        }

        if (!existingColumns.includes('nationality')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "nationality" character varying(100)`);
        }

        if (!existingColumns.includes('passport_id')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "passport_id" character varying(50)`);
        }

        if (!existingTypes.includes('users_profile_status_enum')) {
            await queryRunner.query(`CREATE TYPE "public"."users_profile_status_enum" AS ENUM('active', 'inactive', 'suspended')`);
        }

        if (!existingColumns.includes('profile_status')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "profile_status" "public"."users_profile_status_enum" NOT NULL DEFAULT 'active'`);
        }

        if (!existingColumns.includes('loyalty_program_id')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "loyalty_program_id" character varying(50)`);
        }

        if (!existingColumns.includes('vip_status')) {
            await queryRunner.query(`ALTER TABLE "users" ADD "vip_status" boolean NOT NULL DEFAULT false`);
        }

        // Add foreign key constraints if they don't exist
        const constraints = await queryRunner.query(`
            SELECT conname
            FROM pg_constraint
            WHERE conname IN (
                'FK_ed2196cde1ea7b77af4b57fb069',
                'FK_64cd97487c5c42806458ab5520c',
                'FK_0b0fc32fe6bd0119e281628df7a',
                'FK_3665d3303d4fad46b65578c6314',
                'FK_cf5be0df49ff482ff3189376c5e',
                'FK_427785468fb7d2733f59e7d7d39',
                'FK_e86edf76dc2424f123b9023a2b2'
            )
        `);

        const existingConstraints = constraints.map((c: any) => c.conname);

        if (!existingConstraints.includes('FK_ed2196cde1ea7b77af4b57fb069')) {
            await queryRunner.query(`ALTER TABLE "booking_preferences" ADD CONSTRAINT "FK_ed2196cde1ea7b77af4b57fb069" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }

        if (!existingConstraints.includes('FK_64cd97487c5c42806458ab5520c')) {
            await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_64cd97487c5c42806458ab5520c" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }

        if (!existingConstraints.includes('FK_0b0fc32fe6bd0119e281628df7a')) {
            await queryRunner.query(`ALTER TABLE "bookings" ADD CONSTRAINT "FK_0b0fc32fe6bd0119e281628df7a" FOREIGN KEY ("room_id") REFERENCES "rooms"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }

        if (!existingConstraints.includes('FK_3665d3303d4fad46b65578c6314')) {
            await queryRunner.query(`ALTER TABLE "service_usage" ADD CONSTRAINT "FK_3665d3303d4fad46b65578c6314" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }

        if (!existingConstraints.includes('FK_cf5be0df49ff482ff3189376c5e')) {
            await queryRunner.query(`ALTER TABLE "service_usage" ADD CONSTRAINT "FK_cf5be0df49ff482ff3189376c5e" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }

        if (!existingConstraints.includes('FK_427785468fb7d2733f59e7d7d39')) {
            await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_427785468fb7d2733f59e7d7d39" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }

        if (!existingConstraints.includes('FK_e86edf76dc2424f123b9023a2b2')) {
            await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_e86edf76dc2424f123b9023a2b2" FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove foreign key constraints
        try {
            await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "FK_e86edf76dc2424f123b9023a2b2"`);
            await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT IF EXISTS "FK_427785468fb7d2733f59e7d7d39"`);
            await queryRunner.query(`ALTER TABLE "service_usage" DROP CONSTRAINT IF EXISTS "FK_cf5be0df49ff482ff3189376c5e"`);
            await queryRunner.query(`ALTER TABLE "service_usage" DROP CONSTRAINT IF EXISTS "FK_3665d3303d4fad46b65578c6314"`);
            await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT IF EXISTS "FK_0b0fc32fe6bd0119e281628df7a"`);
            await queryRunner.query(`ALTER TABLE "bookings" DROP CONSTRAINT IF EXISTS "FK_64cd97487c5c42806458ab5520c"`);
            await queryRunner.query(`ALTER TABLE "booking_preferences" DROP CONSTRAINT IF EXISTS "FK_ed2196cde1ea7b77af4b57fb069"`);
        } catch (error) {
            console.log('Error dropping constraints:', error);
        }

        // Drop columns from users table
        try {
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "vip_status"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "loyalty_program_id"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "profile_status"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "passport_id"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "nationality"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "date_of_birth"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "gender"`);
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "profile_image"`);
        } catch (error) {
            console.log('Error dropping columns:', error);
        }

        // Drop tables
        try {
            await queryRunner.query(`DROP TABLE IF EXISTS "payments"`);
            await queryRunner.query(`DROP TABLE IF EXISTS "service_usage"`);
            await queryRunner.query(`DROP TABLE IF EXISTS "bookings"`);
            await queryRunner.query(`DROP TABLE IF EXISTS "booking_preferences"`);
        } catch (error) {
            console.log('Error dropping tables:', error);
        }

        // Drop ENUM types
        try {
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."users_profile_status_enum"`);
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."users_gender_enum"`);
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."payments_status_enum"`);
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."payments_payment_method_enum"`);
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."service_usage_status_enum"`);
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."bookings_status_enum"`);
            await queryRunner.query(`DROP TYPE IF EXISTS "public"."booking_preferences_preferred_bed_type_enum"`);
        } catch (error) {
            console.log('Error dropping types:', error);
        }
    }
}