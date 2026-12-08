export async function attemptPlayback(video:HTMLVideoElement):Promise<'playing'|'muted'|'blocked'> {
  try {await video.play();return video.muted?'muted':'playing';}
  catch {video.muted=true;try{await video.play();return 'muted';}catch{return 'blocked';}}
}
export function initPlayers(signal:AbortSignal) {
  const blocks=[...document.querySelectorAll<HTMLElement>('[data-player]')];
  const players=blocks.map(b=>b.querySelector('video')!).filter(Boolean);
  blocks.forEach(block=>{
    const video=block.querySelector('video')!;const button=block.querySelector<HTMLButtonElement>('[data-video-action]')!;const status=block.querySelector<HTMLElement>('[data-video-status]')!;
    video.volume=.3;let failed=false;let action:'unmute'|'play'='play';
    const feedback=(state:string)=>{
      if(state==='muted'){status.textContent='影片正以靜音播放。';button.textContent='開啟聲音（30%）';action='unmute';button.hidden=false;}
      else if(state==='blocked'){status.textContent='瀏覽器未允許自動播放，請按播放影片。';button.textContent='播放影片';action='play';button.hidden=false;}
      else {status.textContent='';button.hidden=true;}
    };
    video.addEventListener('play',()=>{players.forEach(other=>{if(other!==video)other.pause();});feedback(video.muted?'muted':'playing');},{signal});
    video.addEventListener('volumechange',()=>{if(!video.muted&&action==='unmute')feedback('playing');},{signal});
    const error=()=>{failed=true;status.textContent='影片無法載入。請確認網路連線，再按重試播放。';button.textContent='重試播放';action='play';button.hidden=false;};
    video.addEventListener('error',error,{signal});video.querySelector('source')?.addEventListener('error',error,{signal});
    button.addEventListener('click',async()=>{
      if(action==='unmute'){video.volume=.3;video.muted=false;feedback('playing');return;}
      if(failed){video.load();failed=false;}
      video.muted=false;
      const result=await attemptPlayback(video);if(!signal.aborted&&!failed)feedback(result);
    },{signal});
    if(block.dataset.primary==='true') {
      if(matchMedia('(prefers-reduced-motion: reduce)').matches){status.textContent='已依減少動態設定停止自動播放。';button.hidden=false;}
      else if(!document.hidden) void attemptPlayback(video).then(state=>{if(!signal.aborted&&!failed)feedback(state);});
    }
  });
  window.addEventListener('pagehide',()=>players.forEach(v=>v.pause()),{signal});
}
