import { expect, test } from "@playwright/test"

import { mockApi } from "./mock-api"

test("the Stremio page shows the install address when the addon runs", async ({ page }) => {
  await mockApi(page)
  await page.route("**/api/v1/settings/stremio", (route) => route.fulfill({ json: { data: { enabled: true, version: "3.12.3", manifest_url: "https://stremio.example.test/secret-token/manifest.json", configure_url: "https://stremio.example.test/secret-token/configure" } } }))
  await page.goto("/indstillinger/stremio")
  await expect(page.getByLabel("Adresse til at installere tilføjelsen")).toHaveValue("https://stremio.example.test/secret-token/manifest.json")
  await expect(page.getByRole("link", { name: "Åbn i Stremio" })).toHaveAttribute("href", "stremio://stremio.example.test/secret-token/manifest.json")
  await expect(page.getByText("Børneprofil")).toHaveCount(0)
})

test("the Stremio page explains how to turn the addon on", async ({ page }) => {
  await mockApi(page)
  await page.route("**/api/v1/settings/stremio", (route) => route.fulfill({ json: { data: { enabled: false } } }))
  await page.goto("/indstillinger/stremio")
  await expect(page.getByText("Tilføjelsen til Stremio og Nuvio er slået fra")).toBeVisible()
  await expect(page.getByText("STREMIO_ENABLED=true")).toBeVisible()
})

test("the Stremio page hides Fortsæt film and Fortsæt serier one at a time", async ({ page }) => {
  await mockApi(page)
  const addon = { enabled: true, version: "3.13.0", manifest_url: "https://stremio.example.test/secret-token/manifest.json", history_movies_enabled: true, history_series_enabled: true }
  const patches: unknown[] = []
  await page.route("**/api/v1/settings/stremio", async (route) => {
    if (route.request().method() === "PATCH") {
      const change = route.request().postDataJSON() as Partial<typeof addon>
      patches.push(change)
      Object.assign(addon, change)
    }
    await route.fulfill({ json: { data: addon } })
  })
  await page.goto("/indstillinger/stremio")
  const movies = page.getByRole("listitem").filter({ hasText: "Fortsæt film" })
  const series = page.getByRole("listitem").filter({ hasText: "Fortsæt serier" })
  await movies.getByRole("button", { name: "Skjul" }).click()
  await expect(movies.getByText("Skjult")).toBeVisible()
  await expect(series.getByText("Vises")).toBeVisible()
  expect(patches).toEqual([{ history_movies_enabled: false }])
  await series.getByRole("button", { name: "Skjul" }).click()
  await expect(series.getByText("Skjult")).toBeVisible()
  expect(patches).toEqual([{ history_movies_enabled: false }, { history_series_enabled: false }])
})
