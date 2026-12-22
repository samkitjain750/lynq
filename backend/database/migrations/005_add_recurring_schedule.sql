ALTER TABLE links ADD COLUMN schedule_weekdays JSON NULL AFTER scheduled_end_at;
ALTER TABLE links ADD COLUMN schedule_daily_start TIME NULL AFTER schedule_weekdays;
ALTER TABLE links ADD COLUMN schedule_daily_end TIME NULL AFTER schedule_daily_start;
