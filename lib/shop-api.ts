"use client";

type ApiObject = Record<string, unknown>;

export class ShopApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ShopApiError";
  }
}

function isApiObject(value: unknown): value is ApiObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function parseResponse(response: Response) {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new Error("The shop API returned an unreadable response.");
  }

  if (!isApiObject(body)) {
    throw new Error("The shop API returned an invalid response.");
  }

  if (!response.ok) {
    const message = typeof body.message === "string"
      ? body.message
      : "The request could not be completed.";
    throw new ShopApiError(message, response.status);
  }

  return body;
}

export async function getShopApi(path: "me") {
  try {
    const response = await fetch(`/api/shop/${path}`, {
      credentials: "same-origin",
      cache: "no-store",
    });
    return await parseResponse(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Could not reach ShopEasy. Check that the Next.js server is running and try again.");
    }
    throw error;
  }
}

export async function postShopApi(path: "register" | "login" | "orders" | "logout", data?: ApiObject) {
  try {
    const response = await fetch(`/api/shop/${path}`, {
      method: "POST",
      credentials: "same-origin",
      cache: "no-store",
      headers: data ? { "Content-Type": "application/json" } : undefined,
      body: data ? JSON.stringify(data) : undefined,
    });

    return await parseResponse(response);
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error("Could not reach ShopEasy. Check that the Next.js server is running and try again.");
    }

    throw error;
  }
}
