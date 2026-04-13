import { Client, LocalAuth } from "whatsapp-web.js";
import QRCode from "qrcode";
import path from "path";

export type WAStatus = "disconnected" | "connecting" | "qr" | "connected";

interface WAState {
  status: WAStatus;
  qrDataUrl: string | null;
  client: Client | null;
}

const globalForWA = globalThis as unknown as { __wa: WAState | undefined };

if (!globalForWA.__wa) {
  globalForWA.__wa = { status: "disconnected", qrDataUrl: null, client: null };
}

export function getWAState(): { status: WAStatus; qrDataUrl: string | null } {
  const { status, qrDataUrl } = globalForWA.__wa!;
  return { status, qrDataUrl };
}

const AUTH_DIR = path.resolve(process.cwd(), ".wa-auth");

// Find puppeteer's bundled Chromium at build-time
function getChromiumPath(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const puppeteer = require("puppeteer");
    return puppeteer.executablePath();
  } catch {
    return "/usr/bin/chromium-browser";
  }
}

export async function connectWhatsApp(): Promise<void> {
  const state = globalForWA.__wa!;

  if (state.status === "connected" || state.status === "connecting" || state.status === "qr") {
    return;
  }

  // Destroy previous client if any
  if (state.client) {
    try { await state.client.destroy(); } catch { /* ignore */ }
    state.client = null;
  }

  state.status = "connecting";
  state.qrDataUrl = null;

  const client = new Client({
    authStrategy: new LocalAuth({ dataPath: AUTH_DIR }),
    puppeteer: {
      headless: true,
      executablePath: getChromiumPath(),
      args: [
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--single-process",
      ],
    },
  });

  state.client = client;

  client.on("qr", async (qr) => {
    state.status = "qr";
    state.qrDataUrl = await QRCode.toDataURL(qr);
  });

  client.on("ready", () => {
    state.status = "connected";
    state.qrDataUrl = null;
  });

  client.on("authenticated", () => {
    state.qrDataUrl = null;
  });

  client.on("auth_failure", () => {
    state.status = "disconnected";
    state.qrDataUrl = null;
    state.client = null;
  });

  client.on("disconnected", (reason) => {
    state.status = "disconnected";
    state.qrDataUrl = null;
    state.client = null;
    // Auto-reconnect unless explicitly logged out
    if (reason !== "LOGOUT") {
      setTimeout(() => connectWhatsApp(), 5000);
    }
  });

  await client.initialize();
}

export async function disconnectWhatsApp(): Promise<void> {
  const state = globalForWA.__wa!;
  if (state.client) {
    try { await state.client.logout(); } catch { /* ignore */ }
    try { await state.client.destroy(); } catch { /* ignore */ }
    state.client = null;
  }
  state.status = "disconnected";
  state.qrDataUrl = null;
}

export async function sendWhatsAppMessage(phone: string, text: string): Promise<void> {
  const state = globalForWA.__wa!;
  if (!state.client || state.status !== "connected") {
    throw new Error("WhatsApp not connected");
  }
  // Normalize: strip non-digits, add @c.us
  const jid = phone.replace(/\D/g, "") + "@c.us";
  await state.client.sendMessage(jid, text);
}
