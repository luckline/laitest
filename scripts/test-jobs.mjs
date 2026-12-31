// Run against a local static server or the deployed site with JOBS_BASE_URL.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { chromium } from 'playwright-core';

const read = async file => JSON.parse(await readFile(new URL('../'+file, import.meta.url),'utf8'));
const { roles, checked } = await read('jobs/roles.json');
const teachers = await read('jobs/teachers.json');
const base = process.env.JOBS_BASE_URL || 'http://127.0.0.1:8176';
const url = base + (base.startsWith('http://127.') ? '/jobs.html' : '/jobs');
const active = roles.filter(j => !j.pending && (!j.deadline || j.deadline >= checked));

test('jobs route, data and links are valid', async () => {
  const config=await read('vercel.json');
  assert.ok(config.rewrites.some(r=>r.source==='/jobs' && r.destination==='/jobs.html'));
  assert.ok(config.builds.some(r=>r.src==='jobs/**'));
  const records = [...roles,...teachers.roles];
  assert.equal(new Set(records.map(j=>j.id)).size,records.length);
  assert.ok(active.some(j=>j.city.includes('北京')));
  for(const j of roles) assert.ok(['国企','外企','事业单位'].includes(j.type));
  for(const j of teachers.roles){
    assert.match(j.id,/^tj-/);
    assert.match(j.type,/中职|高职|技工/);
    assert.ok(j.certificate && j.yearsLabel && j.date);
    assert.ok(j.fields.some(d=>['计算机','信息技术'].includes(d)));
  }
  for(const j of records){
    const checkDate=teachers.roles.includes(j)?teachers.checked:checked;
    assert.match(j.id,/^[a-z0-9-]+$/);
    for(const key of ['company','title','source','work','require','note','focus','degree','city']) assert.ok(j[key],j.id+' '+key);
    assert.ok(j.years===null || Number.isInteger(j.years));
    for(const link of [j.url, j.apply].filter(Boolean)) assert.equal(new URL(link).protocol,'https:');
    for(const date of [checkDate,j.date,j.deadline].filter(Boolean)) assert.equal(new Date(date).toISOString().slice(0,10),date);
    if(j.date) assert.ok(j.date<=checkDate);
  }
});

