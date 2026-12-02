import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

async function loadLocalEnvironment() {
  try {
    const contents = await readFile(".env.local", "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*(MYSQL_[A-Z_]+)\s*=\s*(.*)\s*$/);
      if (!match || process.env[match[1]]) continue;

      const value = match[2].replace(/^(['"])(.*)\1$/, "$2");
      process.env[match[1]] = value;
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

await loadLocalEnvironment();

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin:promote -- existing-account@example.com");
  process.exitCode = 1;
} else {
  const connection = await mysql.createConnection({
    host: process.env.MYSQL_HOST ?? "127.0.0.1",
    port: Number(process.env.MYSQL_PORT ?? 3306),
    user: process.env.MYSQL_USER ?? "root",
    password: process.env.MYSQL_PASSWORD ?? "",
    database: process.env.MYSQL_DATABASE ?? "shopeasy",
  });

  try {
    const [rows] = await connection.execute(
      "SELECT id, role FROM users WHERE email = ? LIMIT 1",
      [email],
    );
    if (rows.length === 0) {
      console.error(`No ShopEasy account found for ${email}. Register that account first.`);
      process.exitCode = 1;
    } else if (rows[0].role === "admin") {
      console.log(`${email} already has admin access.`);
    } else {
      await connection.execute("UPDATE users SET role = 'admin' WHERE id = ?", [rows[0].id]);
      console.log(`Admin access granted to ${email}. Sign out and sign back in to open /admin.`);
    }
  } finally {
    await connection.end();
  }
}
