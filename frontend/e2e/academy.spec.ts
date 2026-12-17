import { expect, test } from "@playwright/test";
import { apiAs, createLearner, demoPassword, newSession, signIn } from "./helpers";

// One run = one fresh learner and one fresh course, so the tests do not depend on seeded progress.
const tag = String(Date.now());
const COURSE_TITLE = `E2E Course ${tag}`;
const PASSWORD = demoPassword();
let learner: { email: string; password: string; name: string };
let courseId = "";
let courseSlug = "";

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  const admin = await apiAs("admin@academy.test", PASSWORD);
  learner = await createLearner(admin, tag);
  await admin.dispose();
});

test("sign-in rejects a wrong password with a clear message, then a learner signs in", async ({ page }) => {
  await signIn(page, learner.email, "Wrong-password-1");
  await expect(page.getByRole("alert")).toContainText(/incorrect|invalid/i);
  await signIn(page, learner.email, learner.password);
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Course catalogue" })).toBeVisible();
  // role enforcement is visible in the UI too: a learner cannot open trainer pages
  await page.goto("/trainer/courses");
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
});

test("learner enrols, completes a lesson and the Excel exercise; progress persists after reload", async ({ browser }) => {
  const { ctx, page } = await newSession(browser, learner.email, learner.password);
  await page.goto("/courses/excel-fundamentals");
  await page.getByRole("button", { name: "Enrol in this course" }).click();
  await page.getByRole("link", { name: "Start the first lesson" }).click();

  // lesson 1 has no exercise: mark it complete
  await expect(page.getByRole("heading", { name: "Understanding the Excel interface", level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Mark lesson as complete" }).click();
  await expect(page.getByText("Completed", { exact: true }).first()).toBeVisible();

  // Excel Learning Lab: formulas are evaluated by the safe engine, then checked by the server
  await page.getByRole("link", { name: "Basic formulas: SUM, AVERAGE and COUNTBLANK" }).click();
  const lab = page.getByTestId("excel-lab");
  await expect(lab).toBeVisible();
  const enter = async (ref: string, text: string) => {
    await lab.locator(`td[data-ref="${ref}"]`).click();
    await page.keyboard.type(text);
    await page.keyboard.press("Enter");
  };
  for (const r of [2, 3, 4, 5, 6]) await enter(`F${r}`, `=SUM(B${r}:E${r})`);
  await enter("G2", "=AVERAGE(B2:E2)");
  await enter("B8", "=COUNTBLANK(B2:E6)");
  await expect(lab.locator('td[data-ref="F2"]')).toHaveText("19");
  await expect(lab.locator('td[data-ref="F4"]')).toHaveText("15");
  await expect(lab.locator('td[data-ref="G2"]')).toHaveText("4.75");
  await expect(lab.locator('td[data-ref="B8"]')).toHaveText("1");
  await lab.getByRole("button", { name: "Check my work" }).click();
  await expect(lab.getByText("Exercise passed")).toBeVisible();
  await page.getByRole("button", { name: "Mark lesson as complete" }).click();
  await expect(page.getByText("Completed", { exact: true }).first()).toBeVisible();

  // persistence: reload and look at the course progress
  await page.goto("/courses/excel-fundamentals");
  await expect(page.getByText(/2 of \d+ lessons/)).toBeVisible();
  await ctx.close();
});

test("Excel exercise gives feedback for wrong work and the server refuses lesson completion until it passes", async ({ browser }) => {
  const { ctx, page } = await newSession(browser, learner.email, learner.password);
  await page.goto("/courses/excel-fundamentals");
  await page.getByRole("link", { name: "Continue" }).click();
  await page.getByRole("link", { name: "Common functions: MIN, MAX, COUNT and IF" }).click();
  const lab = page.getByTestId("excel-lab");
  await lab.getByRole("button", { name: "Check my work" }).click(); // nothing entered
  await expect(lab.getByTestId("lab-results")).toContainText(/not quite|Use|Type/i);
  await expect(lab.getByText("Exercise passed")).toHaveCount(0);
  await page.getByRole("button", { name: "Mark lesson as complete" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /exercise/i })).toBeVisible(); // 409 from the server
  await ctx.close();
});

test("trainer creates, edits and publishes a course with a lesson and a final assessment", async ({ browser }) => {
  const { ctx, page } = await newSession(browser, "trainer@academy.test", PASSWORD);
  await expect(page.getByRole("heading", { name: "Training dashboard" })).toBeVisible();
  await page.goto("/trainer/courses");
  await page.getByRole("button", { name: "New course" }).click();
  const dlg = page.getByRole("dialog");
  await dlg.getByLabel("Course title").fill(COURSE_TITLE);
  await dlg.getByLabel("Category").selectOption({ index: 1 });
  await dlg.getByRole("button", { name: "Create draft" }).click();
  await expect(page.getByRole("heading", { name: COURSE_TITLE, level: 1 })).toBeVisible();
  courseId = /\/trainer\/courses\/([^/?]+)/.exec(page.url())![1];

  // publishing is blocked until the course is complete, with a helpful message
  await page.getByRole("button", { name: "Publish course" }).click();
  await expect(page.getByText(/cannot be published yet/i).first()).toBeVisible();

  await page.getByLabel("Short summary").fill("A short course created by the end-to-end test.");
  await page.getByLabel("Learning objectives").fill("Open a document\nSave a document");
  await page.getByRole("button", { name: "Save details" }).click();
  await expect(page.getByText("Course details saved.")).toBeVisible();

  await page.getByRole("tab", { name: /Content/ }).click();
  await page.getByRole("button", { name: "Add the first module" }).click();
  await dlg.getByLabel("Title").fill("Module one");
  await dlg.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: /Add lesson to Module one/ }).click();
  await dlg.getByLabel("Title").fill("Welcome lesson");
  await dlg.getByRole("button", { name: "Save" }).click();
  await page.getByRole("link", { name: "Welcome lesson" }).first().click();

  await expect(page.getByRole("heading", { name: /Edit lesson: Welcome lesson/ })).toBeVisible();
  await page.getByRole("button", { name: "Add block" }).click();
  await page.getByLabel("Paragraph", { exact: true }).fill("Welcome. In this lesson you learn how this course works.");
  await page.getByRole("button", { name: "Save lesson" }).click();
  await expect(page.getByText("Lesson saved.")).toBeVisible();

  await page.getByRole("link", { name: "Course", exact: true }).click();
  await page.getByRole("tab", { name: /Assessments/ }).click();
  await page.getByRole("link", { name: "New assessment" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Final check");
  await page.getByLabel("Question", { exact: true }).fill("Which answer is the right one?");
  await page.getByLabel("Option 1 text").fill("The right one");
  await page.getByLabel("Option 2 text").fill("The wrong one");
  await page.getByRole("button", { name: "Save assessment" }).first().click();
  await expect(page.getByText("Assessment saved.")).toBeVisible();

  await page.goto(`/trainer/courses/${courseId}`);
  await page.getByRole("button", { name: "Publish course" }).click();
  await expect(page.getByText(/Course published/)).toBeVisible();
  await expect(page.getByText("Published", { exact: true }).first()).toBeVisible();

  const api = await apiAs("trainer@academy.test", PASSWORD);
  courseSlug = (await (await api.get(`/api/trainer/courses/${courseId}`)).json()).slug;
  await api.dispose();
  await ctx.close();
});

test("learner takes the published course's final assessment (server-graded) and earns a certificate", async ({ browser }) => {
  const { ctx, page } = await newSession(browser, learner.email, learner.password);
  await page.goto(`/courses/${courseSlug}`);
  await page.getByRole("button", { name: "Enrol in this course" }).click();
  await page.getByRole("link", { name: "Start the first lesson" }).click();
  await expect(page.getByText("Welcome. In this lesson you learn how this course works.")).toBeVisible();

  // the assessment is locked until the lesson is done? either way, finish the lesson first
  await page.getByRole("button", { name: "Mark lesson as complete" }).click();
  await expect(page.getByText("Completed", { exact: true }).first()).toBeVisible();

  await page.goto(`/courses/${courseSlug}`);
  await page.getByRole("link", { name: "Final assessment" }).click();
  // wrong answer first: the learner can retry
  await page.getByLabel("The wrong one").check();
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByRole("status").filter({ hasText: /not passed|not yet|did not/i })).toBeVisible();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByLabel("The right one").check();
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByRole("status").filter({ hasText: /passed/i }).first()).toBeVisible();

  await page.goto(`/courses/${courseSlug}`);
  await expect(page.getByText("You have completed this course")).toBeVisible();
  await page.getByRole("link", { name: "View certificate" }).click();
  await expect(page.getByText(learner.name)).toBeVisible();
  await expect(page.getByText(/not .*(Microsoft|accredit)/i).first()).toBeVisible();
  await ctx.close();
});

