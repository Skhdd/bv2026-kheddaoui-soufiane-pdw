import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1794186999993 implements MigrationInterface {
  name = 'InitialSchema1794186999993';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TYPE "public"."account_status_enum" AS ENUM(
                'ACTIVE',
                'LOCKED',
                'DISABLED',
                'PENDING_DELETION',
                'ANONYMIZED'
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "account" (
                "id" character varying(26) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "version" integer NOT NULL DEFAULT '1',
                "status" "public"."account_status_enum" NOT NULL DEFAULT 'ACTIVE',
                "anonymized_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_54115ee388cdb6d86bb4bf5b2ea" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "password_credential" (
                "id" character varying(26) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "version" integer NOT NULL DEFAULT '1',
                "account_id" character varying(26) NOT NULL,
                "password_hash" character varying(255) NOT NULL,
                "hash_version" integer NOT NULL DEFAULT '1',
                "failed_attempts" integer NOT NULL DEFAULT '0',
                "locked_until" TIMESTAMP WITH TIME ZONE,
                "changed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "disabled_at" TIMESTAMP WITH TIME ZONE,
                "last_used_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "REL_1efdc6d44a9277910c368f00dc" UNIQUE ("account_id"),
                CONSTRAINT "PK_34b5bc8a1c951fba48c5d596599" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "auth_session" (
                "id" character varying(26) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "version" integer NOT NULL DEFAULT '1',
                "account_id" character varying(26) NOT NULL,
                "access_version" integer NOT NULL DEFAULT '1',
                "csrf_token_hash" character varying(64) NOT NULL,
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "revoked_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_19354ed146424a728c1112a8cbf" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_auth_session_account_id" ON "auth_session" ("account_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "auth_refresh_token" (
                "id" character varying(26) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "version" integer NOT NULL DEFAULT '1',
                "session_id" character varying(26) NOT NULL,
                "token_hash" character varying(64) NOT NULL,
                "parent_id" character varying(26),
                "replaced_by_id" character varying(26),
                "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "consumed_at" TIMESTAMP WITH TIME ZONE,
                "revoked_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_57203170666c2ed599635e17a81" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_auth_refresh_token_session_id" ON "auth_refresh_token" ("session_id")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_auth_refresh_token_parent_id" ON "auth_refresh_token" ("parent_id")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_auth_refresh_token_hash" ON "auth_refresh_token" ("token_hash")
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."auth_identifier_type_enum" AS ENUM('EMAIL')
        `);
    await queryRunner.query(`
            CREATE TABLE "auth_identifier" (
                "id" character varying(26) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "version" integer NOT NULL DEFAULT '1',
                "account_id" character varying(26) NOT NULL,
                "type" "public"."auth_identifier_type_enum" NOT NULL,
                "value" character varying(320) NOT NULL,
                "verified_at" TIMESTAMP WITH TIME ZONE,
                "is_primary" boolean NOT NULL DEFAULT true,
                CONSTRAINT "PK_17dc86ed5a7e445e6ca41f50723" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "idx_auth_identifier_account_id" ON "auth_identifier" ("account_id")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "uq_auth_identifier_type_value" ON "auth_identifier" ("type", "value")
        `);
    await queryRunner.query(`
            ALTER TABLE "password_credential"
            ADD CONSTRAINT "FK_1efdc6d44a9277910c368f00dc6" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_session"
            ADD CONSTRAINT "FK_e4c520a0509e1853c3040fe6d33" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_refresh_token"
            ADD CONSTRAINT "FK_c303c8b83f7d838b81297a6586d" FOREIGN KEY ("session_id") REFERENCES "auth_session"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_refresh_token"
            ADD CONSTRAINT "FK_f2d7218411223413a1a1a306519" FOREIGN KEY ("parent_id") REFERENCES "auth_refresh_token"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_identifier"
            ADD CONSTRAINT "FK_eb7da82e10cf2bbf0078aa00e5c" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "auth_identifier" DROP CONSTRAINT "FK_eb7da82e10cf2bbf0078aa00e5c"
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_refresh_token" DROP CONSTRAINT "FK_f2d7218411223413a1a1a306519"
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_refresh_token" DROP CONSTRAINT "FK_c303c8b83f7d838b81297a6586d"
        `);
    await queryRunner.query(`
            ALTER TABLE "auth_session" DROP CONSTRAINT "FK_e4c520a0509e1853c3040fe6d33"
        `);
    await queryRunner.query(`
            ALTER TABLE "password_credential" DROP CONSTRAINT "FK_1efdc6d44a9277910c368f00dc6"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_auth_identifier_type_value"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_auth_identifier_account_id"
        `);
    await queryRunner.query(`
            DROP TABLE "auth_identifier"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."auth_identifier_type_enum"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_auth_refresh_token_hash"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."uq_auth_refresh_token_parent_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_auth_refresh_token_session_id"
        `);
    await queryRunner.query(`
            DROP TABLE "auth_refresh_token"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."idx_auth_session_account_id"
        `);
    await queryRunner.query(`
            DROP TABLE "auth_session"
        `);
    await queryRunner.query(`
            DROP TABLE "password_credential"
        `);
    await queryRunner.query(`
            DROP TABLE "account"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."account_status_enum"
        `);
  }
}
