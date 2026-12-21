const {chromium} = require('playwright-core');
const {buildSync} = require('esbuild');
const fs = require('node:fs');
(async()=>{
 const {default:c}=await import('@sparticuz/chromium');
 const b=await chromium.launch({executablePath:await c.executablePath(),args:[...c.args,'--enable-unsafe-swiftshader']});
 try {
 const p=await b.newPage();
 p.on('console', m=>console.log(m.text().slice(0,260)));
 p.on('pageerror',e=>console.log(e));
 await p.addScriptTag({content:buildSync({entryPoints:['src/poster.js'],bundle:true,write:false}).outputFiles[0].text});
 for(let i=0;i<4;i++){
   const webp=await p.evaluate(i=>window.getPoster(i),i);
   fs.writeFileSync('public/view-'+i+'.webp',Buffer.from(webp,'base64'));
 }
 } finally {await b.close()}
})();
