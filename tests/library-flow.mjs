const {chromium}=await import(process.env.PLAYWRIGHT_CORE||"playwright-core");
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
const p=await browser.newPage({viewport:{width:320,height:740}}),errors=[]
p.setDefaultTimeout(5000)
p.on('pageerror',e=>errors.push(e.message))
p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
const url='http://localhost:5187/#/activity/'
const open=area=>p.goto(url+area)
const click=name=>p.getByRole('button',{name,exact:true}).click()
const back=()=>p.getByRole('link',{name:'이전 목록으로 돌아가기'}).click()
await open('mind');await click('글자 크기 아주 크게')
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await p.getByLabel('제목 검색').fill('없는 영상 제목');await p.getByText('조건에 맞는 콘텐츠가 없습니다.',{exact:false}).waitFor()
await click('전체 목록 보기');await p.getByLabel('영상 시청 시간').selectOption('short');await p.waitForFunction(()=>document.querySelectorAll('.libGrid article').length===1)
await p.locator('.libGrid article>button').click();await click('즐겨찾기')
await p.locator('.libGrid a').click();await click('재생')
await p.waitForFunction(()=>document.querySelector('video')?.currentTime>.15)
assert.equal(await p.locator('video').evaluate(v=>v.duration),24)
await p.waitForFunction(()=>document.querySelector('video').textTracks[0].activeCues?.length===1)
await click('전체화면 재생');await p.waitForFunction(()=>!!document.fullscreenElement);await p.evaluate(()=>document.exitFullscreen())
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
await back();assert.equal(await p.getByLabel('영상 시청 시간').inputValue(),'short');await p.reload()
await p.waitForFunction(()=>document.querySelectorAll('.libGrid article').length===1);await p.locator('.libGrid a').click();await back();await click('최근 이용 콘텐츠')
await p.waitForFunction(()=>document.querySelectorAll('.libGrid article').length===1)
await open('mind/breath');await click('호흡 시작');await p.waitForFunction(()=>document.querySelector('.libDetail').innerText.includes('1초 / 24초'));await click('중지')
const paused=await p.locator('.libDetail').innerText();await p.waitForTimeout(1100);assert.equal(await p.locator('.libDetail').innerText(),paused)
await click('이어서 시작');await click('종료');assert.match(await p.locator('.libDetail').innerText(),/0초 \/ 24초/)
await open('mind/gratitude');await p.locator('textarea').fill('함께 걸어서 좋았어요');await click('떠올리기 마치기');await p.getByText('함께 걸어서 좋았어요',{exact:true}).waitFor()
await p.reload();assert.equal(await p.locator('textarea').inputValue(),'')
for(const id of ['melody','rain']){await open('mind/'+id);await p.locator('audio').evaluate(a=>a.play());await p.waitForFunction(()=>document.querySelector('audio')?.currentTime>.1)}
await open('day');await p.getByLabel('카테고리',{exact:true}).selectOption('의자 체조');await p.waitForFunction(()=>document.querySelectorAll('.libGrid article').length===2)
await p.locator('.libGrid a[href*="chair-film"]').click();await p.getByText('영상 등록 예정 · 재생 파일과 자막을 준비하고 있습니다.').waitFor();assert.equal(await p.locator('video').count(),0)
await back();assert.equal(await p.getByLabel('카테고리',{exact:true}).inputValue(),'의자 체조')
await open('memory')
for(let i=0;i<5;i++){await p.locator('.libGrid img').nth(i).click();const q=await p.locator('.libNote [role=status]').innerText();await click('다른 대화 질문 보기');assert.notEqual(await p.locator('.libNote [role=status]').innerText(),q);await back()}
await open('mind');const help=p.getByRole('link',{name:/국가정신건강정보포털에서/});assert.equal(await help.getAttribute('target'),'_blank')
assert.equal(await help.getAttribute('href'),'https://www.mentalhealth.go.kr/portal/main/index.do')
assert.deepEqual(errors,[]);console.log('PASS 320px mobile, filters, saved/recent, video duration/play/fullscreen/captions, paused and ended timer, gratitude, both audio files, upcoming video, five picture conversations, help destination.')
}finally{await browser.close()}