test("trainer inspects the course results: learner row, attempts and CSV export", async ({ browser }) => {
  const { ctx, page } = await newSession(browser, "trainer@academy.test", PASSWORD);
  await page.goto(`/trainer/courses/${courseId}/report`);
  await expect(page.getByRole("heading", { name: `Results: ${COURSE_TITLE}` })).toBeVisible();
  const row = page.getByRole("row", { name: new RegExp(learner.name) });
  await expect(row).toContainText("Completed");
  await page.getByRole("tab", { name: /Assessment attempts/ }).click();
  await expect(page.getByRole("row", { name: new RegExp(`${learner.name}.*Not passed`) })).toBeVisible();
  await expect(page.getByRole("row", { name: new RegExp(`${learner.name}.*Passed`) }).first()).toBeVisible();
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Export CSV" }).click()]);
  expect(dl.suggestedFilename()).toMatch(/\.csv$/);
  await ctx.close();
});

test("admin permissions: a trainer is refused admin pages and the API", async ({ browser }) => {
  const { ctx, page } = await newSession(browser, "trainer@academy.test", PASSWORD);
  await page.goto("/admin/users");
  await expect(page.getByRole("heading", { name: "Users" })).toHaveCount(0);
  const res = await page.request.get("/api/admin/users", { headers: { "X-Requested-With": "XMLHttpRequest" } });
  expect(res.status()).toBe(403);
  await ctx.close();
});

