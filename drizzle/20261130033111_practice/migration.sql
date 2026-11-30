CREATE TYPE "review_result" AS ENUM('got_it', 'review', 'skip');--> statement-breakpoint
CREATE TABLE "practice_preset" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"mix" boolean DEFAULT true NOT NULL,
	"favour_weak" boolean DEFAULT true NOT NULL,
	"position" text collate "C" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practice_preset_id_user_id_unique" UNIQUE("id","user_id"),
	CONSTRAINT "practice_preset_name_length" CHECK (char_length("name") between 1 and 60)
);
--> statement-breakpoint
CREATE TABLE "practice_preset_source" (
	"preset_id" uuid,
	"position" smallint,
	"user_id" uuid NOT NULL,
	"item_id" uuid,
	"shelf_id" uuid,
	"count" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practice_preset_source_pkey" PRIMARY KEY("preset_id","position"),
	CONSTRAINT "practice_preset_source_one_target" CHECK (num_nonnulls("item_id", "shelf_id") = 1),
	CONSTRAINT "practice_preset_source_count_range" CHECK ("count" between 1 and 200)
);
--> statement-breakpoint
CREATE TABLE "practice_session" (
	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
	"user_id" uuid NOT NULL,
	"preset_id" uuid,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practice_session_id_user_id_unique" UNIQUE("id","user_id")
);
--> statement-breakpoint
CREATE TABLE "practice_session_card" (
	"session_id" uuid,
	"position" smallint,
	"user_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"result" "review_result",
	"answered_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "practice_session_card_pkey" PRIMARY KEY("session_id","position"),
	CONSTRAINT "practice_session_card_session_id_card_id_unique" UNIQUE("session_id","card_id"),
	CONSTRAINT "practice_session_card_answered_together" CHECK (("result" is null) = ("answered_at" is null))
);
--> statement-breakpoint
CREATE INDEX "practice_preset_user_id_position_idx" ON "practice_preset" ("user_id","position");--> statement-breakpoint
CREATE INDEX "practice_preset_source_item_id_idx" ON "practice_preset_source" ("item_id");--> statement-breakpoint
CREATE INDEX "practice_preset_source_shelf_id_idx" ON "practice_preset_source" ("shelf_id");--> statement-breakpoint
CREATE INDEX "practice_session_user_id_created_at_idx" ON "practice_session" ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "practice_session_card_card_id_idx" ON "practice_session_card" ("card_id");--> statement-breakpoint
ALTER TABLE "practice_preset" ADD CONSTRAINT "practice_preset_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_preset_source" ADD CONSTRAINT "practice_preset_source_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_preset_source" ADD CONSTRAINT "practice_preset_source_preset_id_user_id_fkey" FOREIGN KEY ("preset_id","user_id") REFERENCES "practice_preset"("id","user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_preset_source" ADD CONSTRAINT "practice_preset_source_item_id_user_id_fkey" FOREIGN KEY ("item_id","user_id") REFERENCES "item"("id","user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_preset_source" ADD CONSTRAINT "practice_preset_source_shelf_id_user_id_fkey" FOREIGN KEY ("shelf_id","user_id") REFERENCES "shelf"("id","user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_session" ADD CONSTRAINT "practice_session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_session" ADD CONSTRAINT "practice_session_preset_id_user_id_fkey" FOREIGN KEY ("preset_id","user_id") REFERENCES "practice_preset"("id","user_id");--> statement-breakpoint
ALTER TABLE "practice_session_card" ADD CONSTRAINT "practice_session_card_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_session_card" ADD CONSTRAINT "practice_session_card_session_id_user_id_fkey" FOREIGN KEY ("session_id","user_id") REFERENCES "practice_session"("id","user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "practice_session_card" ADD CONSTRAINT "practice_session_card_card_id_user_id_fkey" FOREIGN KEY ("card_id","user_id") REFERENCES "card"("id","user_id") ON DELETE CASCADE;