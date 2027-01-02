'use client';
import {useState,useEffect} from 'react';
export default function ItemArtwork({entry,className='',compact=false}){
 const [failed,setFailed]=useState(false),[fallback,setFallback]=useState(false);
 const primary=entry?.imageUrl,url=fallback?entry?.imageFallbackUrl:primary;
 useEffect(()=>{setFailed(false);setFallback(false);},[primary,entry?.imageFallbackUrl]);
 return <div className={'relative flex shrink-0 items-center justify-center overflow-hidden '+className}>
  {url&&!failed?<img src={url} loading="lazy" decoding="async" referrerPolicy="no-referrer" alt={entry.name||'Image de référence'} className="w-full h-full object-contain" onError={()=>{if(!fallback&&entry?.imageFallbackUrl)setFallback(true);else setFailed(true);}}/>:<span className={'text-center text-white/50 '+(compact?'text-[10px] leading-tight':'text-xs px-2')}>Image non disponible</span>}
 </div>;
}
