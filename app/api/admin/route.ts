import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest, NextResponse } from "next/server";
import { db, inTransaction } from "../../../lib/mysql";
import { assertSameOrigin, getShopSession } from "../../../lib/shop-session";

type AdminSession = NonNullable<Awaited<ReturnType<typeof getShopSession>>>;

type ProductInput = {
  id?: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  price: number;
  stock_quantity: number;
  image_url: string | null;
};

const productImageDirectory = path.join(process.cwd(), "public", "product-images");
const maxProductImageBytes = 5 * 1024 * 1024;
const productImageTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
  ["image/webp", { extension: "webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }],
]);

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ message }, { status });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function requireAdmin(request: NextRequest): Promise<AdminSession | NextResponse> {
  const user = await getShopSession(request);
  if (!user) return errorResponse("Sign in to continue.", 401);
  if (user.role !== "admin") return errorResponse("Admin access is required.", 403);
  return user;
}

function isResponse(value: AdminSession | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireAdmin(request);
    if (isResponse(user)) return user;

    const [[products], [orders]] = await Promise.all([
      db.execute<Array<RowDataPacket & {
        id: number;
        slug: string;
        name: string;
        category: string;
        description: string;
        price: number;
        stock_quantity: number;
        image_url: string | null;
        is_active: number;
      }>>(
        "SELECT id, slug, name, category, description, CAST(price AS DOUBLE) AS price, stock_quantity, image_url, is_active FROM products ORDER BY sort_order, id",
      ),
      db.execute<Array<RowDataPacket & {
        id: number;
        order_number: string;
        customer_name: string;
        customer_email: string;
        product_names: string;
        status: string;
        total_amount: number;
        created_at: string;
        delivery_address: string;
      }>>(
        `SELECT
           orders.id,
           orders.order_number,
           orders.delivery_name AS customer_name,
           users.email AS customer_email,
           GROUP_CONCAT(order_items.product_name ORDER BY order_items.id SEPARATOR ', ') AS product_names,
           orders.status,
           CAST(orders.total_amount AS DOUBLE) AS total_amount,
           DATE_FORMAT(orders.created_at, '%Y-%m-%dT%H:%i:%sZ') AS created_at,
           CONCAT_WS(', ', orders.street_address, orders.address_line_2, orders.city, orders.province, orders.postal_code) AS delivery_address
         FROM orders
         INNER JOIN users ON users.id = orders.user_id
         LEFT JOIN order_items ON order_items.order_id = orders.id
         GROUP BY
           orders.id,
           orders.order_number,
           orders.delivery_name,
           users.email,
           orders.status,
           orders.total_amount,
           orders.created_at,
           orders.street_address,
           orders.address_line_2,
           orders.city,
           orders.province,
           orders.postal_code
         ORDER BY orders.created_at DESC
         LIMIT 200`,
      ),
    ]);

    return NextResponse.json({ products, orders });
  } catch (error) {
    console.error("Could not load admin dashboard:", error);
    return errorResponse("Could not load admin data. Check the MySQL connection.", 503);
  }
}

async function readJson(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    return isRecord(body) ? body : null;
  } catch {
    return null;
  }
}

function parseProduct(value: unknown): ProductInput | null {
  if (!isRecord(value)) return null;
  const { id, slug, name, category, description, price, stock_quantity, image_url } = value;
  if (id !== undefined && (!Number.isInteger(id) || Number(id) <= 0)) return null;
  if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > 120) return null;
  if (typeof name !== "string" || !name.trim() || name.trim().length > 255) return null;
  if (typeof category !== "string" || !category.trim() || category.trim().length > 100) return null;
  if (typeof description !== "string" || !description.trim() || description.trim().length > 5000) return null;
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0 || price > 99999999.99) return null;
  if (!Number.isInteger(stock_quantity) || Number(stock_quantity) < 0 || Number(stock_quantity) > 4294967295) return null;
  if (image_url !== null && image_url !== undefined && (
    typeof image_url !== "string"
    || !/^\/product-images\/[a-f0-9-]{36}\.(?:jpg|png|webp)$/.test(image_url)
  )) return null;

  return {
    ...(id === undefined ? {} : { id: Number(id) }),
    slug,
    name: name.trim(),
    category: category.trim(),
    description: description.trim(),
    price: Math.round(price * 100) / 100,
    stock_quantity: Number(stock_quantity),
    image_url: typeof image_url === "string" ? image_url : null,
  };
}

