(function (root) {
 'use strict';
 const REQUIRED=['Year','Event','ID','Categories','Enabled'];
 const FIELDS={year:'Year',title:'Event',imageUrl:'Image',id:'ID',categories:'Categories',difficulty:'Difficulty',coreEvent:'CoreEvent',location:'Location',dateDisplay:'DateDisplay',datePrecision:'DatePrecision',description:'Description',significance:'Significance',hint:'Hint',sourceUrl:'SourceURL',imageAlt:'ImageAlt',imageCredit:'ImageCredit',imageLicence:'ImageLicence',imageSourceUrl:'ImageSourceURL',bslVideoUrl:'BSLVideoURL',relatedCards:'RelatedCards',contentWarning:'ContentWarning',reviewStatus:'ReviewStatus',lastVerified:'LastVerified',enabled:'Enabled',imageRightsStatus:'ImageRightsStatus',reviewNotes:'ReviewNotes'};
 const IMAGE_APPROVED=new Set(['approved','verified','licensed','public domain','public-domain','cc0','cc-by','cc-by-sa']);
 const CONFIG=Object.freeze({usePlaceholderImages:true});
 const text=v=>String(v??'').trim();
 function parseCSV(input){
  const s=String(input??'');const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<s.length;i++){
   const c=s[i];
   if(quoted){if(c==='"'&&s[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c;continue}
   if(c==='"'&&cell===''){quoted=true;continue}
   if(c===','){row.push(cell);cell='';continue}
   if(c==='\r'||c==='\n'){row.push(cell);rows.push(row);row=[];cell='';if(c==='\r'&&s[i+1]==='\n')i++;continue}
   cell+=c;
  }
  if(quoted)throw new Error('CSV contains an unterminated quoted field.');
  if(cell!==''||row.length){row.push(cell);rows.push(row)}
  while(rows.length&&rows[rows.length-1].every(v=>v===''))rows.pop();
  if(!rows.length)return {headers:[],records:[]};
  const headers=rows.shift().map((h,i)=>i===0?h.replace(/^\uFEFF/,'').trim():h.trim());
  if(new Set(headers).size!==headers.length)throw new Error('CSV contains duplicate column headings.');
  const records=rows.filter(r=>!(r.length===1&&r[0]==='')).map((r,n)=>{if(r.length!==headers.length)throw new Error(`CSV row ${n+2} has ${r.length} cells; expected ${headers.length}.`);return Object.fromEntries(headers.map((h,i)=>[h,r[i]]))});
  return {headers,records};
 }
 function safeUrl(value){if(!text(value))return '';try{const u=new URL(text(value));return ['https:','http:'].includes(u.protocol)?u.href:''}catch{return ''}}
 function normalizeRecord(r){
  const year=Number(text(r.Year)),validYear=!!text(r.Year)&&Number.isFinite(year)&&Number.isInteger(year),id=text(r.ID),title=text(r.Event),enabled=/^(true|1|yes)$/i.test(text(r.Enabled));
  const categories=text(r.Categories).split(';').map(text).filter(Boolean);
  const reviewStatus=text(r.ReviewStatus),imageRightsStatus=text(r.ImageRightsStatus);
  const valid=validYear&&!!id&&!!title&&categories.length>0;
  return {id,year,title,categories:[...new Set(categories)],difficulty:Number.isFinite(Number(r.Difficulty))&&text(r.Difficulty)?Number(r.Difficulty):null,coreEvent:/^(true|1|yes)$/i.test(text(r.CoreEvent)),location:text(r.Location).split(';').map(text).filter(Boolean),dateDisplay:text(r.DateDisplay),datePrecision:text(r.DatePrecision),description:text(r.Description),significance:text(r.Significance),hint:text(r.Hint),sourceUrl:safeUrl(r.SourceURL),imageUrl:safeUrl(r.Image),imageAlt:text(r.ImageAlt),imageCredit:text(r.ImageCredit),imageLicence:text(r.ImageLicence),imageSourceUrl:safeUrl(r.ImageSourceURL),bslVideoUrl:safeUrl(r.BSLVideoURL),relatedCards:text(r.RelatedCards).split(';').map(text).filter(Boolean),contentWarning:text(r.ContentWarning),reviewStatus,lastVerified:text(r.LastVerified),enabled,reviewNotes:text(r.ReviewNotes),imageRightsStatus,valid,gameplayEligible:enabled&&valid,imageEligible:!!safeUrl(r.Image)&&IMAGE_APPROVED.has(imageRightsStatus.toLowerCase())};
 }
 function loadCSV(input){const {headers,records}=parseCSV(input);const missing=REQUIRED.filter(h=>!headers.includes(h));if(missing.length)throw new Error(`CSV is missing required columns: ${missing.join(', ')}.`);const cards=records.map(normalizeRecord),seen=new Set(),errors=[];for(const c of cards){if(!c.valid)errors.push(`Card ${c.id||'(missing ID)'} has invalid required data.`);if(!c.id||seen.has(c.id)){c.valid=false;c.gameplayEligible=false;errors.push(`Duplicate or missing card ID: ${c.id||'(missing ID)'}.`)}seen.add(c.id)}const categories=[...new Set(cards.flatMap(c=>c.categories))].sort((a,b)=>a.localeCompare(b,'en-GB'));return {headers,cards,errors,categories,eligible:cards.filter(c=>c.gameplayEligible),drafts:cards.filter(c=>c.enabled&&!c.gameplayEligible)}}
 function filterCategories(cards,selected){const set=new Set(selected||[]);return cards.filter(c=>!set.size||c.categories.some(x=>set.has(x)))}
 function uniqueDeck(cards){const seen=new Set();return cards.filter(c=>!seen.has(c.id)&&seen.add(c.id))}
 root.BSLHistoryData={FIELDS,CONFIG,parseCSV,loadCSV,normalizeRecord,filterCategories,uniqueDeck};
 root.BSLHistoryConfig=CONFIG;
})(window);
