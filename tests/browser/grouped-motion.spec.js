import { test, expect } from '@playwright/test'

test('grouped lanterns release actual shells and reattach without stale targets', async ({page})=>{
  await page.goto('/#skills')
  const skills=page.locator('#skills')
  await skills.getByRole('button',{name:'Lanterns',exact:true}).click()
  const lanterns=skills.locator('.skill-lantern')
  await expect(lanterns.first().locator('canvas')).toHaveAttribute('data-painted','true')
  for(const label of [/Minecraft Server/,/Rewind/,/Newton/]){
    await skills.getByRole('combobox').click()
    await page.getByRole('option',{name:label}).click()
    await expect(skills.locator('[data-catching]')).toHaveCount(1)
    await expect(skills.locator('[data-flight]').first()).toBeAttached()
    await expect(skills.locator('[data-catching],[data-flight]')).toHaveCount(0)
  }
  await skills.getByRole('button',{name:'List',exact:true}).click()
  await expect(skills.locator('[inert] canvas[data-flight]').first()).toBeAttached()
  await skills.getByRole('button',{name:'Lanterns',exact:true}).click()
  await expect(skills.locator('[data-phase=lift]')).toHaveCount(1)
  await expect(skills.locator('[data-phase=lift],[data-flight]')).toHaveCount(0)
  await expect(lanterns.first()).toBeVisible()
})

test('only incoming project evidence remains active during a paired fold', async ({page})=>{
  await page.goto('/#skills')
  const skills=page.locator('#skills')
  for(const name of ['Java','Python','React']){
    await skills.getByRole('button',{name,exact:true}).click()
    if(name!=='Java'){
      await expect(skills.locator('[data-phase=exit] aside[inert]')).toHaveCount(1)
      await expect(skills.locator('#skill-evidence strong')).toHaveText(name)
    }
    await expect(skills.locator('[data-phase=exit]')).toHaveCount(0)
  }
})
