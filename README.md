# ShopEasy

ShopEasy is a Next.js storefront connected to MySQL. Visitors can browse products without an account. Choosing **Create account & order** requires account registration or sign-in, and registration saves a required delivery address before creating the order.

The Next.js server connects to MySQL. Database credentials are kept in `.env.local` and are never sent to the browser. Do not connect browser code directly to MySQL.

Orders are stored with `pending` status. This starter does not include payment processing or shipping fulfillment.

## Run with Laragon

1. Start **MySQL** in Laragon.
2. Open **HeidiSQL** from Laragon and run [`database/shopeasy.sql`](./database/shopeasy.sql). The script creates the `shopeasy` database, tables, and starter products.
3. From the repository root, copy the environment template:

   ```powershell
   Copy-Item .env.local.example .env.local
   ```

4. Open `.env.local` and enter the MySQL username/password configured in Laragon. The defaults are for a local Laragon setup; your MySQL password may differ.
5. In a terminal at the repository root, run:

   ```powershell
   npm install
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000).

Keep the MySQL service and Next.js terminal running while you use the storefront. If you change the MySQL settings in `.env.local`, restart `npm run dev`.

## What is saved

- **Products:** loaded from the MySQL `products` table. Admin-uploaded product images are saved in `public/product-images` and their paths are stored in MySQL. Uploads accept JPG, PNG, and WebP files up to 5 MB.
- **Accounts:** names, unique email addresses, and scrypt-hashed passwords are saved in `users`.
- **Delivery addresses:** saved in `addresses` and required at signup.
- **Sign-in sessions:** random session IDs are stored as SHA-256 hashes in `shop_sessions`; the browser only receives an HTTP-only cookie.
- **Orders:** authenticated users can order a product using their saved address. The server checks and decrements stock in the same transaction that saves the order. Products with insufficient stock cannot be ordered. Cancelling an order restores its stock; reopening a cancelled order checks and reserves stock again.

Admins can manage products and stock quantities in `/admin`. Product slugs are used by the order flow and must be unique. Products with zero stock remain visible in the shop but cannot be ordered. Orders placed after inventory tracking is enabled reserve stock; cancelling one restores it, while reopening a cancelled order reserves it again.

## Separate admin dashboard

The customer dashboard is at `/dashboard`; the separate shop-management dashboard is at `/admin`. Admins can add/edit products, publish or hide products, view customer orders and delivery details, and update order statuses.

To grant admin access:

1. Register a normal ShopEasy account through the storefront.
2. Make sure `.env.local` has the MySQL connection settings.
3. From the project root, run this with the email used to register:

   ```powershell
   npm run admin:promote -- admin@example.com
   ```

4. Sign in with that account. Admin accounts open `/admin`; customer accounts open `/dashboard`.

The promotion command only changes the selected existing account’s role. It does not create a default admin or change the account password. Admin API routes also check the account role on the server.

If you already created the `shopeasy` database, run each migration you have not applied yet in HeidiSQL, in order:

1. `database/migrations/001_add_admin_role.sql` adds account roles.
2. `database/migrations/002_add_product_images.sql` adds product image paths.
3. `database/migrations/003_add_product_stock.sql` adds stock quantities and reservation tracking. Existing products start at zero stock for safety; edit each product in `/admin` to enter the actual quantity before accepting orders. Existing orders are marked as not having reserved stock, so cancelling a pre-migration order will not incorrectly increase inventory.

Existing accounts remain customer accounts until promoted. A new database created with `database/shopeasy.sql` includes all of these columns and starter products with 20 units each.

## Checks

```powershell
npm run lint
npm run build
```
