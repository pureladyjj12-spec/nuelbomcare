const {chromium}=await import(process.env.PLAYWRIGHT_CORE||"playwright-core");
import assert from 'node:assert/strict'
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
try{
for(const ko of [false,true]){
 const p=await b.newPage()
 await p.addInitScript(k=>{
  window.samples=[];window.cancels=0
  const synth=Object.assign(new EventTarget(),{getVoices:()=>[{lang:k?'ko-KR':'en-US'}],speak:u=>window.samples.push(u.text),cancel:()=>window.cancels++})
  Object.defineProperty(window,'speechSynthesis',{value:synth})
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
 },ko)
 await p.goto('http://localhost:5187/#/activity/brain/market')
 const btn=n=>p.getByRole('button',{name:n,exact:true})
 if(ko){await btn('음성 켜기').click();await btn('놀이 시작').click()
 await btn('문제 다시 듣기').click();assert.ok(await p.evaluate(()=>window.samples.length>=3))
 await btn('음성 끄기').click();assert.equal(await btn('음성 켜기').getAttribute('aria-pressed'),'false');assert.ok(await p.evaluate(()=>window.cancels>0))
 }else{await btn('음성 켜기').waitFor();assert.ok(await btn('음성 켜기').isDisabled());await btn('놀이 시작').click();await p.locator('.board-market button').first().click();await btn('다음 문제').waitFor()}
 await p.close()
}
console.log('PASS: Korean voice on/off/replay API mock and no-Korean text-only fallback')
}finally{await b.close()}
