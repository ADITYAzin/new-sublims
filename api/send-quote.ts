import type { IncomingMessage, ServerResponse } from "node:http";

export interface QuotePayload {
  productCode: string;
  productSize: string;
  senderName: string;
  companyName: string;
  phone: string;
  email: string;
  quantity: string;
  shippingAddress: string;
  language?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk: Buffer | string) => {
      raw += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(body));
}

export async function processQuoteRequest(
  payload: Partial<QuotePayload>,
  env: Record<string, string | undefined>,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: 500,
      body: { error: "RESEND_API_KEY is not configured on the server." },
    };
  }

  const requiredFields: Array<keyof QuotePayload> = [
    "productCode",
    "productSize",
    "senderName",
    "companyName",
    "phone",
    "email",
    "quantity",
    "shippingAddress",
  ];

  for (const field of requiredFields) {
    if (!payload[field] || !String(payload[field]).trim()) {
      return {
        status: 400,
        body: { error: `Missing required field: ${field}` },
      };
    }
  }

  const fromEmail = env.RESEND_FROM_EMAIL?.trim() || "SUBLiMS <onboarding@resend.dev>";
  const toEmail = env.QUOTE_TO_EMAIL?.trim() || "office@sublims.id";
  const isEn = payload.language === "en";

  const productCode = String(payload.productCode).trim();
  const productSize = String(payload.productSize).trim();
  const senderName = String(payload.senderName).trim();
  const companyName = String(payload.companyName).trim();
  const phone = String(payload.phone).trim();
  const email = String(payload.email).trim();
  const quantity = String(payload.quantity).trim();
  const shippingAddress = String(payload.shippingAddress).trim();

  const subject = isEn
    ? `Quote Request: ${productCode} (${quantity}) - ${companyName}`
    : `Permintaan Penawaran: ${productCode} (${quantity}) - ${companyName}`;

  const text = isEn
    ? [
        "New Quote Request from SUBLiMS Website",
        "",
        `Product: ${productCode} (${productSize})`,
        `Name: ${senderName}`,
        `Company: ${companyName}`,
        `Phone / WhatsApp: ${phone}`,
        `Email: ${email}`,
        `Quantity: ${quantity}`,
        `Shipping Address: ${shippingAddress}`,
      ].join("\n")
    : [
        "Permintaan Penawaran Baru dari Website SUBLiMS",
        "",
        `Produk: ${productCode} (${productSize})`,
        `Nama: ${senderName}`,
        `Perusahaan: ${companyName}`,
        `No. Telepon / WhatsApp: ${phone}`,
        `Email: ${email}`,
        `Jumlah: ${quantity}`,
        `Alamat Pengiriman: ${shippingAddress}`,
      ].join("\n");

  const html = `
    <div style="font-family: 'DM Sans', Arial, sans-serif; color: #000000; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <h2 style="margin: 0 0 16px; font-size: 20px;">${escapeHtml(subject)}</h2>
      <table style="width: 100%; border-collapse: collapse; font-size: 15px; line-height: 1.5;">
        <tr><td style="padding: 8px 0; color: #6b7280; width: 160px;">${isEn ? "Product" : "Produk"}</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(productCode)} (${escapeHtml(productSize)})</td></tr>
        <tr><td style="padding: 8px 0; color: #6b7280;">${isEn ? "Name" : "Nama"}</td><td style="padding: 8px 0;">${escapeHtml(senderName)}</td></tr>
        <tr><td style="padding: 8px 0; color: #6b7280;">${isEn ? "Company" : "Perusahaan"}</td><td style="padding: 8px 0;">${escapeHtml(companyName)}</td></tr>
        <tr><td style="padding: 8px 0; color: #6b7280;">${isEn ? "Phone" : "No. Telepon"}</td><td style="padding: 8px 0;">${escapeHtml(phone)}</td></tr>
        <tr><td style="padding: 8px 0; color: #6b7280;">Email</td><td style="padding: 8px 0;">${escapeHtml(email)}</td></tr>
        <tr><td style="padding: 8px 0; color: #6b7280;">${isEn ? "Quantity" : "Jumlah"}</td><td style="padding: 8px 0; font-weight: 600;">${escapeHtml(quantity)}</td></tr>
        <tr><td style="padding: 8px 0; color: #6b7280; vertical-align: top;">${isEn ? "Shipping Address" : "Alamat Pengiriman"}</td><td style="padding: 8px 0;">${escapeHtml(shippingAddress).replace(/\n/g, "<br />")}</td></tr>
      </table>
    </div>
  `;

  const resendResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: email,
      subject,
      text,
      html,
    }),
  });

  const resendData = (await resendResponse.json().catch(() => ({}))) as Record<string, unknown>;

  if (!resendResponse.ok) {
    return {
      status: resendResponse.status,
      body: {
        error:
          (typeof resendData.message === "string" && resendData.message) ||
          "Failed to send email via Resend.",
      },
    };
  }

  return {
    status: 200,
    body: { ok: true, id: resendData.id ?? null },
  };
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed" });
    return;
  }

  let body: Partial<QuotePayload>;
  try {
    body = (await readJsonBody(req)) as Partial<QuotePayload>;
  } catch {
    sendJson(res, 400, { error: "Invalid JSON payload" });
    return;
  }

  try {
    const result = await processQuoteRequest(body, process.env);
    sendJson(res, result.status, result.body);
  } catch (err) {
    sendJson(res, 502, {
      error: err instanceof Error ? err.message : "Failed to reach Resend API.",
    });
  }
}
