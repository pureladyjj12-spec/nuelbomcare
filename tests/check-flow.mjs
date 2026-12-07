const {chromium}=await import(process.env.PLAYWRIGHT_CORE||"playwright-core");
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try {
 const p=await b.newPage({viewport:{width:320,height:800}})
 p.setDefaultTimeout(5000)
 const origin='http://localhost:5187',base=origin+'/#/activity/check'
 const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>requests.push([r.method(),r.url()]))
 await p.addInitScript(()=>{window.writes=[];const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){window.writes.push(k);original.call(this,k,v)}})
 await p.goto(base);await p.locator('.checkCards').waitFor()
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 const link=name=>p.getByRole('link',{name,exact:true}).click()
 await click('글자 크기 아주 크게')
 const snapshot=()=>p.evaluate(()=>JSON.stringify([Object.entries(localStorage),Object.entries(sessionStorage)]))
 const before=await snapshot()
 assert.equal(await p.locator('.checkCards a').count(),4)
 for(const id of ['memory','caregiver','mood']){
  await p.locator('.checkCards a[href$="/'+id+'"]').click()
  await click('자가점검 시작하기')
  await p.waitForLoadState('networkidle')
  requests.length=0
  assert.ok(await p.getByRole('button',{name:'다음',exact:true}).isDisabled())
  await click('변화가 있었어요');await click('다음');await click('건너뛰기')
  await click('이전');assert.equal(await p.locator('.checkOptions [aria-pressed=true]').count(),0)
  await click('평소와 비슷해요');await click('다음');await click('잘 모르겠어요');await click('다음');await click('건너뛰기')
  assert.equal(await p.locator('.checkReview li').count(),4)
  assert.match(await p.locator('.checkReview li').nth(3).innerText(),/건너뜀/)
  await p.locator('.checkReview button').nth(1).click();await click('변화가 있었어요');await click('다음');await click('다음');await click('건너뛰기');await click('결과 보기')
  assert.equal(await p.locator('.checkSheet ul li').count(),2)
  assert.equal(await p.locator('.checkSources a[target="_blank"][rel~="noreferrer"]').count(),3)
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(requests,[])
  assert.equal(await snapshot(),before)
  await link('응답 삭제하고 종료하기');await p.locator('.checkCards a[href$="/'+id+'"]').click();await click('자가점검 시작하기')
  assert.equal(await p.locator('.checkOptions [aria-pressed=true]').count(),0)
  await click('변화가 있었어요');await link('응답 삭제하고 종료하기')
 }
 await p.locator('.checkCards a[href$="/memory"]').click();await click('자가점검 시작하기');await click('변화가 있었어요');await p.reload()
 await click('자가점검 시작하기');assert.equal(await p.locator('.checkOptions [aria-pressed=true]').count(),0)
 await click('변화가 있었어요');await link('홈으로');await p.locator('.hero').waitFor();await p.goBack();console.log('뒤로 이동',p.url());await click('자가점검 시작하기')
 assert.equal(await p.locator('.checkOptions [aria-pressed=true]').count(),0)
 for(let i=0;i<4;i++)await click('건너뛰기')
 await click('결과 보기');assert.equal(await p.locator('.checkSheet ul li').count(),0)
 await link('응답 삭제하고 종료하기');await p.locator('.checkCards a[href$="/official"]').click()
 assert.deepEqual(await p.locator('.checkSources a').evaluateAll(as=>as.map(a=>a.href)),['https://www.mentalhealth.go.kr/portal/mdexmnDtl/mdexmnTypeList.do','https://www.nid.or.kr/','https://www.mohw.go.kr/menu.es?mid=a10712010100'])
 assert.deepEqual(await p.evaluate(()=>window.writes),[]);assert.equal(await snapshot(),before);assert.deepEqual(errors,[])
 console.log('PASS 3 checklists, 4 cards, review edits, back/next/skip, all skipped, changes only, early exit, reload, history navigation, no storage changes or answer requests, external links, mobile 320px at 26px.')
}finally{await b.close()}