test('desktop and touch job flows', async t => {
  const browser=await chromium.launch({executablePath:process.env.JOBS_BROWSER_PATH});
  try {
    for(const width of [1360,390,320]){
      await t.test('viewport '+width,async()=>{
        const mobile=width<800;
        const p=await browser.newPage({viewport:{width,height:840},isMobile:mobile,hasTouch:mobile});
        const errors=[];
        p.on('pageerror',e=>errors.push(e.message));
        p.setDefaultTimeout(8500);
        await p.clock.setFixedTime(new Date(checked+'T12:00:00+08:00'));
        const click = selector => mobile ? p.locator(selector).tap() : p.locator(selector).click();
        const count = expected => p.locator('.job').count().then(n=>assert.equal(n,expected));
        await p.goto(url,{timeout:30000});
        await p.waitForSelector('.job');
        await count(active.length);
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        const rects=await p.locator('#fields button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width-n.scrollWidth));
        assert.ok(rects.every(d=>d>=-1),'direction text fits');
        await p.selectOption('#city','北京');
        await count(active.filter(j=>j.city.includes('北京')).length);
        await p.selectOption('#type','事业单位');
        await count(active.filter(j=>j.city.includes('北京')&&j.type==='事业单位').length);
        await click('.reset');
        await p.selectOption('#level','8');
        await count(active.filter(j=>j.years>=8).length);
        await click('.reset');
        await p.fill('#q','aPple Pay');
        await count(1);
        await click('[data-id="apple-pay"]');
        const detail=mobile?'#sheet':'#panel';
        assert.equal(await p.locator(detail+' .btn').getAttribute('href'),roles.find(j=>j.id==='apple-pay').url);
        await click(detail+' .save');
        await click(detail+' [data-sent]');
        if(mobile) await click('[data-action=close]');
        await p.reload({timeout:30000});
        await p.waitForSelector('.job');
        await click('nav [data-view="saved"]');
        await count(1);
        await click('nav [data-view="all"]');
        await click('.modes [data-mode="applied"]');
        await count(1);
        await click('.modes [data-mode="live"]');
        await click('[data-field="支付"]');
        await count(active.filter(j=>j.fields.includes('支付')).length);
        await click('[data-field="广告"]');
        await p.fill('#q','不存在的示例公司');
        await click('#empty [data-view="channels"]');
        const links=await p.locator('#query-links a').evaluateAll(els=>els.map(a=>decodeURIComponent(a.href)));
        assert.equal(links.length,3);
        assert.ok(links.every(h=>h.includes('广告')));
        await p.clock.setFixedTime(new Date(teachers.checked+'T12:00:00+08:00'));
        await click('nav [data-category=teacher]');
        await p.waitForSelector('[data-id="tj-haihe-computing"]');
        assert.equal(new URL(p.url()).searchParams.get('category'),'teacher');
        assert.equal(await p.locator('#saved-count').innerText(),'0');
        assert.match(await p.title(),/天津职校教师/);
        assert.equal(await p.locator('#order').inputValue(),'date');
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        assert.ok(await p.locator('nav > *').evaluateAll(els=>els.every(n=>n.scrollWidth<=n.offsetWidth+1)));
        const recent=teachers.roles.filter(j=>!j.pending&&(!j.deadline||j.deadline>=teachers.checked));
        await count(recent.length);
        await p.selectOption('#city','津南区');
        await count(1);
        await p.selectOption('#type','民办中职');
        await count(0);
        await click('.reset');
        await p.selectOption('#level','unknown');
        await count(recent.filter(j=>j.years===null).length);
        await click('[data-id=tj-huabei-computing]');
        assert.equal(await p.locator(detail+' .btn').getAttribute('href'),recent.find(j=>j.id==='tj-huabei-computing').url);
        assert.match(await p.locator(detail+' .job-note').innerText(),/教资/);
        assert.match(await p.locator(detail+' .warning').innerText(),/未列截止日/);
        await click(detail+' .save');
        await click(detail+' [data-sent]');
        if(mobile) await click('[data-action=close]');
        await p.reload({timeout:30000});
        await p.waitForSelector('.job');
        await click('nav [data-view=saved]');
        await count(1);
        assert.equal(await p.locator('.jobmain').getAttribute('data-id'),'tj-huabei-computing');
        await click('nav [data-view=all]');
        await click('.modes [data-mode=applied]');
        await count(1);
        await click('.modes [data-mode=pending]');
        await count(teachers.roles.filter(j=>j.pending).length);
        await click('.modes [data-mode=live]');
        await p.fill('#q','python');
        await count(1);
        await click('.reset');
        await click('[data-field="信息技术"]');
        await click('#empty [data-mode=archive]');
        await count(1);
        await click('[data-id=tj-music-it-26002203]');
        assert.match(await p.locator(detail+' .warning').innerText(),/已截止/);
        assert.equal(await p.locator(detail+' [data-sent]').count(),0);
        if(mobile) await click('[data-action=close]');
        await click('nav [data-view=channels]');
        const search=await p.locator('#query-links a').evaluateAll(els=>els.map(a=>decodeURIComponent(a.href)));
        assert.ok(search.length===3 && search.every(h=>h.includes('信息技术') && /天津|101030100/.test(h)));
        assert.ok(await p.locator('#sites .site').count()>=5);
        await p.goto(url+'?category=teacher&job=tj-haihe-computing',{timeout:30000});
        await p.waitForSelector(detail+' .job-note');
        assert.match(await p.locator(detail+' .copyline').innerText(),/3 年/);
        if(mobile) await click('[data-action=close]');
        await click('nav [data-category=qa]');
        await p.waitForSelector('[data-id=apple-pay]');
        await click('nav [data-view=saved]');
        await count(1);
        assert.equal(await p.locator('.jobmain').getAttribute('data-id'),'apple-pay');
        const timed=roles.find(j=>j.deadline&&!j.pending);
        if(timed){
          await p.clock.setFixedTime(new Date(timed.deadline+'T16:00:01Z'));
          await p.goto(url+'?job='+timed.id,{timeout:30000});
          await p.waitForSelector('[data-id="'+timed.id+'"]');
          assert.equal(await p.locator('.modes [data-mode=pending]').getAttribute('aria-pressed'),'true');
          assert.equal(await p.locator(detail+' [data-sent]').count(),0);
        }
        assert.deepEqual(errors,[]);
        await p.close();
      });
    }
  } finally { await browser.close(); }
});
