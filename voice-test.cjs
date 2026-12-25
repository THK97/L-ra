const { chromium } = require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const page=await browser.newPage();
 page.on('console',m=>{if(m.type()==='error')console.log(m.text())});
 page.on('requestfailed',r=>console.log('FAIL',r.url(),r.failure()));
 await page.goto('http://127.0.0.1:8000/');
 const result=await page.evaluate(()=>new Promise((resolve,reject)=>{
  const w=new Worker('./voice-worker.js');
  let n=0;
  w.onmessage=e=>{if(e.data.error)return reject(Error(e.data.error));
    const {pcm,rate}=e.data;let max=0;for(let i=0;i<pcm.length;i++)max=Math.max(max,Math.abs(pcm[i]));
    if(rate<16000||pcm.length<4000||!Number.isFinite(max)||max<.001) return reject(Error('Silent or invalid speech'));
    if(++n===1)w.postMessage({id:2,text:'Jag heter Alma och jag talar svenska.',pace:.8});else {w.terminate();resolve({samples:pcm.length,rate,peak:max})}};
  w.onerror=e=>reject(Error(e.message));w.postMessage({id:1,text:'Hej! Tack så mycket.',pace:1});
  setTimeout(()=>reject(Error('Speech test timed out')),150000);
 }));
 console.log('Verified synthesis',result);await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
