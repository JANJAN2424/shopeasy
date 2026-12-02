import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { db, inTransaction } from "../../../../lib/mysql";
import {
  assertSameOrigin,
  clearShopSessionCookie,
  createShopSession,
  deleteShopSession,
  getShopSession,
  setShopSessionCookie,
} from "../../../../lib/shop-session";

const scrypt = promisify(scryptCallback);

type JsonRecord = Record<string, unknown>;

type UserRow = RowDataPacket & {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: "customer" | "admin";
};

function isJsonRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getString(data: JsonRecord, name: string) {
  return typeof data[name] === "string" ? data[name].trim() : "";
}

function badRequest(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

async function readJson(request: NextRequest) {
  try {
    const data: unknown = await request.json();
    return isJsonRecord(data) ? data : null;
  } catch {
    return null;
  }
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `${salt.toString("hex")}:${derived.toString("hex")}`;
}

async function verifyPassword(password: string, passwordHash: string) {
  const [saltHex, hashHex] = passwordHash.split(":");
  if (!/^[a-f0-9]{32}$/.test(saltHex ?? "") || !/^[a-f0-9]{128}$/.test(hashHex ?? "")) {
    return false;
  }

  const derived = await scrypt(password, Buffer.from(saltHex, "hex"), 64) as Buffer;
  return timingSafeEqual(derived, Buffer.from(hashHex, "hex"));
}

async function register(request: NextRequest, data: JsonRecord) {
  const firstName = getString(data, "first_name");
  const lastName = getString(data, "last_name");
  const email = getString(data, "email").toLowerCase();
  const password = typeof data.password === "string" ? data.password : "";
  const passwordConfirmation = typeof data.password_confirmation === "string" ? data.password_confirmation : "";
  const phone = getString(data, "phone");
  const streetAddress = getString(data, "street_address");
  const addressLine2 = getString(data, "address_line_2");
  const city = getString(data, "city");
  const province = getString(data, "province");
  const postalCode = getString(data, "postal_code");

  if (!firstName || !lastName || !email || !password || !phone || !streetAddress || !city || !province || !postalCode) {
    return badRequest("Fill in all required account and delivery address fields.", 422);
  }
  if (firstName.length > 100 || lastName.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    return badRequest("Enter a valid name and email address.", 422);
  }
  if (password.length < 8 || password.length > 128 || password !== passwordConfirmation) {
    return badRequest(password.length < 8 || password.length > 128
      ? "Password must be between 8 and 128 characters."
      : "Passwords do not match.", 422);
  }
  if ([phone, streetAddress, addressLine2, city, province, postalCode].some((value) => value.length > 255)) {
    return badRequest("One of the delivery address fields is too long.", 422);
  }

  const passwordHash = await hashPassword(password);
  const name = `${firstName} ${lastName}`;
  const { token, userId } = await inTransaction(async (connection) => {
    const [existing] = await connection.execute<Array<RowDataPacket>>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email],
    );
    if (existing.length > 0) {
      throw new RegistrationConflict();
    }

    const [userResult] = await connection.execute<ResultSetHeader>(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash],
    );
    const userId = userResult.insertId;
    await connection.execute(
      `INSERT INTO addresses (user_id, phone, street_address, address_line_2, city, province, postal_code, country)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Philippines')`,
      [userId, phone, streetAddress, addressLine2 || null, city, province, postalCode],
    );
    const token = await createShopSession(connection, userId);
    return { token, userId };
  });

  const response = NextResponse.json({ user: { id: userId, name, email, role: "customer" }, message: "Account created." }, { status: 201 });
  setShopSessionCookie(response, token);
  return response;
}

class RegistrationConflict extends Error {}

async function login(data: JsonRecord) {
  const email = getString(data, "email").toLowerCase();
  const password = typeof data.password === "string" ? data.password : "";
  if (!email || !password) {
    return badRequest("Enter your email address and password.", 422);
  }

  const [users] = await db.execute<UserRow[]>(
    "SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1",
    [email],
  );
  const user = users[0];
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return badRequest("The email address or password is incorrect.", 401);
  }

  const token = await inTransaction((connection) => createShopSession(connection, user.id));
  const response = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    message: "Signed in.",
  });
  setShopSessionCookie(response, token);
  return response;
}

