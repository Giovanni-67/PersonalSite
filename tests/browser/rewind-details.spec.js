import { test, expect } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

for (const { width, height } of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`Rewind describes capture, validation and actual replay verdicts (${width}px)`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/#project/rewind')
    const dialog = page.getByRole('dialog', { name: 'Rewind' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('In Progress', {exact: true})).toBeInViewport()
    await expect(dialog.locator('.study-title > h2 + .study-context')).toHaveText('In Progress')
    const tabs = dialog.getByRole('navigation', { name: 'Project sections' })
    await expect(dialog.getByRole('link', { name: 'Source Code' })).toHaveAttribute('href', 'https://github.com/Giovanni-67/Rewind')
    await expect(dialog.getByText('Privacy-First Bug Reproduction & Regression Testing')).toBeVisible()
    await expect(dialog.locator('.work-stack')).toContainText('DOM Event APIs')
    await page.screenshot({path: test.info().outputPath('overview.png')})
    await tabs.getByRole('button', {name: 'Layers'}).click()
    await expect(dialog.getByRole('heading', {name: 'Inside The Project'})).toBeInViewport()
    await expect(dialog.getByRole('button', {name: 'Inspect Consent-Gated Recorder'})).toBeVisible()
    await expect(dialog.getByRole('button', {name: 'Inspect Evidence & Plan Validation'})).toBeVisible()
    await expect(dialog.getByRole('button', {name: 'Inspect Verified Browser Replay'})).toBeVisible()
    await page.screenshot({path: test.info().outputPath('layers.png')})
    const select = dialog.getByLabel('Choose A Checkout Variant')
    for (const [variant, verdict] of [
      ['Broken checkout', 'REPRODUCED'],
      ['Fixed checkout', 'NOT_REPRODUCED'],
      ['Unrelated failure', 'DIFFERENT_FAILURE'],
    ]) {
      await select.selectOption({label: variant})
      await dialog.getByRole('button', {name: 'Trace Replay'}).click()
      await expect(dialog.getByRole('list', {name: 'Example data flow'}).locator('li').last().locator('b')).toHaveText(verdict)
    }
    await dialog.getByRole('heading', {name: 'Verified Replay Illustration'}).scrollIntoViewIfNeeded()
    await page.screenshot({path: test.info().outputPath('replay.png')})
    await tabs.getByRole('button', {name: 'Project Details'}).click()
    await expect(dialog.getByRole('heading', {name: 'Project Details'})).toBeInViewport()
    await expect(dialog.getByText(/The next architecture pairs rrweb/)).toContainText('planned integrations, not features of the current runner')
    await expect(dialog.getByText(/Developed a consent-gated browser recorder/)).toBeVisible()
    await page.screenshot({path: test.info().outputPath('details.png')})
    const more = dialog.getByText(/The next architecture pairs rrweb/)
    await more.scrollIntoViewIfNeeded()
    await page.screenshot({path: test.info().outputPath('details-end.png')})
    expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBeTruthy()
    await dialog.getByRole('button', {name: 'Back To Projects'}).click()
    await expect(dialog).toHaveCount(0)
  })
}