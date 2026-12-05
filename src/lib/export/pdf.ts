import "server-only";

import type { DocumentPageSize } from "@/components/document/types";

export class PdfGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PdfGenerationError";
  }
}

const LOCAL_BROWSER_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium-browser",
  "/usr/bin/chromium",
].filter((value): value is string => Boolean(value?.trim()));

async function pathExists(candidate: string): Promise<boolean> {
  try {
    const fs = await import("node:fs");
    return fs.existsSync(/* turbopackIgnore: true */ candidate);
  } catch {
    return false;
  }
}

async function resolveLocalBrowserPath(): Promise<string | null> {
  for (const candidate of LOCAL_BROWSER_CANDIDATES) {
    if (await pathExists(candidate)) return candidate;
  }
  return null;
}

async function resolveExecutablePath(): Promise<{
  executablePath: string;
  args: string[];
}> {
  const localPath = await resolveLocalBrowserPath();
  if (localPath) {
    return {
      executablePath: localPath,
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
    };
  }

  try {
    const chromium = await import("@sparticuz/chromium");
    const executablePath = await chromium.default.executablePath();
    if (executablePath && (await pathExists(executablePath))) {
      return {
        executablePath,
        args: chromium.default.args,
      };
    }
  } catch {
    // fall through
  }

  throw new PdfGenerationError(
    "PDF engine unavailable. Install Chrome/Edge or set PUPPETEER_EXECUTABLE_PATH.",
  );
}

function cookiesFromHeader(
  cookieHeader: string,
  url: string,
): Array<{
  name: string;
  value: string;
  domain: string;
  path: string;
  httpOnly?: boolean;
  secure?: boolean;
}> {
  const { hostname, protocol } = new URL(url);
  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const eq = part.indexOf("=");
      if (eq <= 0) return null;
      return {
        name: part.slice(0, eq).trim(),
        value: part.slice(eq + 1).trim(),
        domain: hostname,
        path: "/",
        httpOnly: true,
        secure: protocol === "https:",
      };
    })
    .filter((cookie): cookie is NonNullable<typeof cookie> => Boolean(cookie));
}

export async function urlToPdfBuffer(
  url: string,
  cookieHeader: string | null,
  pageSize: DocumentPageSize = "a4",
): Promise<Buffer> {
  const puppeteer = await import("puppeteer-core");
  const { executablePath, args } = await resolveExecutablePath();

  const browser = await puppeteer.default.launch({
    args,
    executablePath,
    headless: true,
  });

  try {
    const page = await browser.newPage();
    if (cookieHeader?.trim()) {
      const cookies = cookiesFromHeader(cookieHeader, url);
      if (cookies.length > 0) {
        await page.setCookie(...cookies);
      }
      await page.setExtraHTTPHeaders({ cookie: cookieHeader });
    }

    await page.goto(url, { waitUntil: "networkidle2", timeout: 60_000 });
    await page.waitForSelector(".doc-page", { timeout: 45_000 });
    await page.waitForSelector('[data-document-ready="true"]', {
      timeout: 45_000,
    });
    // Let fonts / layout settle before capture.
    await new Promise((resolve) => setTimeout(resolve, 400));

    const pdf = await page.pdf({
      format: pageSize === "letter" ? "letter" : "a4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });
    return Buffer.from(pdf);
  } catch (error) {
    if (error instanceof PdfGenerationError) throw error;
    throw new PdfGenerationError(
      error instanceof Error
        ? error.message
        : "Could not generate your CV PDF. Please try again.",
    );
  } finally {
    await browser.close();
  }
}
