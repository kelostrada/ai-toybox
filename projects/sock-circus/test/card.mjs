// The gallery gets the game's actual canvas. No overlaid controls or retouching.
import {writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {play,dir} from './stage.mjs'
await play({width:840,height:480},async page=>{
  await page.waitForTimeout(500)
  const data=await page.locator('#ring').evaluate(canvas=>canvas.toDataURL('image/webp',.94))
  if(!data.startsWith('data:image/webp;')) throw Error('WebP required')
  await writeFile(resolve(dir,'../toybox/sock-circus.webp'),Buffer.from(data.split(',')[1],'base64'))
},{locale:'en-GB'})