async function createOrder(request: NextRequest, data: JsonRecord) {
  const user = await getShopSession(request);
  if (!user) {
    return badRequest("Sign in before placing an order.", 401);
  }

  const productSlug = getString(data, "product_slug");
  const quantity = data.quantity === undefined ? 1 : Number(data.quantity);
  if (!productSlug || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return badRequest("Choose a valid product and quantity.", 422);
  }

  const order = await inTransaction(async (connection) => {
    const [products] = await connection.execute<Array<RowDataPacket & {
      id: number;
      name: string;
      price: number;
      stock_quantity: number;
    }>>(
      "SELECT id, name, price, stock_quantity FROM products WHERE slug = ? AND is_active = 1 FOR UPDATE",
      [productSlug],
    );
    const product = products[0];
    if (!product) {
      throw new ProductNotFound();
    }
    if (product.stock_quantity < quantity) {
      throw new InventoryUnavailable();
    }

    const [addresses] = await connection.execute<Array<RowDataPacket & {
      phone: string;
      street_address: string;
      address_line_2: string | null;
      city: string;
      province: string;
      postal_code: string;
      country: string;
    }>>(
      "SELECT phone, street_address, address_line_2, city, province, postal_code, country FROM addresses WHERE user_id = ? LIMIT 1",
      [user.id],
    );
    const address = addresses[0];
    if (!address) {
      throw new MissingAddress();
    }

    const [stockUpdate] = await connection.execute<ResultSetHeader>(
      "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?",
      [quantity, product.id, quantity],
    );
    if (stockUpdate.affectedRows !== 1) {
      throw new InventoryUnavailable();
    }

    const total = product.price * quantity;
    const orderNumber = `SE-${randomBytes(5).toString("hex").toUpperCase()}`;
    const [orderResult] = await connection.execute<ResultSetHeader>(
      `INSERT INTO orders
       (order_number, user_id, status, inventory_reserved, total_amount, delivery_name, delivery_phone, street_address, address_line_2, city, province, postal_code, country)
       VALUES (?, ?, 'pending', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        user.id,
        total,
        user.name,
        address.phone,
        address.street_address,
        address.address_line_2,
        address.city,
        address.province,
        address.postal_code,
        address.country,
      ],
    );
    await connection.execute(
      "INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price) VALUES (?, ?, ?, ?, ?)",
      [orderResult.insertId, product.id, product.name, quantity, product.price],
    );

    return { order_number: orderNumber, status: "pending", total_amount: total };
  });

  return NextResponse.json({ order, message: "Order placed." }, { status: 201 });
}

class ProductNotFound extends Error {}
class MissingAddress extends Error {}
class InventoryUnavailable extends Error {}

export async function GET(request: NextRequest, context: RouteContext<"/api/shop/[action]">) {
  const { action } = await context.params;
  if (action !== "me") {
    return badRequest("Not found.", 404);
  }

  try {
    const user = await getShopSession(request);
    if (!user) {
      return badRequest("Not signed in.", 401);
    }

    const [[addresses], [orders]] = await Promise.all([
      db.execute<Array<RowDataPacket & {
        phone: string;
        street_address: string;
        address_line_2: string | null;
        city: string;
        province: string;
        postal_code: string;
        country: string;
      }>>(
        `SELECT phone, street_address, address_line_2, city, province, postal_code, country
         FROM addresses WHERE user_id = ? LIMIT 1`,
        [user.id],
      ),
      db.execute<Array<RowDataPacket & {
        id: string;
        product: string;
        created_at: string;
        total_amount: number;
        status: string;
      }>>(
        `SELECT
           orders.order_number AS id,
           COALESCE((
             SELECT GROUP_CONCAT(order_items.product_name ORDER BY order_items.id SEPARATOR ', ')
             FROM order_items
             WHERE order_items.order_id = orders.id
           ), '') AS product,
           DATE_FORMAT(orders.created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at,
           orders.total_amount,
           orders.status
         FROM orders
         WHERE orders.user_id = ?
         ORDER BY orders.created_at DESC
         LIMIT 20`,
        [user.id],
      ),
    ]);

    return NextResponse.json({
      user: {
        ...user,
        address: addresses[0] ?? null,
        orders,
      },
    });
  } catch (error) {
    console.error("Could not read the ShopEasy session:", error);
    return badRequest("Could not verify the session. Check the MySQL connection.", 503);
  }
}

export async function POST(request: NextRequest, context: RouteContext<"/api/shop/[action]">) {
  if (!assertSameOrigin(request)) {
    return badRequest("Request origin could not be verified.", 403);
  }

  const { action } = await context.params;
  const data = action === "logout" ? {} : await readJson(request);
  if (!data) {
    return badRequest("Request body must be valid JSON.");
  }

  try {
    if (action === "register") {
      return await register(request, data);
    }
    if (action === "login") {
      return await login(data);
    }
    if (action === "orders") {
      return await createOrder(request, data);
    }
    if (action === "logout") {
      await deleteShopSession(request);
      const response = NextResponse.json({ message: "Signed out." });
      clearShopSessionCookie(response);
      return response;
    }

    return badRequest("Not found.", 404);
  } catch (error) {
    if (error instanceof RegistrationConflict) {
      return badRequest("An account with this email address already exists.", 409);
    }
    if (error instanceof ProductNotFound) {
      return badRequest("That product is no longer available.", 404);
    }
    if (error instanceof MissingAddress) {
      return badRequest("Add a delivery address before placing an order.", 422);
    }
    if (error instanceof InventoryUnavailable) {
      return badRequest("This product does not have enough stock for your order.", 409);
    }

    console.error(`Shop API ${action} request failed:`, error);
    return badRequest("The shop could not complete this request. Check the MySQL setup and try again.", 503);
  }
}
