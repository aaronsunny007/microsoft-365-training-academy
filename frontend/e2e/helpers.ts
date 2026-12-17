import { expect, request, type Browser, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5173";

/** Demo password comes from the environment or backend/.env (never hard-coded in the app). */
export function demoPassword(): string {
  if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
  const env = fs.readFileSync(path.resolve(process.cwd(), "../backend/.env"), "utf8");
  const m = /^DEMO_PASSWORD=(.+)$/m.exec(env);
  if (!m) throw new Error("Set DEMO_PASSWORD or create backend/.env");
  return m[1].trim();
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function newSession(browser: Browser, email: string, password: string) {
  const ctx = await browser.newContext({ baseURL: BASE });
  const page = await ctx.newPage();
  await signIn(page, email, password);
  await page.waitForURL((u) => !u.pathname.startsWith("/login")); // sign-in finished
  return { ctx, page };
}

/** An authenticated API client, for test setup and for reading back what the UI saved. */
export async function apiAs(email: string, password: string) {
  const api = await request.newContext({ baseURL: BASE, extraHTTPHeaders: { "X-Requested-With": "XMLHttpRequest" } });
  const res = await api.post("/api/auth/login", { data: { email, password } });
  expect(res.ok(), `login ${email}`).toBeTruthy();
  return api;
}

export async function createLearner(adminApi: Awaited<ReturnType<typeof apiAs>>, tag: string) {
  const email = `e2e.${tag}@example.org`;
  const password = `E2e-${tag}-Pass1`;
  const res = await adminApi.post("/api/admin/users", { data: { email, password, full_name: `E2E Learner ${tag}`, role: "learner", department: "Testing" } });
  expect(res.status(), await res.text()).toBe(201);
  return { email, password, name: `E2E Learner ${tag}` };
}
