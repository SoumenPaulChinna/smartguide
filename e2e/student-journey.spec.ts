import { expect, test, type Page } from "@playwright/test";

// Each run uses a new email, so tests can run again and again on the same database.
const run = Date.now();
const student = { name: "Test Student", email: `e2e-${run}@example.com`, password: "secret123" };

async function signUp(page: Page, email = student.email, classLevel = "7") {
  await page.goto("/register");
  await page.getByLabel("Full name").fill(student.name);
  await page.getByLabel("Email").fill(email);
  await page.locator(".chip", { hasText: new RegExp(`^${classLevel}$`) }).click();
  await page.getByLabel("Password", { exact: true }).fill(student.password);
  await page.getByRole("button", { name: "Create account" }).click();
}

test.describe.configure({ mode: "serial" });

test("E2E-01 a visitor is sent to the login page", async ({ page }) => {
  await page.goto("/reader");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
});

test("E2E-02 a new student signs up and lands on the dashboard", async ({ page }) => {
  await signUp(page);
  await expect(page.getByRole("heading", { name: /(morning|afternoon|evening), Test!/ })).toBeVisible();
  await expect(page.getByText("Student · Class 7")).toBeVisible();
  // Still logged in after a page reload.
  await page.reload();
  await expect(page.getByText("Student · Class 7")).toBeVisible();
});

test("E2E-03 the same email cannot sign up twice", async ({ page }) => {
  await signUp(page);
  await expect(page.getByRole("alert")).toContainText("already registered");
});

test("E2E-04 log out, then log in again with the password", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Student · Class 7")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("E2E-05 a wrong password shows an error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("alert")).toHaveText("Wrong email or password");
  await expect(page).toHaveURL(/\/login$/);
});

test("E2E-06 the reader shows the student's class chapters and opens one", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(student.email);
  await page.getByLabel("Password").fill(student.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Student · Class 7")).toBeVisible();

  await page.goto("/reader");
  await expect(page.getByText("DIGITAL READER · CLASS 7")).toBeVisible();
  const chapter = page.locator(".chrow", { hasText: "My Daily Routine" });
  await chapter.getByRole("link", { name: "Read" }).click();
  await expect(page.getByText("Rahim wakes up at six o'clock every morning.")).toBeVisible();
});

test("E2E-07 the Google button is hidden when Google is not set up", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await expect(page.getByTestId("google-signin")).toHaveCount(0);
});
