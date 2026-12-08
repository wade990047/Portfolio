import test from 'node:test';
import assert from 'node:assert/strict';
import {completionDate,choosePair,categories,workURL} from '../src/lib/shared.ts';
import {attemptPlayback,initPlayers} from '../src/scripts/media.ts';

test('completion dates: end date, cross-year, stable ties and undated last',()=>{
  for(const [date,expected] of [['2026.7.8',20260708],['2026.09.19–20',20260920],['2026.01.14–2026.11.21',20261121],['2026.11.30–12.01',20261201],['2025.12.31–2026.01.02',20260102],['',0]])assert.equal(completionDate({date}),expected);
  const records=[{id:'a',date:''},{id:'b',date:'2026.7.8'},{id:'c',date:'2026.07.08'},{id:'d',date:'2026.07.09'}];
  assert.deepEqual(records.sort((a,b)=>completionDate(b)-completionDate(a)).map(x=>x.id),['d','b','c','a']);
});
test('random pair: unique, bounded, non-mutating, empty and singleton safe',()=>{
  const pool=['a','b','c'];const a=choosePair(pool,()=>0),b=choosePair(pool,()=>.999);
  assert.equal(new Set(a).size,2);assert.notDeepEqual(a,b);assert.deepEqual(pool,['a','b','c']);assert.deepEqual(choosePair([]),[]);assert.deepEqual(choosePair(['a']),['a']);
});
test('category order and project subpath remain stable',()=>{
  assert.deepEqual(Object.keys(categories),['events','pv','original','short','tools','other']);assert.equal(workURL('work-16'),'/Portfolio/pages/projects/work-16/');
});
test('autoplay allowed retains volume and does not mute',async()=>{
  const v={volume:.3,muted:false,play:async()=>{}};assert.equal(await attemptPlayback(v),'playing');assert.equal(v.volume,.3);assert.equal(v.muted,false);
});
test('autoplay rejection falls back to muted; retains user volume',async()=>{
  let calls=0;const v={volume:.7,muted:false,play:async()=>{calls++;if(!v.muted)throw new Error('NotAllowedError');}};
  assert.equal(await attemptPlayback(v),'muted');assert.equal(v.volume,.7);assert.equal(calls,2);
});
test('both autoplay attempts rejected becomes manual state',async()=>{
  let calls=0;const v={muted:false,play:async()=>{calls++;throw new Error('NotAllowedError');}};assert.equal(await attemptPlayback(v),'blocked');assert.equal(calls,2);
});

for(const reduced of [false,true])test(`player lifecycle: 30%, mutual pause, page exit and reduced motion=${reduced}`,async()=>{
  class Video extends EventTarget {
    volume=1;muted=false;paused=true;calls=0;
    querySelector(){return null;}
    async play(){this.paused=false;this.calls++;this.dispatchEvent(new Event('play'));}
    pause(){this.paused=true;}
  }
  const players=[new Video(),new Video()];
  const blocks=players.map((video,i)=>{const button=Object.assign(new EventTarget(),{hidden:true,textContent:''});const status={textContent:''};return {dataset:{primary:i===0?'true':undefined},querySelector:s=>s==='video'?video:s==='[data-video-action]'?button:status,status,button};});
  const saved={document:globalThis.document,window:globalThis.window,matchMedia:globalThis.matchMedia};
  const controller=new AbortController();
  try{
    globalThis.document={hidden:false,querySelectorAll:()=>blocks};globalThis.window=new EventTarget();globalThis.matchMedia=()=>({matches:reduced});
    initPlayers(controller.signal);await Promise.resolve();
    assert.deepEqual(players.map(v=>v.volume),[.3,.3]);assert.equal(players[0].calls,reduced?0:1);assert.equal(players[1].calls,0);
    if(reduced){assert.equal(blocks[0].button.hidden,false);assert.match(blocks[0].status.textContent,/減少動態/);}
    players[0].volume=.65;await players[0].play();assert.equal(players[0].volume,.65);
    await players[1].play();assert.equal(players[0].paused,true);assert.equal(players[1].paused,false);
    globalThis.window.dispatchEvent(new Event('pagehide'));assert(players.every(v=>v.paused));
  }finally{controller.abort();for(const [key,value] of Object.entries(saved)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
