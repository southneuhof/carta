CREATE TABLE "stored_files" (
	"key" text PRIMARY KEY,
	"uploaded_by_user_id" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"owner_type" text,
	"owner_id" text,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "stored_files_status_check" CHECK ("status" in ('pending', 'attached'))
);
--> statement-breakpoint
CREATE INDEX "stored_files_owner_idx" ON "stored_files" ("owner_type","owner_id");--> statement-breakpoint
CREATE INDEX "stored_files_uploader_idx" ON "stored_files" ("uploaded_by_user_id");--> statement-breakpoint
ALTER TABLE "stored_files" ADD CONSTRAINT "stored_files_uploaded_by_user_id_users_id_fkey" FOREIGN KEY ("uploaded_by_user_id") REFERENCES "users"("id") ON DELETE CASCADE;