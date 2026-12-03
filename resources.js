'use strict';
const byId=id=>document.getElementById(id);
const track=byId('featured-track'),groups=byId('resource-groups'),filters=byId('category-filters');
let dataset=null,selectedCategory='';
const node=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el};
function ordered(list,key){return [...list].sort((a,b)=>(Number(a[key])||0)-(Number(b[key])||0))}
function renderFeatured(){
 track.replaceChildren();
 const ids=(dataset.featuredOrder||[]);const featured=ids.map(id=>dataset.resources.find(r=>r.id===id&&r.featured)).filter(Boolean);
 for(const resource of featured){const category=dataset.categories.find(c=>c.id===resource.category);track.append(ResourceHub.resourceCard(resource,category,true))}
}
const carouselBehavior=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
byId('featured-prev').addEventListener('click',()=>track.scrollBy({left:-track.clientWidth,behavior:carouselBehavior()}));
byId('featured-next').addEventListener('click',()=>track.scrollBy({left:track.clientWidth,behavior:carouselBehavior()}));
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
  const heading=node('div','resource-group-heading');heading.append(node('h3','',category.name));section.append(heading);
  const grid=node('div','resource-grid');for(const item of items)grid.append(ResourceHub.resourceCard(item,category,false));section.append(grid);groups.append(section);
 }
 byId('resource-count').textContent=shown===1?'1 resource':`${shown} resources`;
 byId('resources-empty').hidden=shown>0;
}
function render(){
 for(const category of ordered(dataset.categories,'sortOrder')){const b=node('button','category-filter');b.type='button';b.dataset.category=category.id;b.setAttribute('aria-pressed','false');b.textContent=category.name;b.addEventListener('click',()=>{selectedCategory=selectedCategory===category.id?'':category.id;updateFilterState();renderLibrary()});filters.append(b)}
 const all=node('button','category-filter active');all.type='button';all.dataset.category='';all.setAttribute('aria-pressed','true');all.textContent='All categories';all.addEventListener('click',()=>{selectedCategory='';updateFilterState();renderLibrary()});filters.prepend(all);
 renderFeatured();renderLibrary();byId('resources-main').setAttribute('aria-busy','false');
}
function updateFilterState(){for(const b of filters.querySelectorAll('button')){const active=(b.dataset.category||'')===selectedCategory;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))}}
byId('resource-search').addEventListener('input',renderLibrary);byId('free-only').addEventListener('change',renderLibrary);
try{if(!window.BSL_RESOURCES)throw new Error('Resource data could not be loaded.');dataset=window.BSL_RESOURCES;render()}catch{byId('resources-main').setAttribute('aria-busy','false');byId('resource-groups').append(node('p','resources-empty','The resource library could not be loaded. Please refresh the page later.'))}
