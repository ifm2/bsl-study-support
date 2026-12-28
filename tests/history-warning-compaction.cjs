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
  const page=await browser.newPage(),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(`${origin}/history.html`);
  await page.waitForFunction(()=>Boolean(window.BSLHistoryGame?.compactPlacementAttempts));
  const result=await page.evaluate(()=>{
   const compact=window.BSLHistoryGame.compactPlacementAttempts;
   let after=[];
   after=compact(after,'Not after 2022');
   after=compact(after,'Not between 2021 and 2022');
   const first=[...after];
   after=compact(after,'Not between 2011 and 2021');
   let before=[];
   before=compact(before,'Not before 1880');
   before=compact(before,'Not between 1880 and 1890');
   let repeated=[];
   repeated=compact(repeated,'Not after 2022');
   repeated=compact(repeated,'Not after 2021');
   return {first,after,before,repeated};
  });
  assert.deepEqual(result.first,['Not after 2021']);
  assert.deepEqual(result.after,['Not after 2011']);
  assert.deepEqual(result.before,['Not before 1890']);
  assert.deepEqual(result.repeated,['Not after 2021']);
  assert.deepEqual(errors,[]);
  console.log('PASS: adjacent placement warnings collapse to the tighter boundary.');
 }finally{await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
