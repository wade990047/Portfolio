import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {files,inventory} from './media.mjs';
import {completionDate,categories} from '../src/lib/shared.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'_site-build');
const migration=process.argv.includes('--migration');
const baseline=migration?JSON.parse(fs.readFileSync(path.join(root,'tests/baseline.json'),'utf8')):null;
const original=fs.readFileSync(path.join(root,'assets/js/content.js'));
if(migration)assert.equal(crypto.createHash('sha256').update(original).digest('hex'),baseline.contentHash,'Original content changed during redesign');
const text=original.toString('utf8');const data=JSON.parse(text.slice(text.indexOf('{')).replace(/;\s*$/,''));
if(migration){assert.equal(data.works.length,26);assert.equal(data.partners.length,5);}
assert(data.works.length>0);assert.equal(new Set(data.works.map(w=>w.id)).size,data.works.length,'Duplicate work ID');
const sourceMedia=inventory(root);
if(migration)assert.deepEqual(sourceMedia,baseline.media,'Source media changed');
for(const [name,meta] of Object.entries(sourceMedia)){const published=fs.readFileSync(path.join(out,name));assert.equal(crypto.createHash('sha256').update(published).digest('hex'),meta.sha256,'Published media differs: '+name);}
assert(fs.existsSync(path.join(root,'.git')),'Repository metadata missing');
const outputFiles=files(out);
assert.deepEqual(outputFiles.filter(p=>!p.includes('/')&&p.endsWith('.html')),['index.html']);
assert(!outputFiles.some(p=>/(^|\/)(src|tests|maintenance|qa|node_modules|AGENTS\.md)(\/|$)/.test(p)||/\.(tsx?|astro|md|txt)$/.test(p)),'Maintenance/source leaked to output');
const htmlFiles=outputFiles.filter(p=>p.endsWith('.html'));
let links=0,renderedChecks=0;
const decode=s=>s.replaceAll('&amp;','&').replaceAll('&#39;',"'").replaceAll('&quot;','"').replaceAll('&lt;','<').replaceAll('&gt;','>');
for(const name of htmlFiles){
  const html=fs.readFileSync(path.join(out,name),'utf8');
  assert(html.includes('id="main"'));assert(html.includes('lang="zh-Hant"'));assert(html.includes('class="skip-link"'));assert.equal((html.match(/<h1\b/g)||[]).length,1,name+' h1');
  for(const m of html.matchAll(/(?:src|href|poster)="([^"#]+)"/g)){
    if(/^(data:|mailto:|https?:|tel:)/.test(m[1]))continue;
    const u=new URL(decode(m[1]),'https://wade990047.github.io/Portfolio/'+name);assert(u.pathname.startsWith('/Portfolio/'),'Escaped base: '+m[1]);
    const target=path.join(out,decodeURIComponent(u.pathname.slice('/Portfolio/'.length)));
    assert(fs.existsSync(target),'Missing link: '+name+' → '+u.pathname);if(fs.statSync(target).isDirectory())assert(fs.existsSync(path.join(target,'index.html')));links++;
  }
  for(const m of html.matchAll(/<img\b[^>]*>/g)){assert(/\bwidth="\d+"/.test(m[0])&&/\bheight="\d+"/.test(m[0]),'Missing image dimensions: '+name);assert(/\balt=/.test(m[0]),'Missing alt: '+name);}
  renderedChecks++;
}
const sorted=[...data.works].sort((a,b)=>completionDate(b)-completionDate(a));
const ids=html=>Array.from(html.matchAll(/data-work-id="([^"]+)"/g),m=>m[1]);
const list=fs.readFileSync(path.join(out,'pages/works.html'),'utf8');
assert.deepEqual(ids(list),sorted.map(w=>w.id));
assert(list.includes('aria-live="polite"'));assert(list.includes('name="q"'));assert(list.includes('type="search"'));
for(const category of ['',...Object.keys(categories)]){
  const subset=sorted.filter(w=>!category||w.category===category);
  assert.deepEqual(subset.map(w=>w.id),ids(list).filter(id=>!category||data.works.find(w=>w.id===id).category===category));
  assert.equal(subset.filter(w=>[w.title,w.client,w.collaborators||'',w.kind||''].some(x=>x.includes('__NO_MATCH__'))).length,0);renderedChecks+=2;
}
for(const w of data.works){
  const html=fs.readFileSync(path.join(out,`pages/projects/${w.id}/index.html`),'utf8');
  assert(decode(html).includes(w.title));assert(decode(html).includes(w.description));
  assert(decode(html).includes(`<title>${w.title}｜龍沁 LONGCHIN</title>`));
  assert(html.includes(`https://wade990047.github.io/Portfolio/pages/projects/${w.id}/`));
  assert(html.includes(`https://wade990047.github.io/Portfolio/${w.cover}`));
  for(const value of [w.date,w.client,w.collaborators,w.location])if(value)assert(decode(html).includes(value),'Missing metadata '+w.id+': '+value);
  for(const media of [...w.videos.flatMap(v=>[v.src,v.poster]),...w.images.map(i=>i.src),...(w.posters||[]).map(i=>i.src)].filter(Boolean))assert(html.includes('/Portfolio/'+media),'Missing project media '+w.id+': '+media);
  for(const row of w.creditRows||[])for(const n of row.names)assert(decode(html).includes(n),'Missing credit '+w.id+': '+n);
  for(const g of w.creditGroups||[])for(const row of g.rows)for(const n of row.names)assert(decode(html).includes(n));
  assert(!/\[[^\]]+\]\(https?:/.test(html),'Raw Markdown credits');
  if(w.videos.length){assert(html.includes('controlslist="nodownload"'));assert(html.includes('preload="none"'));assert.equal((html.match(/data-primary="true"/g)||[]).length,1);}
}
const combined=data.works.find(w=>w.id==='work-16');if(migration){assert.equal(combined.sections.length,3);assert.equal(combined.videos.length,5);assert.equal(combined.images.length,5);}
const legacy=fs.readFileSync(path.join(out,'pages/work.html'),'utf8');
for(const id of ['work-17','work-18'])assert(legacy.includes(`"${id}":"/Portfolio/pages/projects/work-16/"`));
assert(fs.readFileSync(path.join(out,'pages/not-found/index.html'),'utf8').includes('找不到這個頁面'));
const partnerHTML=decode(fs.readFileSync(path.join(out,'pages/partners.html'),'utf8'));
for(const p of data.partners){assert(partnerHTML.includes(p.name));assert(partnerHTML.includes(p.avatar));for(const t of p.tags)assert(partnerHTML.includes(t));for(const l of p.links)assert(partnerHTML.includes(l.url));
  const category=p.category==='creators'?'個人創作者':'繪師';const folder=path.resolve(root,'../../長期合作',category,p.name);
  if(fs.existsSync(folder)){const source=fs.readdirSync(folder).find(n=>/^頭貼\.(jpg|jpeg|png|webp)$/i.test(n));assert(source);assert(fs.readFileSync(path.join(root,p.avatar)).equals(fs.readFileSync(path.join(folder,source))),'Original avatar differs: '+p.name);}
}
const market=data.works.find(w=>w.id==='work-03');assert.equal(market.date,'2026.09.19–20');assert.equal(market.sortDate,'2026-09-19');
for(const w of data.works.filter(w=>w.category==='events')){
  assert(w.images.length+(w.posters?.length||0)<=10);assert.equal(new Set(w.images.map(i=>i.src)).size,w.images.length);
  const counts={};for(const im of w.images){assert(im.photographer);assert.equal(im.caption,'攝影：'+im.photographer);counts[im.photographer]=(counts[im.photographer]||0)+1;}
  if(Object.values(counts).some(n=>n>5))assert(Object.values(counts).reduce((n,c)=>n+Math.min(c,5),0)<10);
}
const tool=data.works.find(w=>w.id==='work-26');const toolHTML=fs.readFileSync(path.join(out,'pages/projects/work-26/index.html'),'utf8');assert(toolHTML.indexOf('簡易使用說明')>toolHTML.indexOf('<video'));assert(toolHTML.includes(tool.url));assert(toolHTML.includes(tool.usage.readmeUrl));
const home=fs.readFileSync(path.join(out,'index.html'),'utf8');const candidates=data.works.filter(w=>w.homePreview&&w.homePreview.width>w.homePreview.height);for(const w of candidates)assert(home.includes(w.homePreview.src));assert(!/key-black|preview-black-key|mix-blend-mode/.test(home));
const social=JSON.parse(fs.readFileSync(path.join(root,'src/data/socials.json'),'utf8'));const aboutHTML=decode(fs.readFileSync(path.join(out,'pages/about.html'),'utf8'));for(const [,,link] of social.socials)assert(aboutHTML.includes(link));assert.equal(social.socials.length,7);
const jsBytes=outputFiles.filter(p=>p.endsWith('.js')).reduce((n,p)=>n+gzipSync(fs.readFileSync(path.join(out,p))).length,0);
const candidatesSizes=candidates.map(w=>sourceMedia[w.homePreview.src].bytes).sort((a,b)=>b-a);
const maxHeroBytes=candidatesSizes.slice(0,2).reduce((a,b)=>a+b,0);
assert(jsBytes<=150*1024,'Client JavaScript exceeds 150 KiB gzip budget');assert(maxHeroBytes<=500*1024,'Two hero images exceed 500 KiB budget');
console.log(JSON.stringify({result:'PASS',mode:migration?'migration':'current-content',works:data.works.length,partners:data.partners.length,staticPages:htmlFiles.length,renderedChecks,localLinksChecked:links,verifiedMedia:Object.keys(sourceMedia).length,allClientJsGzipBytes:jsBytes,maxRandomHeroImageBytes:maxHeroBytes},null,2));
