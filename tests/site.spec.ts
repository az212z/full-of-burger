import { test, expect } from "@playwright/test";

test.describe("FULL OF BURGER — site", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("RTL Arabic document + title", async ({ page }) => {
    const html = page.locator("html");
    await expect(html).toHaveAttribute("dir", "rtl");
    await expect(html).toHaveAttribute("lang", "ar");
    await expect(page).toHaveTitle(/فُل أوف برقر|FULL OF BURGER/);
  });

  test("hero headline + both CTAs visible", async ({ page }) => {
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByRole("link", { name: /احجز أو اطلب/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /استعرض القائمة/ })).toBeVisible();
  });

  test("real Google rating cited", async ({ page }) => {
    await expect(page.getByText(/4\.6/).first()).toBeVisible();
    await expect(page.getByText(/3,435/).first()).toBeVisible();
  });

  test("JSON-LD Restaurant with aggregateRating", async ({ page }) => {
    const ld = await page.locator('script[type="application/ld+json"]').textContent();
    expect(ld).toBeTruthy();
    const data = JSON.parse(ld as string);
    expect(data["@type"]).toBe("Restaurant");
    expect(data.aggregateRating.ratingValue).toBe("4.6");
    expect(data.aggregateRating.reviewCount).toBe("3435");
    expect(data.servesCuisine).toContain("Burger");
  });

  test("no invented prices — uses حسب القائمة", async ({ page }) => {
    await expect(page.getByText("حسب القائمة").first()).toBeVisible();
    // ensure no SAR/ريال numeric prices leaked into dish cards
    const dishText = await page.locator("#menu").innerText();
    expect(dishText).not.toMatch(/\d+\s*(ريال|SR|SAR)/);
  });

  test("burger-stack assembles (final state visible)", async ({ page }) => {
    const stage = page.locator("#stackStage");
    await expect(stage).toHaveClass(/is-built/, { timeout: 3000 });
    // all 6 layers present
    await expect(page.locator("#stackStage .layer")).toHaveCount(6);
  });

  test("gallery lightbox opens and closes", async ({ page }) => {
    await page.locator(".gallery__item").first().click();
    const lb = page.locator(".lightbox.open");
    await expect(lb).toBeVisible();
    await page.locator(".lightbox__close").click();
    await expect(page.locator(".lightbox.open")).toHaveCount(0);
  });

  test("reservation form: validation + success toast + localStorage", async ({ page }) => {
    await page.locator("#reserve").scrollIntoViewIfNeeded();
    // submit empty -> errors
    await page.locator("#submitBtn").click();
    await expect(page.locator("#err-name")).not.toBeEmpty();

    await page.fill("#name", "محمد العتيبي");
    await page.fill("#phone", "0501234567");
    await page.selectOption("#guests", { index: 2 });
    await page.fill("#date", "2026-07-01T20:30");
    await page.locator("#submitBtn").click();

    await expect(page.locator("#toast.show")).toBeVisible({ timeout: 3000 });
    const stored = await page.evaluate(() => localStorage.getItem("fob_requests"));
    expect(stored).toContain("محمد العتيبي");
  });

  test("maps button points to Google Maps", async ({ page }) => {
    const link = page.getByRole("link", { name: /افتح الموقع على خرائط قوقل/ });
    await expect(link).toHaveAttribute("href", /google\.com\/maps/);
  });

  test("no horizontal scroll at 390px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("mobile menu: full-screen overlay opens + closes", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#burger").click();
    const menu = page.locator("#mobileMenu.open");
    await expect(menu).toBeVisible();
    // covers full viewport width
    const box = await menu.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(389);
    await page.locator("#menuClose").click();
    await expect(page.locator("#mobileMenu.open")).toHaveCount(0);
  });
});
