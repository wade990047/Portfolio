import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function dimensions(b) {
  if (b.subarray(1,4).toString() === 'PNG') return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
  if (b.subarray(8,12).toString() === 'WEBP') {
    const type=b.subarray(12,16).toString();
    if(type==='VP8X') return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
    if(type==='VP8 ') return {width:b.readUInt16LE(26)&16383,height:b.readUInt16LE(28)&16383};
    if(type==='VP8L') {const n=b.readUInt32LE(21);return {width:(n&16383)+1,height:((n>>>14)&16383)+1};}
  }
  if(b[0]===255&&b[1]===216) {
    for(let i=2;i+8<b.length;){
      if(b[i]!==255){i++;continue;}
      const marker=b[i+1]; if(marker===217||marker===218)break;
      if(marker>=192&&marker<=195)return {width:b.readUInt16BE(i+7),height:b.readUInt16BE(i+5)};
      const size=b.readUInt16BE(i+2); if(size<2)break;i+=2+size;
    }
  }
  // MP4 track header stores the display dimensions as 16.16 fixed point.
  if(b.subarray(4,8).toString()==='ftyp') {
    const scan=(start,end)=>{for(let at=start;at+8<=end;){const size=b.readUInt32BE(at),type=b.subarray(at+4,at+8).toString();if(size<8||at+size>end)break;if(type==='tkhd'&&size>=84){const w=b.readUInt32BE(at+size-8)/65536,h=b.readUInt32BE(at+size-4)/65536;if(w&&h)return {width:w,height:h};}if(['moov','trak'].includes(type)){const found=scan(at+8,at+size);if(found)return found;}at+=size;}};
    const result=scan(0,b.length);if(result)return result;
  }
  return {width:0,height:0};
}
export const mediaExtensions=/\.(png|jpe?g|webp|gif|svg|mp4|webm|vtt|woff2?)$/i;
export function files(root,prefix='') {
  return fs.readdirSync(path.join(root,prefix),{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(root,path.join(prefix,e.name)):[path.join(prefix,e.name).replaceAll('\\','/')]);
}
export function inventory(root) {
  return Object.fromEntries(files(path.join(root,'assets')).filter(p=>mediaExtensions.test(p)).map(p=>{
    const b=fs.readFileSync(path.join(root,'assets',p));return ['assets/'+p,{bytes:b.length,sha256:crypto.createHash('sha256').update(b).digest('hex'),...dimensions(b)}];
  }));
}
