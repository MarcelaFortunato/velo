import { Page, expect } from '@playwright/test'

export function createConfiguratorActions(page: Page) {
  return {
    async open(): Promise<void> {
      await page.goto('/configure')
    },

    async selectColor(name: string): Promise<void> {
      await page.getByRole('button', { name }).click()
    },

    async selectWheels(name: string | RegExp): Promise<void> {
      await page.getByRole('button', { name }).click()
    },

    async expectPrice(price: string): Promise<void> {
      const priceElement = page.getByTestId('total-price')
      await expect(priceElement).toBeVisible()
      await expect(priceElement).toHaveText(price)
    },

    async expectCarImageSrc(src: string): Promise<void> {
      const carImage = page.locator('img[alt^="Velô Sprint"]')
      await expect(carImage).toHaveAttribute('src', src)
    },

    async toggleOptional(name: string): Promise<void> {
      await page.getByText(name, { exact: true }).click()
    },

    async expectOptionalChecked(name: string, checked: boolean): Promise<void> {
      const checkbox = page.getByRole('checkbox', { name: new RegExp(name) })
      if (checked) {
        await expect(checkbox).toBeChecked()
      } else {
        await expect(checkbox).not.toBeChecked()
      }
    },

    async goToCheckout(): Promise<void> {
      await page.getByRole('button', { name: 'Monte o Seu' }).click()
    },
  }
}
