const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const root=path.resolve(__dirname,'..');

(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.csv':'text/csv'}[path.extname(file)]||'application/octet-stream'));res.end(data);});
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${origin}/history.html`);
  await page.locator('[data-mode="daily"]').click();
  await page.waitForSelector('#confirm-placement');
  const dailyCorrectPosition=await page.evaluate(()=>{
   const title=document.querySelector('.timeline-candidate .history-card h3').textContent;
   const cards=window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards;
   const year=Number(cards.find(card=>card.title===title).year);
   const years=[...document.querySelectorAll('.timeline-movable > li .timeline-year')].map(node=>Number(node.textContent));
   const position=years.findIndex(existing=>existing>year);
   return position<0?years.length:position;
  });
  for(let i=0;i<dailyCorrectPosition;i++)await page.locator('[data-move="1"]').click();
  await page.locator('#confirm-placement').click();
  assert.equal(await page.locator('.timeline-heading').innerText().then(text=>text.includes('null')),false,'the completed timeline heading does not append a missing progress element');
  await page.locator('#next-card').click();
  assert.match(await page.locator('.timeline-heading').innerText(),/Placement 2 of 5/i,'Daily Challenge advances to its second of five cards');
  assert.deepEqual(errors,[]);
  await page.locator('#leave-game').click();
  await page.locator('[data-mode="custom"]').click();
  await page.locator('[data-quick-theme="education-activism"]').click();
  await page.waitForSelector('#confirm-placement');

  const correctPosition=await page.evaluate(()=>{
   const title=document.querySelector('.timeline-candidate .history-card h3').textContent;
   const cards=window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards;
   const year=Number(cards.find(card=>card.title===title).year);
   const years=[...document.querySelectorAll('.timeline-movable > li .timeline-year')].map(node=>Number(node.textContent));
   const position=years.findIndex(existing=>existing>year);
   return position<0?years.length:position;
  });
  const wrongPosition=correctPosition===0?1:0;
  if(wrongPosition===1)await page.locator('[data-move="1"]').click();
  await page.locator('#confirm-placement').click();
  assert.equal(await page.locator('#confirm-placement').isDisabled(),true,'Confirm placement is disabled after a wrong placement');
  assert.equal(await page.locator('.attempt-history li').count(),1,'the wrong-position message appears once');
  await page.locator('#confirm-placement').evaluate(button=>button.click());
  assert.equal(await page.locator('.attempt-history li').count(),1,'a disabled repeat confirmation does not duplicate the message');
  const move=wrongPosition===0?'1':'-1';
  await page.locator(`[data-move="${move}"]`).click();
  assert.equal(await page.locator('#confirm-placement').isEnabled(),true,'moving the candidate enables confirmation again');
  assert.equal(await page.locator('.attempt-history li').count(),1,'the original wrong-position message remains visible once');
  assert.deepEqual(errors,[]);
  console.log('PASS: wrong placement cannot be confirmed again until the card moves.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
