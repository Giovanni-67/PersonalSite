import { expect } from '@playwright/test'

export async function navigate(page, name) {
  if (page.viewportSize().width >= 1200) {
    await page.getByRole('radio', { name, exact: true }).click()
  } else if (page.viewportSize().width <= 720) {
    await page.getByRole('button', { name: 'Navigation menu' }).click()
    await page.getByRole('link', { name, exact: true }).click()
  } else {
    await page.getByRole('combobox', { name: 'Navigate to section' }).click()
    await page.getByRole('listbox').getByRole('option', { name, exact: true }).click()
  }
}

export async function chooseProject(page, index) {
  await page.getByRole('combobox', { name: 'Select a project' }).click()
  const options = page.getByRole('listbox').getByRole('option')
  await expect(options).toHaveCount(6)
  const option = options.nth(index)
  const title = await option.innerText()
  await option.click()
  return title
}
