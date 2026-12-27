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
  const missedTitle=await page.locator('.timeline-candidate .history-card h3').textContent();
  const firstCorrectPosition=await page.evaluate(()=>{
   const title=document.querySelector('.timeline-candidate .history-card h3').textContent;
   const card=window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(item=>item.title===title);
   const years=[...document.querySelectorAll('.timeline-movable > li .timeline-year')].map(node=>Number(node.textContent));
   const position=years.findIndex(year=>year>Number(card.year));
   return position<0?years.length:position;
  });
  const wrongPosition=firstCorrectPosition===0?1:0;
  if(wrongPosition===1)await page.locator('[data-move="1"]').click();
  await page.locator('#confirm-placement').click();
  assert.equal(await page.locator('#skip-placement').isVisible(),true,'a wrong card can be skipped for practice');
  await page.locator('#skip-placement').click();
  await page.locator('#next-card').click();

  for(let cardIndex=1;cardIndex<5;cardIndex++){
   const position=await page.evaluate(()=>{
    const title=document.querySelector('.timeline-candidate .history-card h3').textContent;
    const card=window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(item=>item.title===title);
    const years=[...document.querySelectorAll('.timeline-movable > li .timeline-year')].map(node=>Number(node.textContent));
    const correct=years.findIndex(year=>year>Number(card.year));
    return correct<0?years.length:correct;
   });
   for(let step=0;step<position;step++)await page.locator('[data-move="1"]').click();
   await page.locator('#confirm-placement').click();
   await page.locator('#next-card').click();
  }

  assert.equal(await page.locator('#review-missed').isVisible(),true,'Daily Challenge results offer missed-card practice');
  await page.locator('#review-missed').click();
  assert.equal(await page.locator('#game-title').textContent(),'Custom Challenge','practice opens a custom challenge');
  assert.equal(await page.locator('#game-progress').textContent(),'Placement 1 of 5','practice has five placement cards plus the starting anchor');
  assert.equal(await page.locator('.timeline-candidate .history-card h3').textContent(),missedTitle,'the missed card is included first');
  assert.equal(await page.locator('#confirm-placement').count(),1,'practice uses Normal placement mode');
  assert.equal(await page.locator('#guess-form, #hard-year-form').count(),0,'practice does not ask for exact years');
  assert.deepEqual(errors,[]);
  console.log('PASS: missed Daily Challenge cards start a six-card total Normal custom game with filler cards.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
