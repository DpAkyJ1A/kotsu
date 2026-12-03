CREATE TYPE "token_scope" AS ENUM('read', 'read_write');--> statement-breakpoint
CREATE TABLE "api_token" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"token_hash" bytea NOT NULL UNIQUE,
	"prefix" text NOT NULL,
	"scope" "token_scope" NOT NULL,
	"last_used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "api_token_name_length" CHECK (char_length("name") between 1 and 60),
	CONSTRAINT "api_token_prefix_length" CHECK (char_length("prefix") = 12),
	CONSTRAINT "api_token_token_hash_length" CHECK (octet_length("token_hash") = 32)
);
--> statement-breakpoint
CREATE INDEX "api_token_user_id_idx" ON "api_token" ("user_id");--> statement-breakpoint
ALTER TABLE "api_token" ADD CONSTRAINT "api_token_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;