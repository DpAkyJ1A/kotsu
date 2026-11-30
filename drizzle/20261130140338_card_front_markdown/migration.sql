ALTER TABLE "card" ADD COLUMN "front_markdown" text;--> statement-breakpoint
UPDATE "card" SET "front_markdown" = "front";--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '([\\*_`~[])', '\\\1', 'g');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '&(?=#?\w+;)', '\\&', 'g');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '<(?=[A-Za-z/!?])', '&lt;', 'g');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = replace("front_markdown", E'\n', '<br>');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '^ ', '&#32;');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", E'^\t', '&#9;');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", ' $', '&#32;');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", E'\t$', '&#9;');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '^([#>+-])', '\\\1');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '^(\d+)([.)])', '\1\\\2');--> statement-breakpoint
UPDATE "card" SET "front_markdown" = regexp_replace("front_markdown", '(?<!\\)#$', '\\#');--> statement-breakpoint
ALTER TABLE "card" ALTER COLUMN "front_markdown" SET NOT NULL;
