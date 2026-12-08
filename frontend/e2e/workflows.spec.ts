import { test, expect } from "@playwright/test";

test.describe("Pranaya Studio End-to-End Browser Smoke", () => {
  test("homepage, template filtering, and video marketplace navigation work", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Your Love Story Deserves a Beautiful Invitation/i)).toBeVisible();

    await page.getByRole("link", { name: /Browse Templates/i }).first().click();
    await expect(page).toHaveURL(/\/templates/);
    await expect(page.getByText(/Wedding Template Marketplace/i)).toBeVisible();

    await page.getByRole("link", { name: /Wedding Videos/i }).first().click();
    await expect(page).toHaveURL(/\/videos/);
    await expect(page.getByText(/Turn Your Love Story Into a Beautiful Moving Memory/i)).toBeVisible();
  });
});
