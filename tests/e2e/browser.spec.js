// End-to-end browser tests for the Video Game Data Browser (Playwright).
//
// These drive the real UI in Chromium and exercise the whole stack through to
// MySQL. All mutating tests create and then remove their own "E2E_" sentinel
// rows, so the user's real 10-game collection is never left modified.
const { test, expect } = require("@playwright/test");

const API = "/api/games.php";

// A genuine 1x1 PNG so the server's content-based image validation accepts it.
const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M8AAAMCAoEBVC4gAAAAAElFTkSuQmCC",
  "base64"
);

// Parse the total collection size out of the "Game X of N" indicator.
async function total(page) {
  const text = await page.locator("#position-indicator").textContent();
  const m = text && text.match(/of (\d+)/);
  return m ? Number(m[1]) : 0;
}

// Remove every leftover sentinel row directly via the API (used for cleanup).
async function cleanupSentinels(request) {
  const res = await request.get(API);
  const body = await res.json();
  for (const g of body.data) {
    if (typeof g.title === "string" && g.title.startsWith("E2E_")) {
      await request.post(API, { multipart: { action: "delete", id: String(g.id) } });
    }
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // Wait until the collection has loaded over XHR.
  await expect(page.locator("#status-box")).toContainText("games loaded");
});

test.afterAll(async ({ request }) => {
  await cleanupSentinels(request);
});

test("initial collection loads from MySQL", async ({ page }) => {
  await expect(page.locator("#status-box")).toContainText("10 games loaded");
  await expect(page.locator("#position-indicator")).toHaveText("Game 1 of 10");
  await expect(page.locator("#f-title")).toHaveValue("Minecraft");
  await expect(page.locator("#games-tbody tr")).toHaveCount(10);
});

test("navigation buttons and position indicator", async ({ page }) => {
  await expect(page.locator("#first-btn")).toBeDisabled(); // at first item
  await page.click("#next-btn");
  await expect(page.locator("#position-indicator")).toHaveText("Game 2 of 10");
  await expect(page.locator("#f-title")).toHaveValue("Fortnite");

  await page.click("#last-btn");
  await expect(page.locator("#position-indicator")).toHaveText("Game 10 of 10");
  await expect(page.locator("#last-btn")).toBeDisabled();
  await expect(page.locator("#f-title")).toHaveValue("Celeste");

  await page.click("#first-btn");
  await expect(page.locator("#position-indicator")).toHaveText("Game 1 of 10");
  await expect(page.locator("#prev-btn")).toBeDisabled();
});

test("index-based position search, valid and invalid", async ({ page }) => {
  await page.fill("#search-input", "5");
  await page.click("#search-btn");
  await expect(page.locator("#position-indicator")).toHaveText("Game 5 of 10");
  await expect(page.locator("#status-box")).toContainText("Showing position 5");

  // Invalid (out of range) -> error state, position unchanged.
  await page.fill("#search-input", "99");
  await page.click("#search-btn");
  await expect(page.locator("#status-box")).toContainText("out of range");
  await expect(page.locator("#status-box")).toHaveClass(/error/);
  await expect(page.locator("#position-indicator")).toHaveText("Game 5 of 10");
});

test("client-side sorting makes no extra server requests", async ({ page }) => {
  // Count any request to the CRUD endpoint during sorting; must stay zero.
  let apiHits = 0;
  page.on("request", (req) => {
    if (req.url().includes("games.php")) apiHits++;
  });

  await page.selectOption("#sort-select", "title");
  await page.click("#sort-btn");
  // Ascending: "Among Us" is alphabetically first.
  await expect(page.locator("#games-tbody tr").first().locator("td").nth(1)).toHaveText("Among Us");

  await page.click("#toggle-btn");
  await expect(page.locator("#toggle-btn")).toHaveText("Order: Descending");
  await page.click("#sort-btn");
  await expect(page.locator("#games-tbody tr").first().locator("td").nth(1)).toHaveText(
    "The Legend of Zelda: Breath of the Wild"
  );

  // Sort by a numeric field to confirm type-aware comparison.
  await page.click("#toggle-btn"); // back to ascending
  await page.selectOption("#sort-select", "rating");
  await page.click("#sort-btn");
  const firstRating = await page.locator("#games-tbody tr").first().locator("td").nth(5).textContent();
  const lastRating = await page.locator("#games-tbody tr").last().locator("td").nth(5).textContent();
  expect(parseFloat(firstRating)).toBeLessThanOrEqual(parseFloat(lastRating));

  expect(apiHits).toBe(0); // sorting is purely client-side
});

