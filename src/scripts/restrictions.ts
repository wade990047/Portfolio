// Retains the existing interaction policy. This does not hide downloaded source or media.
export function initRestrictions(signal:AbortSignal){
  document.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  document.addEventListener('dragstart',e=>{if((e.target as Element).closest('img,video'))e.preventDefault();},{signal});
  document.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase();
    if(key==='f12'||((e.ctrlKey||e.metaKey)&&(key==='u'||(e.shiftKey&&['i','j','c'].includes(key)))))e.preventDefault();
  },{signal});
}
