// Exercise the standalone renderer without mounting it in the production theme.
export async function mountContours(page, detail = false) {
  await page.evaluate(async detail => {
    const { mount } = await import('/tests/browser/mount-contours.jsx')
    mount(detail)
  }, detail)
  await page.locator('.contour-background[data-contour-ready=true]').nth(detail ? 1 : 0).waitFor({ state: 'attached' })
}
