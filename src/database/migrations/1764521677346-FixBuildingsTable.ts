import { MigrationInterface, QueryRunner } from "typeorm";

export class FixBuildingsTable1764521677346 implements MigrationInterface {
    name = 'FixBuildingsTable1764521677346'


    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if buildings table already exists
        const buildingsTable = await queryRunner.query(`
            SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_schema = 'public'
                AND table_name = 'buildings'
            )
        `);

        if (!buildingsTable[0].exists) {
            // Create buildings table
            await queryRunner.query(`
                CREATE TABLE "buildings" (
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
                    "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                    CONSTRAINT "PK_38f1715549d276b6351d3f4e52c" PRIMARY KEY ("type")
                )
            `);

            // Insert default buildings
            await queryRunner.query(`
                INSERT INTO "buildings" ("type", "name_en", "name_ar", "description_en", "description_ar", "offer_kind_en", "offer_kind_ar", "packages_en", "packages_ar", "badge", "image_url")
                VALUES
                ('el_souq', 'El Souq Building', 'مبنى السوق', 'Luxury accommodations in traditional market area', 'إقامة فاخرة في منطقة السوق التقليدية', 'Traditional Luxury', 'رفاهية تقليدية', 'Premium room, cleaning, breakfast, WiFi', 'غرفة فاخرة، تنظيف، إفطار، وايفاي', 'Popular', '/home/buildings/el_souq.png'),
                ('garden', 'Garden Building', 'مبنى الحديقة', 'Serene garden view rooms', 'غرف مطلة على الحديقة', 'Garden Retreat', 'ملاذ الحديقة', 'Garden room, cleaning, breakfast', 'غرفة حديقة، تنظيف، إفطار', 'Tranquil', '/home/buildings/garden.png')
            `);
        }

        // Check current rooms table structure
        const roomColumns = await queryRunner.query(`
            SELECT column_name
            FROM information_schema.columns
            WHERE table_name = 'rooms'
            AND table_schema = 'public'
        `);

        const columnNames = roomColumns.map((col: any) => col.column_name);

        // Update rooms table structure safely
        if (columnNames.includes('updatedat')) {
            await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "updatedat"`);
        }

        if (columnNames.includes('building') && !columnNames.includes('building_type')) {
            // Migrate from building to building_type
            await queryRunner.query(`ALTER TABLE "rooms" ADD COLUMN "building_type" character varying(50)`);
            await queryRunner.query(`UPDATE "rooms" SET "building_type" = "building"`);
            await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN "building"`);
            await queryRunner.query(`ALTER TABLE "rooms" ALTER COLUMN "building_type" SET NOT NULL`);
        } else if (!columnNames.includes('building_type')) {
            await queryRunner.query(`ALTER TABLE "rooms" ADD COLUMN "building_type" character varying(50) NOT NULL DEFAULT 'el_souq'`);
        }

        if (!columnNames.includes('updated_at')) {
            await queryRunner.query(`ALTER TABLE "rooms" ADD COLUMN "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
        }

        // Add foreign key constraint
        const constraints = await queryRunner.query(`
            SELECT constraint_name
            FROM information_schema.table_constraints
            WHERE table_name = 'rooms'
            AND constraint_type = 'FOREIGN KEY'
            AND constraint_name LIKE '%building%'
        `);

        if (constraints.length === 0) {
            await queryRunner.query(`
                ALTER TABLE "rooms"
                ADD CONSTRAINT "FK_4b25bf4e1f3f50d1d8f6fb66f19"
                FOREIGN KEY ("building_type") REFERENCES "buildings"("type")
                ON DELETE NO ACTION ON UPDATE NO ACTION
            `);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Revert changes
        await queryRunner.query(`ALTER TABLE "rooms" DROP CONSTRAINT IF EXISTS "FK_4b25bf4e1f3f50d1d8f6fb66f19"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN IF EXISTS "updated_at"`);
        await queryRunner.query(`ALTER TABLE "rooms" DROP COLUMN IF EXISTS "building_type"`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD COLUMN "building" character varying(50) NOT NULL DEFAULT 'el_souq'`);
        await queryRunner.query(`ALTER TABLE "rooms" ADD COLUMN "updatedAt" TIMESTAMP NOT NULL DEFAULT now()`);
        await queryRunner.query(`DROP TABLE IF EXISTS "buildings"`);
    }
}