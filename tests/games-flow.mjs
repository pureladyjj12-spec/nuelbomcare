const {chromium}=await import(process.env.PLAYWRIGHT_CORE||"playwright-core");
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
 const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[]
 page.setDefaultTimeout(5000)
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 const click=name=>page.getByRole('button',{name,exact:true}).click()
 const goto=id=>page.goto('http://localhost:5187/#/activity/brain'+(id?'/'+id:''))
 await page.goto('http://localhost:5187/#/activity/records');await click('활동 기록 저장 꺼짐');await goto('');await page.locator('.libraryCard').first().waitFor()
 assert.equal(await page.locator('.libraryCard').count(),6)
 await page.getByRole('button',{name:'글자 크기 아주 크게'}).click()
 for(const id of ['pairs','odd','order','recall','market','vintage']){
  await page.locator('.libraryCard[href$="/'+id+'"]').click()
  assert.equal(await page.getByRole('button',{name:'쉬움',exact:true}).getAttribute('aria-pressed'),'true')
  const before=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('nb.entry.')).length);await click('연습하기');await click('힌트 보기');assert.ok(await page.locator('.hint').isVisible());await click('다시 시작하기');assert.equal(await page.locator('.hint').count(),0)
  if(id==='order'){for(const n of ['1','2','3'])await click(n);await click('결과 보기');await page.getByText('연습을 마쳤어요').waitFor();assert.equal(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('nb.entry.')).length),before)}
  await click('놀이 설명으로');await click('놀이 시작')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile '+id)
  if(id==='pairs'){
   const tiles=page.locator('.board-pairs button'),memory=new Map()
   for(let turn=0;turn<15;turn++){
    const hidden=await tiles.evaluateAll(nodes=>nodes.flatMap((n,i)=>n.classList.contains('covered')?[i]:[]))
    if(!hidden.length)break
    const known=hidden.find(i=>memory.has(i)&&hidden.some(j=>j!==i&&memory.get(j)===memory.get(i)))
    const first=known??hidden.find(i=>!memory.has(i))??hidden[0]
    await tiles.nth(first).click();memory.set(first,await tiles.nth(first).getAttribute('aria-label'))
    const second=hidden.find(i=>i!==first&&memory.get(i)===memory.get(first))??hidden.find(i=>i!==first&&!memory.has(i))??hidden.find(i=>i!==first)
    await tiles.nth(second).click();memory.set(second,await tiles.nth(second).getAttribute('aria-label'))
    if(await page.getByRole('button',{name:'결과 보기'}).count())break
    await click('다음 짝 찾기')
   }
  }else if(id==='order'){
   await click('2');for(const n of ['1','2','3','4'])await click(n)
  }else for(let round=0;round<2;round++){
   const tiles=page.locator('.board-'+id+' button')
   if(id==='recall'){
    const labels=await page.locator('.study>div').allTextContents()
    await click('기억했어요');await click('다시 보기');await click('기억했어요')
    for(const txt of labels)await click(txt.replace(/^.*?(?=[가-힣])/u,''))
    await click('답 확인 (2/2)')
   }else if(id==='odd'){
    const labels=(await tiles.evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label').split('번 ')[1])))
    await tiles.nth(labels.findIndex(v=>labels.filter(x=>x===v).length===1)).click()
   }else if(id==='vintage'){
    const src=await page.locator('.oldObject').getAttribute('src')
    await click(['연탄','주판','다이얼 전화기','절구','놋주전자','라디오'][+src.match(/(\d+)\.webp/)[1]])
   }else{
    const q=await page.locator('.gamePanel h2').innerText();const sum=[...q.matchAll(/([\d,]+)원/g)].reduce((a,m)=>a+Number(m[1].replaceAll(',','')),0)
    await click((q.includes('거스름돈')?10000-sum:sum).toLocaleString('ko-KR')+'원')
   }
   if(round===0)await click('다음 문제')
  }
  await click('결과 보기');await page.locator('.score').waitFor()
  assert.match(await page.locator('.score').innerText(),/소요 시간/)
  await page.getByText('다른 놀이 고르기',{exact:true}).click()
 }
 await page.reload()
 const records=await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('nb.entry.')).map(k=>JSON.parse(localStorage[k])))
 assert.equal(records.length,6);assert.ok(records.every(r=>r.kind==='game'))
 assert.equal(new Set(records.map(r=>r.game)).size,6)
 await goto('recall');await click('놀이 시작');await page.clock.install();await click('기억했어요');await click('다시 보기');await page.clock.fastForward(21000);assert.equal(await page.locator('.board-recall').count(),1)
 await goto('vintage');await page.setViewportSize({width:320,height:760});await click('어려움');await click('놀이 시작')
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 assert.deepEqual(errors,[]);console.log('PASS: six browser games, practice, restart, timer, replay, hints, score, local history, mobile width')
}finally{await browser.close()}


