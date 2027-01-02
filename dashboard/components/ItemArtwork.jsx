'use client';
import {useState,useEffect} from 'react';
export default function ItemArtwork({entry,className='',compact=false}){
 const [failed,setFailed]=useState(false);
 const url=entry?.imageUrl;
 useEffect(()=>setFailed(false),[url]);
 return <div className={'relative flex shrink-0 items-center justify-center overflow-hidden '+className}>
  {url&&!failed?<img src={url} loading="lazy" decoding="async" referrerPolicy="no-referrer" alt={entry.name||'Image de référence'} className="w-full h-full object-contain" onError={()=>setFailed(true)}/>:<span className={'text-center text-white/50 '+(compact?'text-[10px] leading-tight':'text-xs px-2')}>Image non disponible</span>}
 </div>;
}
