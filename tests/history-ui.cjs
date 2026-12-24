const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const http=require('node:http');
const {pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..');
const categoryThemes=['Technology','Activism','Education','Organisations','Rights','Language','People','Arts','Sport','Media','Community','Global'];
const historyCss=fs.readFileSync(path.join(root,'history.css'),'utf8');
for(const name of categoryThemes){const slug=name.toLowerCase().replace(/[^a-z0-9]+/g,'-');assert.match(historyCss,new RegExp(`\\.category-${slug}\\s*\\{`),`${name} has a local placeholder theme`)}
(async()=>{
 const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return}fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return}const ext=path.extname(file);res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.csv':'text/csv'}[ext]||'application/octet-stream'));res.end(data)})});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const localOrigin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[],originalImageRequests=[],externalRequests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',request=>{if(/original-image\.example/i.test(request.url()))originalImageRequests.push(request.url())});
  page.on('request',request=>{if(/^https?:/.test(request.url())&&new URL(request.url()).origin!==localOrigin)externalRequests.push(request.url())});
  await page.goto(`${localOrigin}/history.html`);
  await page.waitForFunction(()=>document.querySelector('#review-count')?.textContent.includes('92 cards in the provisional beta set; 92 available for gameplay'));
  assert.match(await page.locator('#history-readiness').textContent(),/92 cards available in this beta/);
  assert.match(await page.locator('#review-count').textContent(),/92 cards in the provisional beta set; 92 available for gameplay/);
  assert.equal(await page.evaluate(()=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.filter(card=>/Paddy Ladd/i.test(card.title)).length),1,'the source data contains one Paddy Ladd card');
  const generatedArtwork=await page.evaluate(()=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.map(card=>window.BSLHistoryIllustrations.render(card)));
  assert.equal(generatedArtwork.length,92,'all provisional cards receive generated artwork');
  assert.ok(generatedArtwork.every(art=>art.svg.includes('<svg')&&art.label.startsWith('Temporary illustration of ')),'every card receives an accessible local SVG illustration');
  assert.ok(new Set(generatedArtwork.map(art=>art.key)).size>=8,'card wording selects varied illustrative scenes');
  assert.ok(generatedArtwork.every(art=>!/<image\b|\b(?:href|src)=|url\s*\(/i.test(art.svg)),'generated artwork contains no external image references');
  assert.equal(await page.locator('#review-cards li').count(),0,'the beta does not show a review-pending card list');
  assert.equal(await page.locator('.beta-pill').textContent(),'Beta');
  assert.equal(await page.locator('.beta-notice').textContent(),'Deaf History Challenge is currently in beta. Historical content is undergoing review, and card illustrations are temporary.');
  assert.equal(await page.locator('.beta-notice').count(),1);
  assert.equal(await page.locator('img[src^="http"]').count(),0,'the beta does not load remote images');
  assert.deepEqual(originalImageRequests,[]);
  assert.deepEqual(externalRequests,[],'the History page makes no external network requests');
  assert.equal(await page.locator('[data-mode="guess"]').isEnabled(),true);
  await page.getByRole('button',{name:'Set up game'}).first().click();
  assert.match(await page.locator('#category-count').innerText(),/92 eligible year-precision cards/);
  assert.equal(await page.locator('#start-game').isEnabled(),true);
  await page.selectOption('#history-count','5');
  await page.click('#start-game');
  assert.equal(await page.locator('#game-content .history-card img').count(),0,'actual card images remain absent from beta gameplay');
  const expectedTheme=await page.evaluate(()=>{const title=document.querySelector('.history-card h3').textContent;const card=window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(item=>item.title===title);return `category-${card.categories[0].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}`});
  assert.equal(await page.locator('#game-content .history-placeholder').count(),1);
  assert.equal(await page.locator('#game-content .card-illustration').count(),1,'each gameplay card displays its generated vector illustration');
  assert.equal(await page.locator('#game-content .history-placeholder').evaluate((node,theme)=>node.classList.contains(theme),expectedTheme),true,'actual card uses its first category as the placeholder theme');
  assert.equal(await page.locator('#game-content .history-placeholder').evaluate(node=>getComputedStyle(node).aspectRatio),'3 / 2','category illustrations use a consistent 3:2 ratio');
  assert.equal(await page.locator('#game-content .history-card .card-date').count(),0,'actual card year remains hidden before reveal');
  assert.deepEqual(externalRequests,[],'actual beta gameplay makes no external network requests');
  await page.click('#leave-game');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  for(const width of [320,390,768,1280]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`History overflow at ${width}px`)}
  await page.goto(`${localOrigin}/index.html`);
  assert.equal(await page.locator('.primary-nav a[href="history.html"]').count(),1,'Study Guide links to History');
  await page.goto(`${localOrigin}/resources.html`);
  assert.equal(await page.locator('.primary-nav a[href="history.html"]').count(),1,'Resources links to History');
  assert.deepEqual(errors,[]);

  // Exercise complete game flows with provisional records and original image URLs that must stay unused.
  const columns=['Year','Event','Image','ID','Categories','Difficulty','CoreEvent','Location','DateDisplay','DatePrecision','Description','Significance','Hint','SourceURL','ImageAlt','ImageCredit','ImageLicence','ImageSourceURL','BSLVideoURL','RelatedCards','ContentWarning','ReviewStatus','LastVerified','Enabled','ImageRightsStatus','ReviewNotes'];
  const rows=Array.from({length:12},(_,i)=>{const year=1800+i*10,firstHalf=i<6;return [String(year),`Synthetic card ${String(i+1).padStart(2,'0')}`,`https://original-image.example/${i+1}.jpg`,`T${String(i+1).padStart(2,'0')}`,firstHalf?'Language;People':'Technology',firstHalf?'1':'2','FALSE','',''+year,'Year','Synthetic test description.','Synthetic test significance.','Test hint.','','','','','','','','','Needs review','','TRUE','Unverified','']});
  const quote=value=>`"${String(value).replace(/"/g,'""')}"`;
  const syntheticCsv=[columns.join(','),...rows.map(row=>row.map(quote).join(','))].join('\r\n');
  const runtime=`window.BSL_HISTORY_CSV = ${JSON.stringify(syntheticCsv)};`;
  const gamePage=await browser.newPage({viewport:{width:390,height:844}}),gameErrors=[],gameImageRequests=[];
  gamePage.on('pageerror',e=>gameErrors.push(e.message));
  gamePage.on('request',request=>{if(/original-image\.example/i.test(request.url()))gameImageRequests.push(request.url())});
  await gamePage.route('**/data/history-cards.js',route=>route.fulfill({status:200,contentType:'text/javascript',body:runtime}));
  await gamePage.goto(`${localOrigin}/history.html?synthetic-test`);
  await gamePage.evaluate(()=>localStorage.clear());
  await gamePage.getByRole('button',{name:'Set up game'}).first().click();
  await gamePage.check('#category-options input[value="Language"]');
  await gamePage.check('#category-options input[value="Technology"]');
  assert.match(await gamePage.locator('#category-count').textContent(),/12 eligible year-precision cards/,'multiple selected categories use OR logic');
  await gamePage.uncheck('#category-options input[value="Technology"]');
  assert.match(await gamePage.locator('#category-count').textContent(),/6 eligible year-precision cards/);
  await gamePage.selectOption('#history-difficulty','2');
  assert.match(await gamePage.locator('#category-count').textContent(),/0 eligible year-precision cards/,'difficulty and category filters compose');
  await gamePage.check('#category-options input[value="Technology"]');
  assert.match(await gamePage.locator('#category-count').textContent(),/6 eligible year-precision cards/);
  await gamePage.click('#clear-categories');
  await gamePage.selectOption('#history-difficulty','');
  await gamePage.selectOption('#history-count','5');
  assert.match(await gamePage.locator('#category-count').textContent(),/12 eligible year-precision cards/);
  assert.equal(await gamePage.locator('#game-content .card-date').count(),0,'answer year stays hidden before submission');
  assert.equal(await gamePage.evaluate(()=>window.BSLHistoryConfig.usePlaceholderImages),true);
  await gamePage.click('#start-game');
  assert.equal(await gamePage.locator('#history-tag-setting').inputValue(),'hidden','tags default to hidden');
  assert.equal(await gamePage.locator('.history-card .history-tags').isVisible(),false,'card tags start hidden');
  await gamePage.selectOption('#history-tag-setting','shown');
  assert.equal(await gamePage.locator('.history-card .history-tags').isVisible(),true,'tags can be shown from the game settings');
  await gamePage.selectOption('#history-tag-setting','hidden');
  for(let i=0;i<5;i++){
   const title=await gamePage.locator('#game-content .history-card h3').textContent();
   const year=await gamePage.evaluate(title=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year,title);
   assert.equal(await gamePage.locator('#game-content .history-placeholder').count(),1,'a local category illustration is shown');
   assert.match(await gamePage.locator('#game-content .history-placeholder').getAttribute('aria-label'),/^Temporary /);
   assert.equal(await gamePage.locator('#game-content .history-card img').count(),0,'original historical URLs are not rendered');
   assert.equal(await gamePage.evaluate(()=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards[0].imageUrl),'https://original-image.example/1.jpg','the original URL stays in data for future review');
   await gamePage.fill('#guess-year',String(year+(i===0?1:0)));await gamePage.click('#guess-form button[type="submit"]');
   assert.equal(await gamePage.locator('#game-content .card-date').count(),1);
   assert.equal(await gamePage.locator('#game-content .history-card img').count(),0);
   assert.equal(await gamePage.locator('#game-content .history-placeholder').count(),1);
   assert.match(await gamePage.locator('#game-content .history-feedback').textContent(),i===0?/80 points/:/100 points/);
   await gamePage.click('#next-card');
  }
  assert.deepEqual(gameImageRequests,[],'beta gameplay does not request original external card images');
  assert.equal(await gamePage.locator('#history-results').isVisible(),true);
  assert.match(await gamePage.locator('#results-content').textContent(),/480 points.*4 exact guesses/);
  assert.equal(await gamePage.locator('#cards-played-heading').isVisible(),true);
  assert.equal(await gamePage.locator('#cards-played-heading + ol li').count(),5);
  assert.equal(await gamePage.locator('#review-missed').isVisible(),true,'partial year errors can be practised again');
  await gamePage.click('#review-missed');
  assert.equal(await gamePage.locator('#game-progress').textContent(),'Card 1 of 1');
  const missedTitle=await gamePage.locator('#game-content .history-card h3').textContent();
  const missedYear=await gamePage.evaluate(title=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year,missedTitle);
  await gamePage.fill('#guess-year',String(missedYear));await gamePage.click('#guess-form button[type="submit"]');await gamePage.click('#next-card');
  assert.equal(await gamePage.locator('#progress-summary').textContent().then(s=>s.includes('2 games completed')),true);

  async function dailyAttempt(correct){
   await gamePage.getByRole('button',{name:'Choose another challenge'}).click();
   await gamePage.locator('[data-mode="guess"]').click();
   await gamePage.click('#clear-categories');
   await gamePage.check('#category-options input[value="Language"]');
   await gamePage.selectOption('#history-difficulty','1');
   await gamePage.locator('[data-mode="daily"]').click();
   assert.match(await gamePage.locator('#setup-description').textContent(),/Europe\/London/);
   assert.match(await gamePage.locator('#category-count').textContent(),/6 eligible year-precision cards/,'Daily applies category and difficulty filters');
   await gamePage.click('#start-game');
   assert.equal(await gamePage.locator('#game-content .timeline-item').count(),1,'anchor is additional to five challenge cards');
   assert.equal(await gamePage.locator('#game-content .timeline-candidate').count(),1,'candidate card is embedded in the timeline');
   assert.equal(await gamePage.locator('#show-position-details').isChecked(),false,'candidate position details default to off');
   assert.equal(await gamePage.locator('.candidate-position').count(),0,'position text is absent by default');
   assert.equal(await gamePage.locator('#history-tag-setting').inputValue(),'hidden','tags return to hidden at the start of a game');
   const controlsAreAboveImage=await gamePage.locator('.timeline-candidate').evaluate(node=>!!(node.querySelector('.timeline-move-controls').compareDocumentPosition(node.querySelector('.history-image'))&Node.DOCUMENT_POSITION_FOLLOWING));
   assert.equal(controlsAreAboveImage,true,'movement buttons appear above the illustration');
   assert.match(await gamePage.locator('.timeline-move-controls').textContent(),/Move earlier.*Move later/,'movement controls use earlier and later wording');
   assert.equal(await gamePage.locator('#confirm-placement').isEnabled(),true,'confirmation is attached to the candidate card');
   await gamePage.check('#show-position-details');
   assert.match(await gamePage.locator('.candidate-position').textContent(),/^Candidate position 1 of 2: Place before /);
   await gamePage.uncheck('#show-position-details');
   assert.equal(await gamePage.locator('.candidate-position').count(),0,'turning details off removes the position text');
   await gamePage.check('#show-position-details');
   for(const width of [320,390,768,1280]){await gamePage.setViewportSize({width,height:844});assert.equal(await gamePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Daily timeline overflow at ${width}px`)}
   await gamePage.setViewportSize({width:390,height:844});
   const challengeOrder=[];
   for(let i=0;i<5;i++){
    const title=await gamePage.locator('#game-content .history-card h3').textContent();challengeOrder.push(title);
    const currentYear=await gamePage.evaluate(title=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year,title);
    const existing=await gamePage.locator('#game-content .timeline-item strong').allTextContents();
    const years=await Promise.all(existing.map(t=>gamePage.evaluate(title=>window.BSLHistoryData.loadCSV(window.BSL_HISTORY_CSV).cards.find(card=>card.title===title).year,t)));
    let correctPosition=years.findIndex(year=>year>currentYear);if(correctPosition<0)correctPosition=years.length;
    const chosen=correct?correctPosition:(correctPosition===0?1:0);
    for(let step=0;step<chosen;step++)await gamePage.locator('[data-move-candidate="1"]').click();
    assert.match(await gamePage.locator('.candidate-position').textContent(),new RegExp(`Candidate position ${chosen+1} of ${existing.length+1}`));
    await gamePage.click('#confirm-placement');
    assert.equal(await gamePage.locator('#game-content .timeline-candidate').count(),0,'the placed card replaces the candidate instead of staying alongside its reveal');
    assert.equal(await gamePage.locator('#game-content').evaluate((node,title)=>node.textContent.split(title).length-1,title),1,'the current Daily card appears only once after confirmation');
    if(correct){assert.equal(await gamePage.locator('#game-content .history-image').count(),0,'correct placements do not show the card image again separately');assert.equal(await gamePage.locator('.timeline-item-correct').count(),1,'the correctly placed event has a highlighted card');assert.equal(await gamePage.locator('.placement-correct-mark').textContent(),'✓','the correct card has a visible tick');assert.equal(await gamePage.locator('.timeline-completion-pair #next-card').textContent(),'Next Card','Next Card sits beside the confirmed card');assert.equal(await gamePage.locator('#game-content').evaluate(()=>document.activeElement.id),'next-card','keyboard focus moves to Next Card');for(const width of [320,390,768,1280]){await gamePage.setViewportSize({width,height:844});assert.equal(await gamePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Correct placement overflow at ${width}px`)}await gamePage.setViewportSize({width:390,height:844})}else{assert.equal(await gamePage.locator('#game-content .history-image').count(),1,'incorrect placements still reveal their card illustration')}
    await gamePage.click('#next-card');
   }
   assert.equal(new Set(challengeOrder).size,challengeOrder.length,'the daily deck does not repeat a card title');
   assert.equal(await gamePage.locator('#results-content .timeline-item').count(),6);
   return challengeOrder;
  }
  const wrongOrder=await dailyAttempt(false);
  assert.equal(await gamePage.locator('#missed-cards-heading + ul li').count(),5);
  const date=await gamePage.evaluate(()=>window.BSLHistoryGame.getLondonDate());
  const firstOfficial=await gamePage.evaluate(date=>JSON.parse(localStorage.getItem('bslHistoryProgress')).dailyResults[date],date);
  assert.equal(firstOfficial.score,0,'first daily attempt is the official result');
  const correctOrder=await dailyAttempt(true);
  assert.deepEqual(correctOrder,wrongOrder,'the same user sees the same daily deck order');
  const stillOfficial=await gamePage.evaluate(date=>JSON.parse(localStorage.getItem('bslHistoryProgress')).dailyResults[date],date);
  assert.equal(stillOfficial.score,firstOfficial.score,'replay does not replace official daily result');

  await gamePage.getByRole('button',{name:'Choose another challenge'}).click();
  await gamePage.locator('[data-mode="solo"]').click();await gamePage.click('#clear-categories');await gamePage.selectOption('#history-difficulty','2');assert.match(await gamePage.locator('#category-count').textContent(),/6 eligible year-precision cards/,'Solo applies difficulty filtering');await gamePage.selectOption('#history-count','5');await gamePage.click('#start-game');
  assert.equal(await gamePage.locator('#game-content .timeline-item').count(),1,'Solo starts with one anchor');
  for(let i=0;i<5;i++){
   const eventCount=await gamePage.locator('.timeline-movable .timeline-item').count();for(let step=0;step<eventCount;step++)await gamePage.locator('[data-move-candidate="1"]').click();if(eventCount){await gamePage.locator('[data-move-candidate="-1"]').click();await gamePage.locator('[data-move-candidate="1"]').click()}await gamePage.click('#confirm-placement');await gamePage.click('#next-card');
  }
  assert.equal(await gamePage.locator('#results-content .timeline-item').count(),6,'Solo has five challenge cards plus its anchor');
  assert.deepEqual(gameErrors,[]);
  await gamePage.close();
  assert.deepEqual(gameImageRequests,[],'no original image request occurred in any mode');
  console.log('PASS: 92-card beta readiness, generated local card illustrations, no remote images, category OR and difficulty filters, complete Guess/Solo/Daily flows, scoring, deterministic filtered daily order, progress preservation, 320/390/768/1280px layout and no page errors.');
 } finally {await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
