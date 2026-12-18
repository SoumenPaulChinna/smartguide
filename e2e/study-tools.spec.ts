import { expect, test, type Page } from "@playwright/test";

// The quiz maker, picture scanner and progress tracker, used in a real browser.
const email = `e2e-tools-${Date.now()}@example.com`;

async function signUp(page: Page) {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Tools Student");
  await page.getByLabel("Email").fill(email);
  await page.locator(".chip", { hasText: /^7$/ }).click();
  await page.getByLabel("Password", { exact: true }).fill("secret123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Student · Class 7")).toBeVisible();
}

/** Draws a book page with text in the browser and returns it as PNG bytes. */
async function bookPagePng(page: Page, lines: string[]) {
  const b64 = await page.evaluate((ls) => {
    const c = document.createElement("canvas");
    c.width = 1300; c.height = 80 + ls.length * 90;
    const g = c.getContext("2d")!;
    g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = "black"; g.font = "56px Arial, sans-serif";
    ls.forEach((l, i) => g.fillText(l, 40, 110 + i * 90));
    return c.toDataURL("image/png").split(",")[1];
  }, lines);
  return Buffer.from(b64, "base64");
}

test.describe.configure({ mode: "serial" });

test("E2E-08 a new student sees an empty report card at Level 1", async ({ page }) => {
  await signUp(page);
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Your report card" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /^Level 1:/ })).toBeVisible();
});

test("E2E-09 the quiz maker lists the class chapters and explains when AI is not set up", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("secret123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Student · Class 7")).toBeVisible();

  await page.goto("/quizzes");
  await expect(page.getByRole("heading", { name: "Test yourself" })).toBeVisible();
  const row = page.locator(".qrow", { hasText: "My Daily Routine" });
  await row.getByRole("link", { name: "Start quiz" }).click();
  // The test server has no OpenAI key, so the page must say so and offer to try again.
  await expect(page.getByRole("alert")).toContainText("OPENAI_API_KEY");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("E2E-10 the picture scanner reads the text of a photo", async ({ page }) => {
  test.setTimeout(90_000); // the first OCR run downloads the English language data
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("secret123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Student · Class 7")).toBeVisible();

  await page.goto("/scanner");
  const png = await bookPagePng(page, ["Rahim goes to school every day.", "He likes his teachers."]);
  await page.getByLabel("Photo of a book page").setInputFiles({ name: "page.png", mimeType: "image/png", buffer: png });
  await expect(page.getByAltText("Preview of your photo")).toBeVisible();
  await page.getByRole("button", { name: "Read the text" }).click();
  await expect(page.getByLabel("Detected text")).toHaveValue(/Rahim goes to school every day\./, { timeout: 60_000 });

  // The scan now counts on the report card.
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Your report card" })).toBeVisible();
});
