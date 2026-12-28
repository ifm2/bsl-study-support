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
  const page=await browser.newPage({viewport:{width:390,height:844},acceptDownloads:true}),errors=[],remote=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{if(/^https?:/.test(request.url())&&new URL(request.url()).origin!==origin)remote.push(request.url());});
  await page.goto(`${origin}/history.html`);
  await page.waitForFunction(()=>document.querySelector('#review-count')?.textContent.includes('92 cards in the provisional beta set; 92 available for gameplay'));
  assert.equal(await page.locator('#history-readiness').count(),0,'the separate card-count notice is removed');
  assert.match(await page.locator('#beta-notice').textContent(),/Currently 92 cards are available/);
  assert.equal(await page.locator('[data-mode]').count(),2);

  async function currentCorrectPosition(){
   return page.evaluate(()=>{
    const title=document.querySelector('.timeline-candidate .history-card h3').textContent;
    const cards=window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards;
    const year=cards.find(card=>card.title===title).year;
    const years=[...document.querySelectorAll('.timeline-movable > li .timeline-year')].map(node=>Number(node.textContent));
    let position=years.findIndex(existing=>existing>year);if(position<0)position=years.length;
    return {position,length:years.length,title,year};
   });
  }
  async function moveTo(position){
   const start=page.locator('[data-move="start"]');if(await start.isEnabled())await start.click();
   for(let i=0;i<position;i++)await page.locator('[data-move="1"]').click();
  }
  async function finishPlacement({wrong=0,skip=false}={}){
   const correct=await currentCorrectPosition();
   assert.equal(await page.locator('.timeline-move-controls button').count(),4);
   assert.deepEqual(await page.locator('.timeline-move-controls button').allTextContents(),['<<','<','>','>>']);
   await page.locator('[data-move="end"]').click();assert.equal(await page.locator('[data-move="end"]').isDisabled(),true,'>> moves directly to the end');await page.locator('[data-move="start"]').click();assert.equal(await page.locator('[data-move="start"]').isDisabled(),true,'<< moves directly to the start');
   assert.equal(await page.locator('.timeline-candidate .card-date').count(),0,'the year is hidden before placement is resolved');
   if(wrong||skip){
    const wrongPosition=correct.position===0?1:0;
    for(let attempt=0;attempt<wrong;attempt++){
     await moveTo(wrongPosition);await page.click('#confirm-placement');
     assert.match(await page.locator('#game-feedback').textContent(),/Incorrect placement/);
     assert.equal(await page.locator('#skip-placement').isVisible(),true);
     assert.equal(await page.locator('.timeline-candidate .history-card-incorrect').count(),1,'the wrong card has a red outline');assert.equal(await page.locator('.history-card-incorrect').evaluate(node=>getComputedStyle(node).borderTopColor),'rgb(191, 52, 56)');assert.equal(await page.locator('.attempt-state-marker').textContent(),'✕');assert.equal(await page.locator('.attempt-history li').count(),attempt+1);assert.match(await page.locator('.attempt-history').textContent(),/Not (before|after|between) \d+/);
     assert.equal(await page.locator('.timeline-candidate .card-date').count(),0,'an incorrect attempt does not reveal a hint or year');
     assert.equal(await page.locator('#next-card').count(),0,'an incorrect attempt leaves the card active');if(attempt===0){const endpoint=await page.locator('[data-move="end"]').isEnabled()?'end':'start';await page.locator(`[data-move="${endpoint}"]`).click();assert.equal(await page.locator('.history-card-back-in-play').count(),1,'moving the card returns it to blue in-play state');assert.equal(await page.locator('.history-card-back-in-play').evaluate(node=>getComputedStyle(node).borderTopColor),'rgb(40, 123, 181)');assert.equal(await page.locator('.attempt-history li').count(),attempt+1,'the incorrect attempt remains visible after moving');}
    }
    if(skip){await page.click('#skip-placement');assert.equal(await page.locator('.timeline-item-skipped .timeline-year').count(),1);assert.equal(await page.locator('.timeline-item-skipped .timeline-year').evaluate(node=>node.compareDocumentPosition(node.closest('article').querySelector('strong'))&Node.DOCUMENT_POSITION_FOLLOWING?true:false),true,'the revealed year is above the title');await page.click('#next-card');return;}
   }
   await moveTo(correct.position);await page.click('#confirm-placement');
   assert.equal(await page.locator('.timeline-completion-pair .attempt-history').count(),0,'attempt reminder disappears after a correct placement');
   assert.equal(await page.locator('.timeline-item-correct .timeline-year').count(),1);
   assert.equal(await page.locator('.timeline-completion-pair .history-image').count(),0);
   await page.click('#next-card');
  }

  await page.locator('[data-mode="custom"]').click();
  assert.equal(await page.locator('#quick-card-count').inputValue(),'6');
  assert.equal(await page.locator('#quick-hard-mode').isChecked(),false);
  assert.equal(await page.locator('#quick-year-start-value').textContent(),'1900');assert.equal(await page.locator('#quick-year-end-value').textContent(),'2023');
  assert.equal(await page.locator('#quick-theme-group').count(),0);assert.deepEqual(await page.locator('[data-quick-theme]').allTextContents(),['Education and Activism','Sports and People','Language and Rights','Technology and Education','Arts and Media','Community and Organisations']);
  assert.doesNotMatch(await page.locator('#quick-launch-heading').locator('..').textContent(),/Start with six cards by default/);
  assert.ok((await page.locator('#quick-hard-mode').locator('..').textContent()).includes('Hard Mode (Must enter exact year)'));
  const rangeExpected=await page.evaluate(()=>window.BSLHistoryGame.yearPrecisionCards(window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).eligible).filter(card=>Number(card.year)>=1900).length);await page.locator('#history-year-start').evaluate(node=>{node.value='1900';node.dispatchEvent(new Event('input',{bubbles:true}));});assert.equal(await page.locator('#history-year-start-value').textContent(),'1900');assert.match(await page.locator('#category-count').textContent(),new RegExp(`${rangeExpected} eligible year-precision cards`));await page.locator('#quick-year-start').evaluate(node=>{node.value='2000';node.dispatchEvent(new Event('input',{bubbles:true}));});assert.equal(await page.locator('#quick-year-start-value').textContent(),'2000');assert.equal(await page.locator('#quick-year-range-fill').evaluate(node=>getComputedStyle(node).width!=='0px'),true);await page.locator('#quick-year-start').evaluate(node=>{node.value='1900';node.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('#history-year-start').evaluate(node=>{node.value=node.min;node.dispatchEvent(new Event('input',{bubbles:true}));});
  await page.locator('[data-quick-theme="education-activism"]').click();
  assert.equal(await page.locator('#display-settings-toggle').isVisible(),true,'Custom display settings are available from the cog');assert.equal(await page.locator('#game-display-settings').isVisible(),false,'Custom display settings start tucked away');await page.click('#display-settings-toggle');assert.equal(await page.locator('#game-display-settings').isVisible(),true);await page.click('#display-settings-toggle');assert.equal(await page.locator('#game-display-settings').isVisible(),false);
  assert.equal(await page.locator('#game-progress').textContent(),'Placement 1 of 5');assert.equal(await page.locator('.timeline-heading').textContent(),'Timeline (Past -> Present)Placement 1 of 5','placement count sits beside the timeline title');const quickYear=await page.evaluate(()=>{const title=document.querySelector('.timeline-candidate .history-card h3').textContent;return window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year;});assert.ok(quickYear>=1900,'Quick Launch defaults to the 1900s and 2000s');
  for(let i=0;i<5;i++)await finishPlacement({wrong:i===0?2:0});
  assert.match(await page.locator('#results-content').textContent(),/4\.6 of 5 placement points/,'each incorrect try reduces the eventual score');

  await page.click('#new-game');await page.locator('[data-mode="custom"]').click();await page.check('#quick-hard-mode');await page.locator('[data-quick-theme="sports-people"]').click();
  assert.match(await page.locator('#game-progress').textContent(),/Card 1 of 6/);
  const exactYear=await page.evaluate(()=>{const title=document.querySelector('.history-card h3').textContent;return window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year;});
  await page.fill('#guess-year',String(exactYear+1));await page.click('#guess-form button[type="submit"]');assert.equal(await page.locator('.history-card .card-date').count(),1);assert.equal(await page.locator('.history-card .card-date').evaluate(node=>node.compareDocumentPosition(node.closest('article').querySelector('h3'))&Node.DOCUMENT_POSITION_FOLLOWING?true:false),true,'revealed exact years sit above the title');for(let i=1;i<6;i++){await page.click('#next-card');const year=await page.evaluate(()=>{const title=document.querySelector('.history-card h3').textContent;return window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year;});await page.fill('#guess-year',String(year));await page.click('#guess-form button[type="submit"]');}await page.click('#next-card');assert.equal(await page.locator('#history-results').isVisible(),true);

  await page.click('#new-game');await page.locator('[data-mode="daily"]').click();await page.click('#start-daily');assert.equal(await page.locator('#display-settings-toggle').isVisible(),true);assert.equal(await page.locator('#game-display-settings').isVisible(),false);await page.click('#display-settings-toggle');assert.equal(await page.locator('#game-display-settings').isVisible(),true);await page.click('#display-settings-toggle');assert.equal(await page.locator('#game-display-settings').isVisible(),false);
  for(let i=0;i<5;i++){assert.equal(await page.locator('#game-content > h3').textContent(),'Timeline (Past -> Present)');await finishPlacement({wrong:i===0?2:i===1?1:0,skip:i===1});}
  assert.equal(await page.locator('#share-daily-score').isVisible(),true);
  assert.match(await page.locator('#results-content').textContent(),/3\.6 of 5 placement points/);
  assert.match(await page.locator('#daily-summary').textContent(),/3\.6 \/ 5 today/);
  await page.click('#share-daily-score');assert.equal(await page.locator('#daily-share-options').isVisible(),true);assert.match(await page.locator('#daily-share-preview').textContent(),/Score board:/);const whatsappUrl=new URL(await page.locator('#share-whatsapp').getAttribute('href'));assert.equal(whatsappUrl.origin,'https://wa.me');assert.match(whatsappUrl.searchParams.get('text'),/Score board:/);assert.match(await page.locator('#daily-share-options').textContent(),/upload it from that app/);
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__clipboardText=text;}}}));await page.click('#copy-daily-score');assert.match(await page.evaluate(()=>window.__clipboardText),/Deaf History Challenge/);
  await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__sharedData=data;}}));await page.click('#share-native-action');assert.match(await page.evaluate(()=>window.__sharedData.text),/Score board:/);
  const storyDownload=page.waitForEvent('download');await page.click('#download-share-story');const storyFile=await storyDownload;assert.equal(storyFile.suggestedFilename(),'deaf-history-daily-score.png');
  assert.deepEqual(remote,[]);
  for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`horizontal overflow at ${width}px`);}
  assert.deepEqual(errors,[]);
  console.log('PASS: dual date ranges, visible retry feedback, score sharing, fixed Daily, Custom Hard mode and responsive layout.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
