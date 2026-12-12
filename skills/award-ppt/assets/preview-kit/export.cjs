// Optional. Run with Node.js and Playwright installed: node export.cjs index.html frames
let chromium;
try { ({chromium}=require('playwright')); }
catch (error) {
  if(error.code!=='MODULE_NOT_FOUND') throw error;
  console.error('批量截图需要 Playwright 和 Chromium。请在能加载 playwright 的 Node.js 环境运行脚本，或设置 NODE_PATH 指向已有模块目录。直接打开 HTML 仍可预览。');
  process.exit(1);
}
const {pathToFileURL} = require('node:url');
const fs = require('node:fs/promises');
const path = require('node:path');

async function run(input='index.html',output='frames'){
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({deviceScaleFactor:1,serviceWorkers:'block'});
    await page.route(/^https?:/,r=>r.abort());
    await page.goto(pathToFileURL(path.resolve(input)).href);
    const layout=await page.evaluate(async()=>{
      window.preview.go(0);
      document.querySelector('#pk-exit').remove();
      document.querySelector('#pk').classList.add('zoom');
      return window.preview.manifest();
    });
    await page.setViewportSize({width:layout.width,height:layout.height});
    await fs.mkdir(output,{recursive:true});
    const pad=n=>String(n+1).padStart(2,'0');
    for(const [i,p] of layout.pages.entries()){
      for(const j of p.steps.keys()){
        await page.evaluate(async ([i,j])=>{
          window.preview.go(i,j);
          await window.preview.ready();
        },[i,j]);
        await page.locator('#pk-live .pk-art').screenshot({
          path:path.join(output,'page-'+pad(i)+'-step-'+pad(j)+'.png'),animations:'disabled'
        });
      }
    }
    await fs.writeFile(path.join(output,'layout.json'),JSON.stringify(layout,null,2));
  }finally{await browser.close()}
}
run(...process.argv.slice(2)).catch(err=>{console.error(err);process.exitCode=1});
