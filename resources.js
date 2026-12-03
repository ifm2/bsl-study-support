'use strict';
const byId=id=>document.getElementById(id);
const track=byId('featured-track'),groups=byId('resource-groups'),filters=byId('category-filters');
let dataset=null,selectedCategory='',activePage=0;
const node=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el};
function setTextWithBreaks(target,value){target.replaceChildren(...String(value||'').split('\n').flatMap((line,i)=>{const out=[];if(i)out.push(document.createElement('br'));out.push(document.createTextNode(line));return out}))}
function ordered(list,key){return [...list].sort((a,b)=>(Number(a[key])||0)-(Number(b[key])||0))}
function renderFeatured(){
 const ids=(dataset.featuredOrder||[]);const featured=ids.map(id=>dataset.resources.find(r=>r.id===id&&r.featured)).filter(Boolean);
 for(const resource of featured){const category=dataset.categories.find(c=>c.id===resource.category);track.append(ResourceHub.resourceCard(resource,category,true))}
 const dots=byId('featured-dots');const cardWidth=track.firstElementChild?.getBoundingClientRect().width||0;const visible=Math.max(1,Math.floor((track.clientWidth+16)/(cardWidth+16||1)));let pages=Math.max(1,Math.ceil(featured.length/visible));
 const makeDots=()=>{dots.replaceChildren();for(let i=0;i<pages;i++){const b=node('button','carousel-dot');b.type='button';b.setAttribute('aria-label',`Show featured resources ${i*visible+1} to ${Math.min((i+1)*visible,featured.length)}`);b.setAttribute('aria-current',i===activePage?'true':'false');b.addEventListener('click',()=>{activePage=i;track.scrollTo({left:i*track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});updateDots()});dots.append(b)}};
 const updateDots=()=>{const max=Math.max(0,track.scrollWidth-track.clientWidth);activePage=max?Math.min(pages-1,Math.round(track.scrollLeft/max*(pages-1))):0;[...dots.children].forEach((b,i)=>b.setAttribute('aria-current',i===activePage?'true':'false'))};
 makeDots();track.addEventListener('scroll',updateDots,{passive:true});
 byId('featured-prev').addEventListener('click',()=>track.scrollBy({left:-track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
 byId('featured-next').addEventListener('click',()=>track.scrollBy({left:track.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
 const resize=new ResizeObserver(()=>{activePage=0;track.scrollTo({left:0});const width=track.firstElementChild?.getBoundingClientRect().width||0;const count=Math.max(1,Math.floor((track.clientWidth+16)/(width+16||1)));const newPages=Math.max(1,Math.ceil(featured.length/count));pages=newPages;if(newPages!==dots.children.length){const newVisible=count;dots.replaceChildren();for(let i=0;i<newPages;i++){const b=node('button','carousel-dot');b.type='button';b.setAttribute('aria-label',`Show featured resources ${i*newVisible+1} to ${Math.min((i+1)*newVisible,featured.length)}`);b.setAttribute('aria-current',i?'false':'true');b.addEventListener('click',()=>track.scrollTo({left:i*track.clientWidth,behavior:'smooth'}));dots.append(b)}}});resize.observe(track);
}
function matches(resource,category,query,freeOnly){
 if(selectedCategory&&resource.category!==selectedCategory)return false;
 if(freeOnly&&resource.pricing!=='free')return false;
 if(!query)return true;
 const haystack=[resource.name,resource.description,resource.bestFor,category?.name,category?.description,...(resource.tags||[])].join(' ').toLocaleLowerCase();return haystack.includes(query);
}
function renderLibrary(){
 const query=byId('resource-search').value.trim().toLocaleLowerCase(),free=byId('free-only').checked;groups.replaceChildren();let shown=0;
 for(const category of ordered(dataset.categories,'sortOrder')){
  if(selectedCategory&&selectedCategory!==category.id)continue;
  const items=ordered(dataset.resources.filter(r=>r.category===category.id&&matches(r,category,query,free)),'sortOrder');if(!items.length)continue;shown+=items.length;
  const section=node('section','resource-group');section.id='resource-category-'+category.id;
  const heading=node('div','resource-group-heading');heading.append(node('span','category-icon',category.icon||'✳'),node('div','', ''));heading.lastElementChild.append(node('h3','',category.name),node('p','',category.description));section.append(heading);
  const grid=node('div','resource-grid');for(const item of items)grid.append(ResourceHub.resourceCard(item,category,false));section.append(grid);groups.append(section);
 }
 byId('resource-count').textContent=shown===1?'1 resource':`${shown} resources`;
 byId('resources-empty').hidden=shown>0;
}
function render(){
 byId('resources-title').textContent=dataset.page.title;byId('resources-subtitle').textContent=dataset.page.subtitle;
 setTextWithBreaks(byId('resources-introduction'),dataset.page.introduction);byId('featured-heading').textContent=dataset.page.featuredHeading;
 byId('guidance-title').textContent=dataset.page.guidanceTitle;setTextWithBreaks(byId('learner-guidance'),dataset.page.guidance);
 for(const category of ordered(dataset.categories,'sortOrder')){const b=node('button','category-filter');b.type='button';b.dataset.category=category.id;b.setAttribute('aria-pressed','false');b.append(node('span','',category.icon||'✳'),document.createTextNode(' '+category.name));b.addEventListener('click',()=>{selectedCategory=selectedCategory===category.id?'':category.id;updateFilterState();renderLibrary()});filters.append(b)}
 const all=node('button','category-filter active');all.type='button';all.dataset.category='';all.setAttribute('aria-pressed','true');all.textContent='All resources';all.addEventListener('click',()=>{selectedCategory='';updateFilterState();renderLibrary()});filters.prepend(all);
 renderFeatured();renderLibrary();byId('resources-main').setAttribute('aria-busy','false');
}
function updateFilterState(){for(const b of filters.querySelectorAll('button')){const active=(b.dataset.category||'')===selectedCategory;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}}
byId('resource-search').addEventListener('input',renderLibrary);byId('free-only').addEventListener('change',renderLibrary);
try{if(!window.BSL_RESOURCES)throw new Error('Resource data could not be loaded.');dataset=window.BSL_RESOURCES;render()}catch{byId('resources-main').setAttribute('aria-busy','false');byId('resource-groups').append(node('p','resources-empty','The resource library could not be loaded. Please refresh the page later.'))}
