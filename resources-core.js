'use strict';
(function(){
 const icons={dictionaries:'📖',courses:'🌱',practice:'🎯','learn-bsl':'🤟','everyday-bsl':'💬',watch:'🎬',community:'🧡'};
 function safeUrl(raw){try{const u=new URL(raw);return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}}
 function addText(parent,tag,className,value){const el=document.createElement(tag);if(className)el.className=className;el.textContent=value||'';parent.append(el);return el}
 function safeImage(raw){if(typeof raw!=='string')return '';if(/^images\/resources\/[a-z0-9_-]+\.(?:png|jpe?g|webp|gif)$/i.test(raw))return raw;try{const u=new URL(raw);return u.protocol==='https:'?u.href:''}catch{return ''}}
 function fallbackArtwork(art,resource,category,featured){art.replaceChildren();art.classList.remove('has-photo','has-logo');if(featured&&safeImage(resource.image)){art.classList.add('has-logo','featured-brand-fallback');const img=document.createElement('img');img.className='featured-brand-logo';img.src=safeImage(resource.image);img.alt=resource.imageAlt||resource.name;img.onerror=()=>{img.remove();fallbackArtwork(art,resource,category,false)};art.append(img);return}if(!featured&&safeImage(resource.image)){art.classList.add('has-logo');const img=document.createElement('img');img.className='resource-logo-image';img.src=safeImage(resource.image);img.alt=resource.imageAlt||resource.name;img.onerror=()=>{img.remove();addText(art,'span','resource-art-icon',category?.icon||icons[resource.category]||'✳')};art.append(img);return}addText(art,'span','resource-art-icon',category?.icon||icons[resource.category]||'✳');}
 function resourceCard(resource,category,featured){
  const card=document.createElement('article');card.className=featured?'resource-card featured-card':'resource-card';
  const art=document.createElement('div');art.className='resource-art '+(category?.id?'art-'+category.id:'');
  const source=featured?(resource.featuredImage||''):resource.image,alt=featured?resource.featuredImageAlt:resource.imageAlt,fit=featured?resource.featuredImageFit:resource.imageFit;
  if(source&&safeImage(source)){const img=document.createElement('img');img.className=featured?'featured-resource-image':'resource-logo-image';img.src=safeImage(source);img.alt=alt||resource.name;img.loading='lazy';img.style.objectFit=fit==='cover'?'cover':'contain';img.onerror=()=>{fallbackArtwork(art,resource,category,featured)};art.classList.add(featured?'has-photo':'has-logo');if(resource.category==='learn-bsl'||resource.category==='everyday-bsl')art.classList.add('profile-image');art.append(img)}
  else {art.setAttribute('aria-hidden','true');fallbackArtwork(art,resource,category,featured)}
  card.append(art);const body=document.createElement('div');body.className='resource-card-body';card.append(body);
  addText(body,'h3','',resource.name);addText(body,'p','resource-description',resource.description);
  const details=document.createElement('div');details.className='resource-meta';
  if(resource.pricing && resource.pricing!=='unknown'){const price=resource.pricing==='free'?'Free':resource.pricing==='freemium'?'Free + paid':resource.pricing==='paid'?'Paid':'Pricing varies';const badge=addText(details,'span','price-badge price-'+resource.pricing,price);badge.title=resource.pricingNote||price}
  if(resource.pricingNote && resource.pricing!=='unknown' && resource.pricing!=='free')addText(details,'span','pricing-note',resource.pricingNote);

  if(Array.isArray(resource.tags)&&resource.tags.length){const tagList=document.createElement('ul');tagList.className='resource-tags';tagList.setAttribute('aria-label','Tags');for(const tag of resource.tags)addText(tagList,'li','',tag);details.append(tagList)}
  if(details.childNodes.length)body.append(details);
  const links=document.createElement('div');links.className='resource-links';
  for(const item of resource.links||[]){const href=safeUrl(item.url);if(!href)continue;const a=addText(links,'a','resource-link',item.label||'Visit website');a.href=href;a.target='_blank';a.rel='noopener noreferrer';}
  if(links.childNodes.length)body.append(links);return card;
 }
 window.ResourceHub={safeUrl,safeImage,resourceCard};
})();
