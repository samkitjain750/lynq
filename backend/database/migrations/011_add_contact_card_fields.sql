ALTER TABLE users
ADD COLUMN contact_phone VARCHAR(30) NULL AFTER contact_email,
ADD COLUMN contact_company VARCHAR(120) NULL AFTER contact_phone;
