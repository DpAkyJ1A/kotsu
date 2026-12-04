CREATE TABLE "mcp_rate_limit" (
	"user_id" uuid PRIMARY KEY,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer NOT NULL,
	CONSTRAINT "mcp_rate_limit_count_positive" CHECK ("count" > 0)
);
--> statement-breakpoint
ALTER TABLE "mcp_rate_limit" ADD CONSTRAINT "mcp_rate_limit_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;