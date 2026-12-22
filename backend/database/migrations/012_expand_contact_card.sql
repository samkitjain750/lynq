ALTER TABLE users
ADD COLUMN contact_work_phone VARCHAR(30) NULL AFTER contact_phone,
ADD COLUMN contact_work_email VARCHAR(255) NULL AFTER contact_work_phone,
ADD COLUMN contact_website VARCHAR(500) NULL AFTER contact_company,
ADD COLUMN contact_tagline VARCHAR(160) NULL AFTER contact_website,
ADD COLUMN contact_department VARCHAR(80) NULL AFTER contact_tagline,
ADD COLUMN contact_address_line1 VARCHAR(120) NULL AFTER contact_department,
ADD COLUMN contact_address_line2 VARCHAR(120) NULL AFTER contact_address_line1,
ADD COLUMN contact_city VARCHAR(80) NULL AFTER contact_address_line2,
ADD COLUMN contact_state VARCHAR(80) NULL AFTER contact_city,
ADD COLUMN contact_postal_code VARCHAR(20) NULL AFTER contact_state,
ADD COLUMN contact_country VARCHAR(80) NULL AFTER contact_postal_code;
