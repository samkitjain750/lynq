ALTER TABLE themes
ADD COLUMN show_contact_card TINYINT(1) NOT NULL DEFAULT 1 AFTER show_forms;
