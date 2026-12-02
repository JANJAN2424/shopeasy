USE shopeasy;

ALTER TABLE users
  ADD COLUMN role ENUM('customer', 'admin') NOT NULL DEFAULT 'customer'
  AFTER password_hash;
