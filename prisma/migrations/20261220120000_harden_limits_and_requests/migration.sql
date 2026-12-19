-- Expired-window cleanup scans window_at.
CREATE INDEX "rate_limits_window_at_idx" ON "rate_limits"("window_at");

-- status is documented as pending | approved | used; enforce it in the DB.
ALTER TABLE "signup_requests" ADD CONSTRAINT "signup_requests_status_check" CHECK ("status" IN ('pending', 'approved', 'used'));
