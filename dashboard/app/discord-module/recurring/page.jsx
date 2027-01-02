'use client';
import {useEffect,useRef} from 'react';
import Script from 'next/script';
import Shell from '../../../components/Shell';
export default function RecurringMessagesPage(){
 const root=useRef(null);
 const mount=()=>{if(root.current&&window.CMDRecurring)window.CMDRecurring.mount(root.current);};
 useEffect(()=>{mount();},[]);
 return <Shell><div ref={root}/><Script src="/recurring-messages.js?v=1" strategy="afterInteractive" onReady={mount}/></Shell>;
}
