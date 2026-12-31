const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const root=path.resolve(__dirname,'..');

(async()=>{
 const server=http.createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.csv':'text/csv'}[path.extname(file)]||'application/octet-stream'));res.end(data);});
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://**/*',route=>route.abort());
  await page.goto(`${origin}/index.html`);
  await page.click('#study-practice');
  await page.check('input[name="practice-question-style"][value="self-rate"]');
  const first=await page.locator('.tile').getAttribute('data-entry-id');
  await page.click('#study-dictionary');
  await page.click('#study-practice');
  assert.equal(await page.locator('.tile').getAttribute('data-entry-id'),first,'returning to Practice keeps the current card');
  await page.click('.answer-button');
  await page.getByRole('button',{name:'Almost',exact:true}).click();
  const second=await page.locator('.tile').getAttribute('data-entry-id');
  assert.notEqual(second,first,'rating advances to the next card');
  await page.click('#study-dictionary');
  await page.click('#study-practice');
  assert.equal(await page.locator('.tile').getAttribute('data-entry-id'),second,'returning to Practice keeps the current position');
  assert.match(await page.locator('#practice-position').innerText(),/^Card 2 of/);
  assert.deepEqual(errors,[]);
  console.log('PASS: switching from Practice to Dictionary and back keeps the same card and progress.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