test("insert a new game with image upload, and it persists after refresh", async ({ page, request }) => {
  const before = await total(page);

  await page.click("#insert-btn");
  await page.fill("#f-title", "E2E_Inserted");
  await page.selectOption("#f-genre", "Sandbox");
  await page.selectOption("#f-platform", "PC");
  await page.fill("#f-releaseYear", "2022");
  await page.fill("#f-rating", "8.5");
  await page.check("#f-multiplayer");
  await page.setInputFiles("#image-input", {
    name: "cover.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  await page.click("#save-btn");

  // doSave reloads the collection from the server; wait for the new row to
  // appear rather than for the transient "Saved" status (which the reload's
  // "N games loaded" message immediately replaces).
  await expect(page.locator("#games-tbody")).toContainText("E2E_Inserted");
  expect(await total(page)).toBe(before + 1);
  // The just-saved game is selected and its uploaded cover is displayed.
  await expect(page.locator("#game-image")).toHaveAttribute("src", /uploads\//);

  // Persistence: a full page reload re-fetches from MySQL.
  await page.reload();
  await expect(page.locator("#status-box")).toContainText("games loaded");
  expect(await total(page)).toBe(before + 1);
  await expect(page.locator("#games-tbody")).toContainText("E2E_Inserted");

  // Clean up so the baseline collection is restored for the next test.
  await cleanupSentinels(request);
});

test("edit an existing game and the change persists", async ({ page, request }) => {
  // Seed a sentinel row to edit.
  await request.post(API, {
    multipart: {
      action: "create",
      title: "E2E_ToEdit",
      genre: "Party",
      platform: "PC",
      releaseYear: "2019",
      rating: "6.0",
      multiplayer: "0",
    },
  });
  await page.reload();
  await expect(page.locator("#status-box")).toContainText("games loaded");

  // Select the sentinel row in the table, then edit it.
  await page.locator("#games-tbody tr", { hasText: "E2E_ToEdit" }).click();
  await expect(page.locator("#f-title")).toHaveValue("E2E_ToEdit");
  await page.click("#edit-btn");
  await page.fill("#f-title", "E2E_Edited");
  await page.fill("#f-rating", "7.7");
  await page.click("#save-btn");
  // Wait for the reloaded table to show the new title (deterministic state).
  await expect(page.locator("#games-tbody")).toContainText("E2E_Edited");

  await page.reload();
  await expect(page.locator("#status-box")).toContainText("games loaded");
  await expect(page.locator("#games-tbody")).toContainText("E2E_Edited");
  await expect(page.locator("#games-tbody")).not.toContainText("E2E_ToEdit");

  // Clean up so the baseline collection is restored for the next test.
  await cleanupSentinels(request);
});

test("delete a game", async ({ page, request }) => {
  await request.post(API, {
    multipart: {
      action: "create",
      title: "E2E_ToDelete",
      genre: "Sports",
      platform: "PC",
      releaseYear: "2018",
      rating: "5.0",
      multiplayer: "1",
    },
  });
  await page.reload();
  await expect(page.locator("#status-box")).toContainText("games loaded");
  const before = await total(page);

  // The app confirms deletion with window.confirm; auto-accept it.
  page.on("dialog", (dialog) => dialog.accept());

  await page.locator("#games-tbody tr", { hasText: "E2E_ToDelete" }).click();
  await expect(page.locator("#f-title")).toHaveValue("E2E_ToDelete");
  await page.click("#delete-btn");

  // The reload after deletion removes the row; wait for that, then re-count.
  await expect(page.locator("#games-tbody")).not.toContainText("E2E_ToDelete");
  expect(await total(page)).toBe(before - 1);
});

test("database query panel runs all seven queries in a separate table", async ({ page }) => {
  // The query results table is a distinct element from the browser table.
  // (It starts empty, so it has no size until a query populates it — assert
  // it is present in the DOM and separate from #games-table.)
  await expect(page.locator("#query-table")).toBeAttached();
  await expect(page.locator("#games-table")).toBeVisible();

  const expectCols = async (n) =>
    expect(page.locator("#query-thead th")).toHaveCount(n);
  const rows = () => page.locator("#query-tbody tr");

  // 1. all
  await page.selectOption("#query-select", "all");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("10 row(s)");
  await expectCols(7);
  await expect(rows()).toHaveCount(10);

  // 2. by_genre (parameterized)
  await page.selectOption("#query-select", "by_genre");
  await page.selectOption("#qp-genre", "Sandbox");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("2 row(s)");
  await expect(rows()).toHaveCount(2);

  // 3. multiplayer
  await page.selectOption("#query-select", "multiplayer");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("7 row(s)");

  // 4. rating_above (default min = 9)
  await page.selectOption("#query-select", "rating_above");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("6 row(s)");

  // 5. year_range
  await page.selectOption("#query-select", "year_range");
  await page.fill("#qp-from", "2015");
  await page.fill("#qp-to", "2018");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("7 row(s)");

  // 6. count_by_genre
  await page.selectOption("#query-select", "count_by_genre");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("8 row(s)");

  // 7. avg_rating_by_genre
  await page.selectOption("#query-select", "avg_rating_by_genre");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("8 row(s)");
});

test("query panel empty and error states", async ({ page }) => {
  // Empty result: a year range with no games.
  await page.selectOption("#query-select", "year_range");
  await page.fill("#qp-from", "1900");
  await page.fill("#qp-to", "1901");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toContainText("0 row(s)");
  await expect(page.locator("#query-tbody")).toContainText("No rows matched this query");

  // Error state: clear the required numeric parameter so the server rejects it.
  await page.selectOption("#query-select", "rating_above");
  await page.fill("#qp-min", "");
  await page.click("#run-query-btn");
  await expect(page.locator("#query-status")).toHaveClass(/error/);
  await expect(page.locator("#query-status")).toContainText("number");
});
