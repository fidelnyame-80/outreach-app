-- Add lifecycle timestamps and richer delivery states to the existing emails table.
ALTER TYPE "EmailStatus" ADD VALUE IF NOT EXISTS 'DELIVERED';
ALTER TYPE "EmailStatus" ADD VALUE IF NOT EXISTS 'OPENED';
ALTER TYPE "EmailStatus" ADD VALUE IF NOT EXISTS 'BOUNCED';
ALTER TYPE "EmailStatus" ADD VALUE IF NOT EXISTS 'COMPLAINED';

ALTER TABLE "emails"
  ADD COLUMN IF NOT EXISTS "sent_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "bounced_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "complained_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "clicked_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "delayed_at" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "last_event_type" TEXT,
  ADD COLUMN IF NOT EXISTS "last_event_at" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "email_events" (
  "id" TEXT NOT NULL,
  "provider_event_id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "occurred_at" TIMESTAMP(3) NOT NULL,
  "payload" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "email_id" TEXT NOT NULL,

  CONSTRAINT "email_events_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "email_events_provider_event_id_key"
  ON "email_events"("provider_event_id");
CREATE INDEX IF NOT EXISTS "email_events_email_id_idx"
  ON "email_events"("email_id");

ALTER TABLE "email_events"
  DROP CONSTRAINT IF EXISTS "email_events_email_id_fkey",
  ADD CONSTRAINT "email_events_email_id_fkey"
  FOREIGN KEY ("email_id") REFERENCES "emails"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
