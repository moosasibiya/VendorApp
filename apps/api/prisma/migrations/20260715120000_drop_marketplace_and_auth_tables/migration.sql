-- ============================================================================
-- HUMAN MUST REVIEW BEFORE MERGE — THIS MIGRATION AUTO-APPLIES ON DEPLOYMENT
-- (`prisma migrate deploy` runs unattended in the deploy pipeline).
--
-- This migration drops every marketplace/auth table and enum from the
-- pre-cleanup schema (users, artists, bookings, reviews, messages,
-- conversations, notifications, agencies, categories, media uploads, auth
-- audit events, sequence counters, system settings, artist tier
-- definitions/snapshots, booking/status/audit history — and the enums that
-- backed them).
--
-- `prelaunch_leads` (the insider-signup table) and its enums are NOT touched.
-- That table holds live production signups and must survive untouched.
--
-- Generated against a disposable scratch database
-- (`vendorapp_scratch_migration`, not the shared local dev DB and definitely
-- not production) via:
--   prisma migrate diff --from-url <scratch-db> --to-schema-datamodel schema.prisma --script
-- It has not been run against any shared or production database.
-- ============================================================================

-- DropForeignKey
ALTER TABLE "agencies" DROP CONSTRAINT "agencies_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "artist_tier_snapshots" DROP CONSTRAINT "artist_tier_snapshots_artistId_fkey";

-- DropForeignKey
ALTER TABLE "artist_tier_snapshots" DROP CONSTRAINT "artist_tier_snapshots_currentTierId_fkey";

-- DropForeignKey
ALTER TABLE "artist_tier_snapshots" DROP CONSTRAINT "artist_tier_snapshots_evaluatedTierId_fkey";

-- DropForeignKey
ALTER TABLE "artist_tier_snapshots" DROP CONSTRAINT "artist_tier_snapshots_manualTierId_fkey";

-- DropForeignKey
ALTER TABLE "artists" DROP CONSTRAINT "artists_applicationReviewedByUserId_fkey";

-- DropForeignKey
ALTER TABLE "artists" DROP CONSTRAINT "artists_approvedByUserId_fkey";

-- DropForeignKey
ALTER TABLE "artists" DROP CONSTRAINT "artists_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "artists" DROP CONSTRAINT "artists_liveEnabledByUserId_fkey";

-- DropForeignKey
ALTER TABLE "artists" DROP CONSTRAINT "artists_userId_fkey";

-- DropForeignKey
ALTER TABLE "auth_audit_events" DROP CONSTRAINT "auth_audit_events_userId_fkey";

-- DropForeignKey
ALTER TABLE "booking_audit_events" DROP CONSTRAINT "booking_audit_events_actorUserId_fkey";

-- DropForeignKey
ALTER TABLE "booking_audit_events" DROP CONSTRAINT "booking_audit_events_bookingId_fkey";

-- DropForeignKey
ALTER TABLE "booking_status_history" DROP CONSTRAINT "booking_status_history_actorUserId_fkey";

-- DropForeignKey
ALTER TABLE "booking_status_history" DROP CONSTRAINT "booking_status_history_bookingId_fkey";

-- DropForeignKey
ALTER TABLE "bookings" DROP CONSTRAINT "bookings_agencyId_fkey";

-- DropForeignKey
ALTER TABLE "bookings" DROP CONSTRAINT "bookings_artistId_fkey";

-- DropForeignKey
ALTER TABLE "bookings" DROP CONSTRAINT "bookings_clientId_fkey";

-- DropForeignKey
ALTER TABLE "conversations" DROP CONSTRAINT "conversations_assignedAdminUserId_fkey";

-- DropForeignKey
ALTER TABLE "conversations" DROP CONSTRAINT "conversations_bookingId_fkey";

-- DropForeignKey
ALTER TABLE "media_uploads" DROP CONSTRAINT "media_uploads_uploaderId_fkey";

-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_conversationId_fkey";

-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_senderId_fkey";

-- DropForeignKey
ALTER TABLE "notifications" DROP CONSTRAINT "notifications_userId_fkey";

-- DropForeignKey
ALTER TABLE "password_reset_tokens" DROP CONSTRAINT "password_reset_tokens_userId_fkey";

-- DropForeignKey
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_artistId_fkey";

-- DropForeignKey
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_bookingId_fkey";

-- DropForeignKey
ALTER TABLE "reviews" DROP CONSTRAINT "reviews_reviewerId_fkey";

-- DropForeignKey
ALTER TABLE "system_settings" DROP CONSTRAINT "system_settings_updatedByUserId_fkey";

-- DropTable
DROP TABLE "agencies";

-- DropTable
DROP TABLE "artist_tier_definitions";

-- DropTable
DROP TABLE "artist_tier_snapshots";

-- DropTable
DROP TABLE "artists";

-- DropTable
DROP TABLE "auth_audit_events";

-- DropTable
DROP TABLE "booking_audit_events";

-- DropTable
DROP TABLE "booking_status_history";

-- DropTable
DROP TABLE "bookings";

-- DropTable
DROP TABLE "categories";

-- DropTable
DROP TABLE "conversations";

-- DropTable
DROP TABLE "media_uploads";

-- DropTable
DROP TABLE "messages";

-- DropTable
DROP TABLE "notifications";

-- DropTable
DROP TABLE "password_reset_tokens";

-- DropTable
DROP TABLE "reviews";

-- DropTable
DROP TABLE "sequence_counters";

-- DropTable
DROP TABLE "system_settings";

-- DropTable
DROP TABLE "users";

-- DropEnum
DROP TYPE "AccountType";

-- DropEnum
DROP TYPE "ArtistApplicationStatus";

-- DropEnum
DROP TYPE "BookingStatus";

-- DropEnum
DROP TYPE "BookingVerificationStatus";

-- DropEnum
DROP TYPE "ConversationKind";

-- DropEnum
DROP TYPE "MessageType";

-- DropEnum
DROP TYPE "NotificationType";

-- DropEnum
DROP TYPE "OnboardingFeeModel";

-- DropEnum
DROP TYPE "PaymentStatus";

-- DropEnum
DROP TYPE "PayoutStatus";

-- DropEnum
DROP TYPE "SupportCategory";

-- DropEnum
DROP TYPE "SupportThreadStatus";

-- DropEnum
DROP TYPE "UserRole";
