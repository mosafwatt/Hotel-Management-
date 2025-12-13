import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStaySummary1765624451424 implements MigrationInterface {
    name = 'AddStaySummary1765624451424'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "stay_summaries" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "stay_plan" character varying, "start_date" TIMESTAMP, "end_date" TIMESTAMP, "total_rent" numeric(12,2), "monthly_rent" numeric(12,2), "status" character varying(50) DEFAULT 'inactive', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_05b91f9dc0c191abbcd7e50422a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "stay_summaries" ADD CONSTRAINT "FK_056b1bfb38966cb59ec399314f6" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "stay_summaries" DROP CONSTRAINT "FK_056b1bfb38966cb59ec399314f6"`);
        await queryRunner.query(`DROP TABLE "stay_summaries"`);
    }

}