async function saveProductImage(file: File): Promise<
  { ok: false; error: string; status: 422 } | { ok: true; imageUrl: string; filename: string }
> {
  const type = productImageTypes.get(file.type);
  if (!type) return { ok: false, error: "Choose a JPG, PNG, or WebP image.", status: 422 };
  if (file.size === 0 || file.size > maxProductImageBytes) {
    return { ok: false, error: "Product images must be smaller than 5 MB.", status: 422 };
  }

  const contents = Buffer.from(await file.arrayBuffer());
  if (!type.signature(contents)) {
    return { ok: false, error: "The selected file is not a valid image of that type.", status: 422 };
  }

  const filename = `${randomUUID()}.${type.extension}`;
  await mkdir(productImageDirectory, { recursive: true });
  await writeFile(path.join(productImageDirectory, filename), contents, { flag: "wx" });
  return { ok: true, imageUrl: `/product-images/${filename}`, filename };
}

export async function POST(request: NextRequest) {
  if (!assertSameOrigin(request)) return errorResponse("Request origin could not be verified.", 403);

  let uploadedImage: { imageUrl: string; filename: string } | null = null;
  try {
    const user = await requireAdmin(request);
    if (isResponse(user)) return user;

    let body: Record<string, unknown> | null;
    let imageFile: File | null = null;
    if (request.headers.get("content-type")?.includes("multipart/form-data")) {
      const formData = await request.formData();
      const rawProduct = formData.get("product");
      if (typeof rawProduct !== "string") return errorResponse("Invalid product form data.");
      let productValue: unknown;
      try {
        productValue = JSON.parse(rawProduct);
      } catch {
        return errorResponse("Invalid product form data.");
      }
      const image = formData.get("image");
      imageFile = image instanceof File && image.size > 0 ? image : null;
      body = { action: formData.get("action"), product: productValue };
    } else {
      body = await readJson(request);
    }
    if (!body || typeof body.action !== "string") return errorResponse("Invalid request body.");

    if (body.action === "save-product") {
      const product = parseProduct(body.product);
      if (!product) return errorResponse("Enter a valid product name, slug, category, description, price, and stock quantity.", 422);
      const isEditing = Boolean(product.id);

      if (imageFile) {
        const savedImage = await saveProductImage(imageFile);
        if (!savedImage.ok) return errorResponse(savedImage.error, savedImage.status);
        uploadedImage = savedImage;
        product.image_url = savedImage.imageUrl;
      }

      if (product.id) {
        const [result] = await db.execute<ResultSetHeader>(
          `UPDATE products
           SET slug = ?, name = ?, category = ?, description = ?, price = ?, image_url = ?, stock_quantity = ?
           WHERE id = ?`,
          [product.slug, product.name, product.category, product.description, product.price, product.image_url, product.stock_quantity, product.id],
        );
        if (result.affectedRows === 0) {
          if (uploadedImage) await unlink(path.join(productImageDirectory, uploadedImage.filename));
          uploadedImage = null;
          return errorResponse("Product not found.", 404);
        }
      } else {
        const [[sortOrder]] = await db.execute<Array<RowDataPacket & { next_order: number }>>(
          "SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM products",
        );
        await db.execute(
          `INSERT INTO products (slug, name, category, description, price, image_url, stock_quantity, sort_order, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [product.slug, product.name, product.category, product.description, product.price, product.image_url, product.stock_quantity, sortOrder.next_order],
        );
      }

      uploadedImage = null;
      return NextResponse.json({ message: isEditing ? "Product updated." : "Product added." });
    }

    if (body.action === "set-product-active") {
      const id = Number(body.id);
      if (!Number.isInteger(id) || id <= 0 || typeof body.is_active !== "boolean") {
        return errorResponse("Choose a valid product.", 422);
      }
      const [result] = await db.execute<ResultSetHeader>(
        "UPDATE products SET is_active = ? WHERE id = ?",
        [body.is_active ? 1 : 0, id],
      );
      if (result.affectedRows === 0) return errorResponse("Product not found.", 404);
      return NextResponse.json({ message: body.is_active ? "Product published." : "Product hidden from the shop." });
    }

    return errorResponse("Unknown admin action.", 404);
  } catch (error) {
    if (uploadedImage) {
      try {
        await unlink(path.join(productImageDirectory, uploadedImage.filename));
      } catch (cleanupError) {
        console.error("Could not remove an unused product image:", cleanupError);
      }
    }
    if (isRecord(error) && error.code === "ER_DUP_ENTRY") {
      return errorResponse("A product with that slug already exists.", 409);
    }
    console.error("Admin product update failed:", error);
    return errorResponse("Could not save this change. Check the MySQL connection and try again.", 503);
  }
}

class InventoryUnavailable extends Error {}

export async function PATCH(request: NextRequest) {
  if (!assertSameOrigin(request)) return errorResponse("Request origin could not be verified.", 403);

  try {
    const user = await requireAdmin(request);
    if (isResponse(user)) return user;

    const body = await readJson(request);
    const orderNumber = typeof body?.order_number === "string" ? body.order_number.trim() : "";
    const status = typeof body?.status === "string" ? body.status : "";
    const allowedStatuses = ["pending", "processing", "shipped", "delivered", "cancelled"];

    if (!/^SE-[A-F0-9]{10}$/.test(orderNumber) || !allowedStatuses.includes(status)) {
      return errorResponse("Choose a valid order and status.", 422);
    }

    const orderFound = await inTransaction(async (connection) => {
      const [orders] = await connection.execute<Array<RowDataPacket & {
        id: number;
        status: string;
        inventory_reserved: number;
      }>>(
        "SELECT id, status, inventory_reserved FROM orders WHERE order_number = ? FOR UPDATE",
        [orderNumber],
      );
      const order = orders[0];
      if (!order) return false;
      if (order.status === status) return true;

      if (order.status === "cancelled" || (status === "cancelled" && order.inventory_reserved === 1)) {
        const [items] = await connection.execute<Array<RowDataPacket & { product_id: number | null; quantity: number }>>(
          "SELECT product_id, quantity FROM order_items WHERE order_id = ? ORDER BY product_id",
          [order.id],
        );
        for (const item of items) {
          if (item.product_id === null) continue;

          if (order.status === "cancelled") {
            const [products] = await connection.execute<Array<RowDataPacket & { stock_quantity: number }>>(
              "SELECT stock_quantity FROM products WHERE id = ? FOR UPDATE",
              [item.product_id],
            );
            const product = products[0];
            if (!product || product.stock_quantity < item.quantity) throw new InventoryUnavailable();
            await connection.execute(
              "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?",
              [item.quantity, item.product_id],
            );
          } else {
            await connection.execute(
              "UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?",
              [item.quantity, item.product_id],
            );
          }
        }
      }

      await connection.execute(
        "UPDATE orders SET status = ?, inventory_reserved = ? WHERE id = ?",
        [
          status,
          order.status === "cancelled" ? 1 : status === "cancelled" ? 0 : order.inventory_reserved,
          order.id,
        ],
      );
      return true;
    });

    if (!orderFound) return errorResponse("Order not found.", 404);

    return NextResponse.json({ message: "Order status updated." });
  } catch (error) {
    if (error instanceof InventoryUnavailable) {
      return errorResponse("There is not enough stock to reopen this cancelled order.", 409);
    }
    console.error("Admin order update failed:", error);
    return errorResponse("Could not update the order. Check the MySQL connection and try again.", 503);
  }
}
