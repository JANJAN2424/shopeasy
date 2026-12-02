USE shopeasy;

ALTER TABLE products
  ADD COLUMN stock_quantity INT UNSIGNED NOT NULL DEFAULT 0
  AFTER image_url;

ALTER TABLE orders
  ADD COLUMN inventory_reserved TINYINT(1) NOT NULL DEFAULT 0
  AFTER status;
