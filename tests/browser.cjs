const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

(async () => {
  const {default: binary} = await import('@sparticuz/chromium');
  const browser = await chromium.launch({
    executablePath: await binary.executablePath(),
    args: [...binary.args, '--disable-gpu'], headless: true
  });
  try {
    const page = await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}});
    const errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href);
    const click = s => page.locator(s).click();
    const label = s => page.locator(s).textContent();
    assert.equal(await page.locator('.product img').evaluate(el=>el.naturalWidth),1536);
    assert.equal(await label('#rate'),'72');
    if (process.env.RENDER === 'true') {
      const fs = require('node:fs');
      const asset = await page.evaluate(async base64 => {
        const el = new Image();
        el.src = 'data:image/png;base64,'+base64;
        await el.decode();
        const surface = document.createElement('canvas');
        surface.width = el.naturalWidth;
        surface.height = el.naturalHeight;
        surface.getContext('2d').drawImage(el,0,0);
        return surface.toDataURL('image/webp',.91);
      },fs.readFileSync('public/cardioguard.png').toString('base64'));
      assert.ok(asset.startsWith('data:image/webp;'));
      const webp = Buffer.from(asset.split(',')[1],'base64');
      console.log('Optimized product image', webp.length, 'bytes');
      fs.writeFileSync('public/cardioguard.webp',webp);
      const home = 'public/index.html';
      fs.writeFileSync(home,fs.readFileSync(home,'utf8').replace('src="cardioguard.png"','src="cardioguard.webp"'));
      await page.reload();
      assert.equal(await page.locator('.product img').evaluate(el=>el.naturalWidth),1536);
      await page.setViewportSize({width:1200,height:630});
      await page.screenshot({path:'public/preview.jpg',type:'jpeg',quality:88,timeout:30000});
    }
    // Review small, local-only UI proof sheets during this design pass.
    for (const [width,height] of [[1200,630],[390,875]]) {
      await page.setViewportSize({width,height});
      const jpg = width===1200 ? require('fs').readFileSync('public/preview.jpg') : await page.screenshot({type:'jpeg', quality:80, timeout:30000});
      const data = await page.evaluate(async ({img,width,height})=>{
        const el = new Image();
        el.src = 'data:image/jpeg;base64,'+img;
        await el.decode();
        const proof = document.createElement('canvas');
        proof.width = Math.floor(width*.57);
        proof.height = Math.floor(height*.57);
        const ctx = proof.getContext('2d');
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(el,0,0,proof.width,proof.height);
        return proof.toDataURL('image/jpeg',.56).split(',')[1];
      },{img:jpg.toString('base64'),width,height});
      const chunks=data.match(/.{1,2700}/g);
      chunks.forEach((part,i)=>console.log('PROOF '+width+' '+i+' '+chunks.length+' '+part));
    }
    for (const width of [1440,1024,768,390,320]) {
      await page.setViewportSize({width,height:880});
      for (const lang of ['en','az']) {
        assert.equal(await page.locator('html').getAttribute('lang'),lang);
        const layout = await page.evaluate(() => {
          const rect = s=>document.querySelector(s).getBoundingClientRect();
          return {
            overflow:document.documentElement.scrollWidth-innerWidth,
            overlap:rect('.actions').bottom>rect('.product').top && rect('.actions').left>=rect('.product').left,
            content:rect('.chart').width,
            navOK:rect('.brand').right<rect('.tools').left,
            buttons:rect('#csv').right<=innerWidth,
            shot:rect('.product').width
          };
        });
        console.log(width,lang,layout);
        assert.ok(layout.overflow <= 1 && !layout.overlap && layout.navOK && layout.buttons && layout.shot>250 && layout.content>215);
        await click('#language');
      }
    }
    await page.setViewportSize({width:390,height:844});
    await click('#menu');
    assert.ok(await page.isVisible('nav'));
    await click('#menu');
    await click('.pod button');
    assert.ok(await page.isVisible('#device'));
    await page.keyboard.press('Escape');
    assert.ok(!await page.isVisible('#device'));
    await click('.actions .blue');
    await page.waitForURL(/#lab$/);
    await click('.segments button:nth-child(2)');
    assert.equal(await label('#rate'),'118');
    await click('.segments button:nth-child(3)');
    assert.equal(await label('#rate'),'83');
    await click('#pause');
    assert.equal(await label('#pause span'),'Resume');
    await click('#speed');
    assert.equal(await label('#speed'),'0.5×');
    const drawn = await page.locator('canvas').evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(v=>v>0));
    assert.ok(drawn);
    const download = async selector => {
      const [file] = await Promise.all([page.waitForEvent('download'),click(selector)]);
      assert.equal(await file.failure(),null);
      return file.suggestedFilename();
    };
    assert.equal(await download('#csv'),'cardioguard-synthetic-change.csv');
    await click('#language');
    assert.ok((await label('#result')).includes('bildiriş'));
    await click('#open');
    await page.selectOption('#clarity','partial');
    await page.fill('#reply','Test');
    assert.equal(await download('form [type=submit]'),'cardioguard-feedback.txt');
    assert.ok(await page.isVisible('#saved'));
    await click('#close');
    assert.deepEqual(errors,[]);
    console.log('PASS Chromium layout, menu, hotspots, navigation, scenarios, canvas, language, exports and dialog');
    // Check only the project's own public endpoint, before replacing the current release.
    const remote = page;
    await remote.setViewportSize({width:1366,height:768});
    try {
      const live = await remote.goto('https://cardioguard-aussa7.onrender.com/', {waitUntil:'load',timeout:14000});
      const ready = await remote.evaluate(() => ({
        title: document.title,
        strap: document.querySelector('.product img')?.naturalWidth,
        rate: document.querySelector('#rate')?.textContent,
        width: document.querySelector('canvas')?.width,
      }));
      console.log('Published page preflight', live.status(), ready);
      if (live.ok() && ready.strap === 1536) {
        await remote.locator('.segments button').last().click({timeout:5000});
        console.log('Live signal change reading',await remote.locator('#rate').textContent());
      }
    } catch (e) {
      console.warn('No previous release to check or endpoint unavailable', e.message.slice(0,120));
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
