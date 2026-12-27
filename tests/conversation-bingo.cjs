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
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(file)]||'application/octet-stream'));res.end(data);});
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${origin}/conversation.html`);
  await page.waitForFunction(()=>document.querySelectorAll('.bingo-tile').length===25);
  const cards=await page.locator('.bingo-tile').evaluateAll(tiles=>tiles.map(tile=>({
   label:tile.querySelector('.bingo-cell-front .bingo-card-text')?.textContent,
   emoji:tile.querySelector('.bingo-cell-front .bingo-card-emoji')?.textContent,
   backEmoji:tile.querySelector('.bingo-cell-back .bingo-card-emoji')?.textContent
  })));
  assert.equal(cards.length,25,'completed Level 1 has a 5×5 board');
  assert.ok(cards.every(card=>card.label&&card.emoji&&card.backEmoji===card.emoji),'each card has an emoji on both sides');
  assert.ok(cards.some(card=>card.label==='Explain a Sign'&&card.emoji==='💡'));
  assert.ok(cards.some(card=>card.label==='NMF (Non Manual Feature)'&&card.emoji==='😐'));
  assert.ok(cards.some(card=>card.label==='Use Placement'&&card.emoji==='👉'));
  assert.ok(cards.some(card=>card.label==='Classifier (shape / size with hands)'&&card.emoji==='🖐️'));
  assert.ok(cards.some(card=>card.label==='Fingerspelling (Names)'&&card.emoji==='🔤'));
  assert.ok(cards.some(card=>card.label==='Holidays'&&card.emoji==='🏖️'));
  assert.ok(cards.some(card=>card.label==='Hobbies'&&card.emoji==='⚽'));
  assert.ok(cards.some(card=>card.label==='Home'&&card.emoji==='🏠'));
  assert.ok(cards.every(card=>card.label!=='Rooms at Home'&&card.label!=='Use of Placement'));
  assert.ok(cards.every(card=>card.label!=='New Vocab (learn a new sign)'&&card.label!=='Non-manual Feature'));
  for(const width of [320,390,640,768,1280]){
   await page.setViewportSize({width,height:844});
   const layout=await page.locator('.question-tile').evaluate(tile=>{
    const outer=tile.getBoundingClientRect();
    const buttons=[...tile.querySelectorAll('.question-word-button')].map(button=>{const rect=button.getBoundingClientRect();return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom};});
    const sameRowHeights=[...document.querySelectorAll('.bingo-tile')].map(item=>item.getBoundingClientRect()).filter(rect=>Math.abs(rect.top-outer.top)<1).map(rect=>rect.height);
    return {outer:{left:outer.left,right:outer.right,top:outer.top,bottom:outer.bottom,height:outer.height},buttons,sameRowHeights,scrollWidth:document.documentElement.scrollWidth};
   });
   assert.equal(layout.buttons.length,7,`all question words are available at ${width}px`);
   assert.ok(layout.buttons.every(button=>button.left>=layout.outer.left&&button.right<=layout.outer.right&&button.top>=layout.outer.top&&button.bottom<=layout.outer.bottom),`question controls remain inside the compact card at ${width}px`);
   assert.ok(layout.sameRowHeights.every(height=>Math.abs(height-layout.outer.height)<1),`neighbor cards stretch to the question card's row height at ${width}px`);
   assert.ok(layout.scrollWidth<=width,`no page overflow at ${width}px`);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: renamed Conversation cards and emoji coverage on both card faces.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