test("admin creates a user in the UI; once deactivated that user can no longer sign in", async ({ browser, page }) => {
  const email = `e2e.admin-made.${tag}@example.org`;
  const password = `Made-${tag}-Pass1`;
  const { ctx, page: admin } = await newSession(browser, "admin@academy.test", PASSWORD);
  await admin.goto("/admin/users");
  await admin.getByRole("button", { name: "Add user" }).click();
  const dlg = admin.getByRole("dialog");
  await dlg.getByLabel("Full name").fill(`Made By Admin ${tag}`);
  await dlg.getByLabel("Email").fill(email);
  await dlg.getByLabel("Temporary password").fill(password);
  await dlg.getByRole("button", { name: "Create user" }).click();
  await expect(admin.getByText("User created.")).toBeVisible();

  await signIn(page, email, password);
  await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();

  await admin.getByLabel("Search users").fill(email);
  await admin.getByRole("button", { name: /^Edit/ }).first().click();
  await admin.getByRole("dialog").getByLabel("Account is active").uncheck();
  await admin.getByRole("dialog").getByRole("button", { name: "Save changes" }).click();
  await expect(admin.getByText("User updated.")).toBeVisible();
  await expect(admin.getByText("Deactivated")).toBeVisible();

  // the already-signed-in session stops working immediately, and a new sign-in is refused
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await signIn(page, email, password);
  await expect(page.getByRole("alert")).toBeVisible();
  await ctx.close();
});

test("responsive: no horizontal scrolling at phone width on learner and trainer pages, and the menu opens", async ({ browser }) => {
  const overflow = (page: import("@playwright/test").Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const [who, pw, paths] of [
    [learner.email, learner.password, ["/dashboard", "/courses", "/courses/excel-fundamentals", "/learning", "/profile"]],
    ["trainer@academy.test", PASSWORD, ["/trainer", "/trainer/courses", `/trainer/courses/${courseId}`, `/trainer/courses/${courseId}/report`]],
  ] as const) {
    const ctx = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173", viewport: { width: 375, height: 812 } });
    const page = await ctx.newPage();
    await signIn(page, who, pw);
    await page.waitForURL((u) => !u.pathname.startsWith("/login"));
    for (const p of paths) {
      await page.goto(p);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      expect(await overflow(page), `horizontal overflow on ${p}`).toBeLessThanOrEqual(0);
    }
    await page.goto(paths[0]);
    await page.getByRole("button", { name: /menu/i }).first().click();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await ctx.close();
  }
});
