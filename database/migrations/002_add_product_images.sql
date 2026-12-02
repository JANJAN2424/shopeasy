USE shopeasy;

ALTER TABLE products
  ADD COLUMN image_url VARCHAR(255) NULL
  AFTER price;
