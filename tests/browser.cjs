const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');

(async () => {
  const {default: binary} = await import('@sparticuz/chromium');
  const browser = await chromium.launch({
    executablePath: await binary.executablePath(),
    args: binary.args, headless: true
  });
  try {
    const page = await browser.newPage({acceptDownloads:true,viewport:{width:1440,height:900}});
    const errors = [];
    page.setDefaultTimeout(5500);
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve('public/index.html')).href);
    const click = s => page.locator(s).click();
    const label = s => page.locator(s).textContent();
    assert.equal(await page.locator('.product img').evaluate(el=>el.naturalWidth),1536);
    assert.equal(await label('#rate'),'72');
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
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
