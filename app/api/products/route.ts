import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";
import { db } from "../../../lib/mysql";

export async function GET() {
  try {
    const [products] = await db.execute<Array<RowDataPacket & {
      slug: string;
      name: string;
      category: string;
      description: string;
      price: number;
      stock_quantity: number;
      image_url: string | null;
    }>>(
      "SELECT slug, name, category, description, price, stock_quantity, image_url FROM products WHERE is_active = 1 ORDER BY sort_order, id",
    );
    return NextResponse.json({ products });
  } catch (error) {
    console.error("Could not load products from MySQL:", error);
    return NextResponse.json(
      { message: "Could not load the product catalog. Check the MySQL setup and try again." },
      { status: 503 },
    );
  }
}
