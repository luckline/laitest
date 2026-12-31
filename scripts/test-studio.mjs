// Run with STUDIO_BASE_URL pointing to a static server at the repo root or the deployed site.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';

const base = new URL(process.env.STUDIO_BASE_URL || 'http://127.0.0.1:8193/');
const local = ['localhost','127.0.0.1'].includes(base.hostname);

test('responsive site navigation, filters and previews', async t=>{
  const browser=await chromium.launch({executablePath:process.env.JOBS_BROWSER_PATH});
  try{
    for(const width of [320,390,768,820,1024,1440]){
      await t.test(String(width)+'px',async()=>{
        const mobile=width<=820;
        const page=await browser.newPage({
          viewport:{width,height:860},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'
        });
        page.setDefaultTimeout(6000);
        const errors=[];
        page.on('pageerror',e=>errors.push(e.message));
        const click=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
        const fit=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'page wider than screen');
        await page.goto(base.href,{waitUntil:'domcontentloaded',timeout:20000});
        await page.waitForSelector('.filter');
        await fit();
        await page.waitForFunction(()=>[...document.querySelectorAll('.intro img,.product-art')].every(img=>img.naturalWidth>0));
        assert.equal(await page.locator('a[href*="snowline"]').count(),0);
        assert.equal(await page.locator('.product:visible').count(),6);
        assert.equal(await page.isVisible('.unified-nav nav'),!mobile);
        assert.equal(await page.isVisible('.nav-mobile-toggle'),mobile);
        if(mobile){
          await click('.nav-mobile-toggle');
          assert.ok(await page.isVisible('.unified-nav nav'));
          await page.keyboard.press('Escape');
          assert.equal(await page.locator('.nav-mobile-toggle').getAttribute('aria-expanded'),'false');
          await click('.nav-mobile-toggle');
        }
        await click('.unified-nav a[href="#projects"]');
        if(mobile)assert.ok(!await page.isVisible('.unified-nav nav'));
        await click('.filter [data-kind="求职"]');
        assert.equal(await page.locator('.product:visible').count(),1);
        assert.equal(await page.locator('#careers a').last().getAttribute('href'),'/jobs?category=teacher');
        await click('.filter [data-kind=""]');
        for(const item of ['mingtest','timelens','sanxing-qr']){
          await click(item==='sanxing-qr'?'a[href="#sanxing-qr"]':'[data-preview="'+item+'"]');
          await page.waitForSelector('dialog[open]');
          await page.waitForFunction(()=>document.querySelector('dialog figure:not([hidden]) img')?.naturalWidth>0);
          assert.equal(await page.locator('dialog figure:visible').getAttribute('data-screen'),item);
          await click('.dialog-head button');
          assert.equal(await page.isVisible('dialog'),false);
        }
        await click('#method details:last-child summary');
        assert.ok(await page.isVisible('#method details:last-child p'));
        await fit();
        assert.equal(await page.locator('#contactForm [required]').count(),4);
        if(width===390||width===820||width===1440){
          const dest=new URL(local?'/app.html':'/mingtest',base);
          await page.goto(dest.href,{waitUntil:'domcontentloaded',timeout:20000});
          await page.waitForSelector('#aiPrompt');
          if(mobile)await click('.nav-mobile-toggle');
          await click('[data-workspace-mode=execution]');
          await page.waitForSelector('#executionWorkspace');
          if(mobile)assert.ok(!await page.isVisible('.unified-nav nav'));
          await fit();
        }
        assert.deepEqual(errors,[]);
        await page.close();
      });
    }
  } finally {await browser.close()}
});
