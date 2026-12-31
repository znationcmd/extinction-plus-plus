'use client';
import {useMemo,useState,useRef,useEffect} from 'react';
import scope from '../lib/dayz-scope.cjs';
import coords from '../lib/map-model.cjs';
import tiles from '../lib/map-tiles.cjs';
import builtinMaps from '../lib/builtin-maps.json';
const price = n=>new Intl.NumberFormat('fr-FR').format(n)+' €';
const perPage=24;
function Picture({item}){const [broken,setBroken]=useState(false);return <div className="flex h-32 items-center justify-center rounded-xl bg-black/30">{item.imageUrl&&!broken?<img loading="lazy" src={item.imageUrl} alt={item.name} className="max-h-28 max-w-full object-contain" onError={()=>setBroken(true)}/>:<span className="text-sm text-white/60">Image indisponible</span>}</div>;}
export default function CmdShopGrid({items,selection,staff=false,guildId}){
 const platforms=selection?selection.platforms:scope.KEYS.filter(p=>items.some(i=>i.game===p));
 const [previewFailed,setPreviewFailed]=useState({});const [platform,setPlatform]=useState(''),[server,setServer]=useState('');
 const activePlatform=platforms.includes(platform)?platform:platforms[0]||'';
 const platformItems=items.filter(i=>i.game===activePlatform);
 const maps=selection?.mapsByPlatform?.[activePlatform]||scope.distinct(platformItems.map(i=>i.map));
 const [map,setMap]=useState(''),[cat,setCat]=useState(''),[type,setType]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(0),[onlyReady,setOnlyReady]=useState(false),[point,setPoint]=useState(null),[alt,setAlt]=useState(''),[quantities,setQuantities]=useState({}),[selected,setSelected]=useState(null);
 const activeMap=maps.includes(map)?map:(maps[0]||'');
 const mapItems=platformItems.filter(i=>scope.mapKey(i.map)===scope.mapKey(activeMap));
 const serverChoices=[...new Map(mapItems.filter(i=>i.serverId||i.server).map(i=>[i.serverId||i.server,i.server||i.serverId])).entries()];
 const activeServer=serverChoices.some(([id])=>id===server)?server:serverChoices[0]?.[0]||'';
 const scopedItems=mapItems.filter(i=>!activeServer||(i.serverId||i.server)===activeServer);
 const selectedItem=scopedItems.find(i=>i.id===selected);
 const selectedQuantity=selectedItem?Number(quantities[selectedItem.id])||1:1;
 const [basket,setBasket]=useState([]),[checkoutBusy,setCheckoutBusy]=useState(false),[checkoutError,setCheckoutError]=useState(''),[checkoutLogin,setCheckoutLogin]=useState(false),[checkoutReceipt,setCheckoutReceipt]=useState(null),[basketReady,setBasketReady]=useState(false),[basketMessage,setBasketMessage]=useState('');
 const checkoutLock=useRef(false),checkoutAttempt=useRef(null),basketRef=useRef(null);
 const storageKey='rss-basket:'+guildId+':'+(staff?'staff':'player');
 const loginUrl='/api/mod-auth/login?next='+(staff?'shop-admin':'shop')+'&guildId='+encodeURIComponent(guildId||'');
 const basketItems=basket.map(line=>({...line,item:items.find(i=>i.id===line.id)}));
 const basketLots=basket.reduce((n,l)=>n+l.quantity,0);
 const basketTotal=basketItems.reduce((sum,l)=>sum+(l.item?.price||0)*l.quantity,0);
 const basketHasVehicle=basketItems.some(l=>l.item?.cmdVehicle);
 const basketHasObjects=basketItems.some(l=>l.item&&!l.item.cmdVehicle);
 const mapOnlyVehicles=basket.length?basketHasVehicle&&!basketHasObjects:Boolean(selectedItem?.cmdVehicle);
 const lockServer=basket.length>0||checkoutBusy;
 useEffect(()=>{
   try{const saved=JSON.parse(sessionStorage.getItem(storageKey)||'null');
     if(saved&&Array.isArray(saved.basket)){
       const restored=saved.basket.filter(l=>typeof l.id==='string'&&Number.isInteger(l.quantity)&&l.quantity>=1&&l.quantity<=100).slice(0,20);
       const item=items.find(i=>i.id===restored[0]?.id);
       setBasket(restored);if(item){setPlatform(item.game);setServer(item.serverId);setMap(item.map);setPoint(saved.point||null);setAlt(saved.alt||'');}
       if(saved.attempt)checkoutAttempt.current=saved.attempt;
     }
   }catch{}finally{setBasketReady(true);}
 },[storageKey]);
 useEffect(()=>{if(!basketReady||checkoutReceipt)return;try{sessionStorage.setItem(storageKey,JSON.stringify({basket,point,alt,attempt:checkoutAttempt.current}));}catch{}},[basketReady,basket,point,alt,storageKey,checkoutReceipt]);
 function addToBasket(item){
   if(checkoutBusy||checkoutLock.current||checkoutReceipt||!item?.available)return;
   const q=Number(quantities[item.id]??1);
   if(!Number.isInteger(q)||q<1||q>(item.maxQuantity||1)){setBasketMessage('Vérifie le nombre de lots.');return;}
   if(basketItems.some(l=>!l.item||l.item.serverId!==item.serverId||l.item.game!==item.game||scope.mapKey(l.item.map)!==scope.mapKey(item.map))){setBasketMessage('Un panier correspond à un seul serveur. Confirme ou vide le panier pour changer de serveur.');return;}
   if(basket.length>=20&&!basket.some(l=>l.id===item.id)){setBasketMessage('20 articles différents maximum par panier.');return;}
   setBasket(b=>b.some(l=>l.id===item.id)?b.map(l=>l.id===item.id?{id:item.id,quantity:q}:l):[...b,{id:item.id,quantity:q}]);
   setBasketMessage(item.name+' ajouté au panier.');setCheckoutError('');setCheckoutLogin(false);
 }
 function changeBasket(id,value){if(checkoutBusy||checkoutLock.current||checkoutReceipt)return;const item=items.find(i=>i.id===id);if(!item)return;const q=Math.max(1,Math.min(item.maxQuantity||1,Math.floor(Number(value)||1)));setBasket(b=>b.map(l=>l.id===id?{...l,quantity:q}:l));setCheckoutError('');setCheckoutLogin(false);}
 function removeBasket(id){if(checkoutBusy||checkoutLock.current||checkoutReceipt)return;setBasket(b=>b.filter(l=>l.id!==id));setBasketMessage('');setCheckoutError('');setCheckoutLogin(false);}
 function scrollBasket(){basketRef.current?.scrollIntoView({behavior:'smooth',block:'start'});}
 const [mapLayer,setMapLayer]=useState('topographic');
 const mapCandidates=[...new Map(scopedItems.filter(i=>i.positionMap).map(i=>[i.positionMap.id||i.positionMap.name,i.positionMap])).values()];
 const selectedMap=basketItems.find(l=>l.item?.staffCatalogTrial&&l.item?.positionMap)?.item.positionMap||basketItems.find(l=>l.item?.positionMap)?.item.positionMap||(selectedItem?selectedItem.positionMap:mapCandidates.length===1?mapCandidates[0]:null);
 const mapKey=scope.mapKey(activeMap);
 const dzId=({chernarus:'chernarusplus',livonia:'enoch',nasdaras:'nasdara',badlands:'nasdara',luxred:'lux',luxredux:'lux',pacificnorthwest:'pnw',deerisleexperimental:'deerisleexp'})[mapKey]||mapKey;
 const dzSupported=["alteria","anastara","antoria","arsteinen","avalon","azalea","banov","bitterroot","channel","chernarus2035","chernarusplus","chiemsee","deadfall","deerisle","deerisleexp","enoch","esseker","greencounty","hashima","iztek","lux","malvinas","melkart","namalsk","nasdara","nhchernobyl","novikostok","nukezzone","nyheim","onforin","pnw","pripyat","raman","ros","rostow","sahrani","sakhal","siberia","stuartisland","swansisland","takistanplus","utes","valning","varlind","vela","visisland","yiprit","zagoria"].includes(dzId);
 const dzBase='https://extinction-dzmap-production.up.railway.app';
 const cmdWorld=['sakhal','nasdara'].includes(dzId);
 const correctMap=selectedMap&&scope.mapKey(selectedMap.name)===mapKey&&(!selectedMap.cmdDzMap||(selectedMap.cmdDzMap===dzId&&selectedMap.tileTemplate===dzBase+'/maps/'+dzId+'/topographic/{z}/{x}/{y}.webp'))?selectedMap:null;
 const positionMap=correctMap?.cmdDzMap&&correctMap.cmdSatellite&&mapLayer==='satellite'?{...correctMap,id:correctMap.id+'-satellite',tileTemplate:correctMap.tileTemplate.replace('/topographic/','/satellite/')}:correctMap;
 const realMapUrl=dzSupported?dzBase+'/'+dzId+'/'+(mapLayer==='satellite'?'satellite':'topographic'):null;
 const dzPreview=dzSupported?{id:'dzmap-'+dzId+'-'+mapLayer,tileTemplate:dzBase+'/maps/'+dzId+'/'+mapLayer+'/{z}/{x}/{y}.webp',tileBaseGrid:1,tileMinZoom:0,tileMaxZoom:cmdWorld?6:8,attribution:'DZMap / auteurs des cartes DayZ'}:null;
 const terrainSizes={"nasdara":16384,"sakhal":15360,"chernarusplus":15360,"enoch":12800,"utes":5120,"swansisland":2048,"alteria":8192,"anastara":10240,"antoria":20480,"arsteinen":15360,"avalon":20480,"azalea":20480,"banov":15360,"bitterroot":12288,"channel":20480,"chernarus2035":20480,"chiemsee":10240,"deadfall":10240,"deerisle":16384,"deerisleexp":16384,"esseker":12800,"hashima":5120,"iztek":8192,"malvinas":12288,"melkart":20480,"namalsk":12800,"nhchernobyl":20480,"novikostok":15360,"nukezzone":15360,"nyheim":15360,"onforin":24576,"pnw":10240,"pripyat":20480,"raman":32768,"ros":20480,"rostow":14336,"sahrani":20480,"siberia":14047,"stuartisland":5120,"takistanplus":12800,"valning":10240,"vela":10240,"visisland":20480,"yiprit":20480,"lux":15360,"varlind":12800,"greencounty":10240,"zagoria":15360};
 const [locations,setLocations]=useState([]),[locationError,setLocationError]=useState(false),[previewPin,setPreviewPin]=useState(null);
 useEffect(()=>{setLocations([]);setLocationError(false);setPreviewPin(null);if(!dzSupported)return;const controller=new AbortController();fetch('/api/dzmap-locations?map='+encodeURIComponent(dzId),{signal:controller.signal}).then(r=>{if(!r.ok)throw Error('locations');return r.json();}).then(d=>setLocations(Array.isArray(d.features)?d.features:[])).catch(e=>{if(e.name!=='AbortError')setLocationError(true);});return()=>controller.abort();},[dzId,dzSupported]);
 const previewMap=dzPreview||builtinMaps.find(m=>m.game==='dayz_pc'&&m.name.toLowerCase().replace(/[^a-z0-9]/g,'')===mapKey);
 const [camera,setCamera]=useState({x:0,y:0,size:1000});const gesture=useRef(null);const pointers=useRef(new Map());const suppress=useRef(false);
 const clampView=(x,y,size)=>({x:Math.max(0,Math.min(1000-size,x)),y:Math.max(0,Math.min(1000-size,y)),size});
 function zoom(f){setCamera(v=>{const s=Math.max(7.8125,Math.min(1000,v.size*f));return clampView(v.x+(v.size-s)/2,v.y+(v.size-s)/2,s);});}
 function down(e){e.currentTarget.setPointerCapture(e.pointerId);pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=[...pointers.current.values()];if(p.length===1){suppress.current=false;gesture.current={p:p[0],v:camera};}else if(p.length===2){suppress.current=true;gesture.current={distance:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),v:camera};}}
 function move(e){if(!pointers.current.has(e.pointerId))return;pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const p=[...pointers.current.values()],g=gesture.current,w=e.currentTarget.getBoundingClientRect().width;if(!g||!w)return;if(p.length===2&&g.distance){const s=Math.max(7.8125,Math.min(1000,g.v.size*g.distance/Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y))));setCamera(clampView(g.v.x+(g.v.size-s)/2,g.v.y+(g.v.size-s)/2,s));}else if(p.length===1&&g.p){const dx=p[0].x-g.p.x,dy=p[0].y-g.p.y;if(Math.hypot(dx,dy)>5)suppress.current=true;if(suppress.current)setCamera(clampView(g.v.x-dx*g.v.size/w,g.v.y-dy*g.v.size/w,g.v.size));}}
 function up(e){pointers.current.delete(e.pointerId);gesture.current=null;}
 const viewBox=[camera.x,camera.y,camera.size,camera.size].join(' ');
 const previewTiles=previewMap?dzPreview?[...tiles.visibleTiles({...previewMap,id:previewMap.id+'-base',tileMaxZoom:2},camera),...tiles.visibleTiles({...previewMap,id:previewMap.id+'-mid',tileMaxZoom:5},camera),...tiles.visibleTiles({...previewMap,id:previewMap.id+'-native',tileMaxZoom:Math.min(6,previewMap.tileMaxZoom)},camera),...(!cmdWorld?tiles.visibleTiles({...previewMap,id:previewMap.id+'-high',tileMaxZoom:7},camera):[]),...tiles.visibleTiles(previewMap,camera)]:tiles.visibleTiles(previewMap,camera):[];
 const previewPick=e=>{if(suppress.current)return;const r=e.currentTarget.getBoundingClientRect();setPreviewPin({x:camera.x+(e.clientX-r.left)/r.width*camera.size,y:camera.y+(e.clientY-r.top)/r.height*camera.size});};
 const labels=locations.filter(f=>f.geometry?.type==='Point'&&f.properties?.name).map((f,i)=>{const [lon,lat]=f.geometry.coordinates;const size=terrainSizes[dzId];const native=Number.isFinite(f.properties.x)&&Number.isFinite(f.properties.z)&&size;const x=native?f.properties.x/size*1000:(lon+180)/360*1000,y=native?(1-f.properties.z/size)*1000:(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*1000;if(!Number.isFinite(x)||!Number.isFinite(y)||x<camera.x||x>camera.x+camera.size||y<camera.y||y>camera.y+camera.size)return null;return <text key={i} x={x} y={y} fontSize={camera.size/45} textAnchor="middle" fill="white" stroke="#111" strokeWidth={camera.size/250} paintOrder="stroke" pointerEvents="none">{f.properties.name}</text>;});
 const mapControls=<div className="flex flex-wrap gap-2"><button type="button" className="btn bg-white/10" onClick={()=>zoom(.5)}>＋ Zoom</button><button type="button" className="btn bg-white/10" onClick={()=>zoom(2)}>− Zoom</button><button type="button" className="btn bg-white/10" onClick={()=>setCamera({x:0,y:0,size:1000})}>Recentrer</button>{dzSupported&&(!positionMap||positionMap.cmdSatellite)&&<button type="button" className="btn bg-white/10" onClick={()=>setMapLayer(v=>v==='topographic'?'satellite':'topographic')}>{mapLayer==='topographic'?'Vue satellite':'Vue topographique'}</button>}</div>;
 const mapEvents={style:{touchAction:'none'},onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up};
 const previewBroken=Boolean(previewMap&&previewFailed[previewMap.id]);
 const izurviveUrl=mapKey.includes('nasdar')?'https://www.izurvive.com/nasdara/':mapKey.includes('sakhal')?'https://www.izurvive.com/sakhal/':mapKey.includes('chernarus')?'https://www.izurvive.com/chernarusplus/':mapKey.includes('livonia')?'https://www.izurvive.com/livonia/':null;
 const alternateMapUrl=mapKey.includes('nasdar')?'https://badlands.highwatch.dev/':mapKey.includes('sakhal')?'https://github.com/ScullyXlife/dayz-map-tiles-public':null;
 const validXZ=positionMap&&point&&[point.x,point.z].every(Number.isFinite)&&point.x>=positionMap.xMin&&point.x<=positionMap.xMax&&point.z>=positionMap.yMin&&point.z<=positionMap.yMax;
 const altitudeValid=positionMap&&!positionMap.cmdDzMap&&alt!==''&&Number.isFinite(Number(alt))&&Number(alt)>=-100&&Number(alt)<=3000;
 const validPoint=validXZ&&(mapOnlyVehicles||positionMap.automaticGround||altitudeValid);
 const checkoutTotal=selectedItem?selectedItem.price*selectedQuantity:0;
 const addDisabled=!selectedItem||!guildId||!selectedItem.available||quantities[selectedItem.id]===''||checkoutBusy||Boolean(checkoutReceipt);
 const basketHasTrial=basketItems.some(l=>l.item?.staffCatalogTrial||l.item?.trial);
 const cartBlocked=!basket.length||!guildId||basketItems.some(l=>!l.item||!l.item.available||l.item.serverId!==activeServer||l.item.game!==activePlatform||scope.mapKey(l.item.map)!==mapKey||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>(l.item.maxQuantity||1))||!Number.isSafeInteger(basketTotal)||basketTotal<0||Boolean(point&&!validPoint)||((basketHasVehicle||basketHasTrial)&&!validXZ);
 async function confirmOrder(){
   if(checkoutLock.current||cartBlocked||checkoutReceipt)return;
   checkoutLock.current=true;setCheckoutBusy(true);setCheckoutError('');setCheckoutLogin(false);
   const payload={guildId,staff,lines:basketItems.map(l=>({itemId:l.id,quantity:l.quantity,expectedTotal:l.item.price*l.quantity})),expectedTotal:basketTotal,serverId:activeServer,mapId:validPoint?correctMap?.id:null,position:validPoint?{x:point.x,z:point.z,y:mapOnlyVehicles||positionMap.automaticGround?null:Number(alt)}:{}};
   const signature=JSON.stringify(payload);
   try{
     if(!checkoutAttempt.current||checkoutAttempt.current.signature!==signature)checkoutAttempt.current={signature,requestId:crypto.randomUUID()};
     const attempt=checkoutAttempt.current;
     const save=()=>{try{sessionStorage.setItem(storageKey,JSON.stringify({basket,point,alt,attempt}));}catch{}};
     save();
     const res=await fetch('/api/shop/checkout',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({...payload,requestId:attempt.requestId})});
     const data=await res.json().catch(()=>({}));
     if(res.status===401){setCheckoutLogin(true);setCheckoutError('Connecte-toi avec Discord pour confirmer ton panier.');return;}
     if(!res.ok||!data.cart){setCheckoutError(data.error||'Panier non confirmé. Réessaie sans modifier la sélection.');return;}
     setCheckoutReceipt(data.cart);
     try{sessionStorage.removeItem(storageKey);}catch{}
   }catch{setCheckoutError('Confirmation non reçue. Réessaie avec le même panier pour éviter un double débit.');}
   finally{checkoutLock.current=false;setCheckoutBusy(false);}
 }
 function newOrder(){if(checkoutLock.current)return;checkoutAttempt.current=null;try{sessionStorage.removeItem(storageKey);}catch{}setBasket([]);setCheckoutReceipt(null);setCheckoutError('');setCheckoutLogin(false);setBasketMessage('');setSelected(null);setPoint(null);setAlt('');}
 const positionTiles=positionMap?(positionMap.cmdDzMap?[...tiles.visibleTiles({...positionMap,id:positionMap.id+'-base',tileMaxZoom:Math.min(2,positionMap.tileMaxZoom)},camera),...tiles.visibleTiles({...positionMap,id:positionMap.id+'-mid',tileMaxZoom:Math.min(5,positionMap.tileMaxZoom)},camera),...tiles.visibleTiles(positionMap,camera)]:tiles.visibleTiles(positionMap,camera)):[];
 function pick(e){if(suppress.current||checkoutBusy||checkoutReceipt)return;const r=e.currentTarget.getBoundingClientRect();const p=coords.unproject(positionMap,camera.x+(e.clientX-r.left)/r.width*camera.size,camera.y+(e.clientY-r.top)/r.height*camera.size);setPoint({x:Math.round(p.x),z:Math.round(p.y)});setAlt('');}
 const categories=[...new Set(scopedItems.map(i=>i.category))];
 const types=[...new Set(scopedItems.filter(i=>!cat||i.category===cat).map(i=>i.type))];
 const filtered=useMemo(()=>scopedItems.filter(i=>(!cat||i.category===cat)&&(!type||i.type===type)&&(!onlyReady||i.available)&&[i.name,i.className,i.type].join(' ').toLowerCase().includes(query.trim().toLowerCase())),[items,activePlatform,activeMap,activeServer,cat,type,query,onlyReady]);
 const pages=Math.max(1,Math.ceil(filtered.length/perPage)),current=Math.min(page,pages-1);
 return <section className="space-y-4 mb-8">
  <div className="card space-y-3"><h3 className="text-2xl font-black">Shop DayZ — {scope.PLATFORMS[activePlatform]||'choisir une plateforme'}</h3><p className="text-white/70">{staff?'Prix staff : 0 €. Les articles non certifiés sont des commandes test, traitées lors d’un redémarrage du bot si le serveur est vide et les classes vérifiées. Sur Nitrado, un redémarrage externe détecté peut aussi déclencher un cycle de livraison supplémentaire.':'Prix en euros du jeu · Livraison au sol au prochain redémarrage lancé par le bot, après validation. Aucun achat possible pour les articles en attente.'}</p>
   <button type="button" className="btn btn-primary w-full" onClick={scrollBasket}>🛒 Panier ({basketLots} lot{basketLots===1?'':'s'}) — {price(basketTotal)}</button>
   {basket.length>0&&<p className="text-sm text-white/70">Serveur verrouillé pour ce panier. Tu pourras changer de carte après l’avoir confirmé ou vidé.</p>}
   <div className="flex gap-2 flex-wrap">{platforms.map(p=><button type="button" key={p} disabled={lockServer} className={'btn '+(activePlatform===p?'btn-primary':'bg-white/10')} onClick={()=>{setPlatform(p);setMap('');setServer('');setCat('');setType('');setPreviewPin(null);setMapLayer('topographic');setCamera({x:0,y:0,size:1000});setSelected(null);setPoint(null);setAlt('');setPage(0);}}>{scope.PLATFORMS[p]||p}</button>)}</div>
   <div className="flex gap-2 flex-wrap">{maps.map(m=><button type="button" key={m} disabled={lockServer} className={'btn '+(activeMap===m?'btn-primary':'bg-white/10')} onClick={()=>{setMap(m);setServer('');setCat('');setType('');setPreviewPin(null);setMapLayer('topographic');setCamera({x:0,y:0,size:1000});setSelected(null);setPoint(null);setAlt('');setPage(0);}}>{m}</button>)}</div>
   {serverChoices.length>1&&<label>Serveur<select className="input" disabled={lockServer} value={activeServer} onChange={e=>{setServer(e.target.value);setPoint(null);setAlt('');setSelected(null);setPage(0);setCamera({x:0,y:0,size:1000});}}>{serverChoices.map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
   {serverChoices.length===1&&<p className="text-sm text-white/70">Serveur : {serverChoices[0][1]}</p>}

   <div className="flex flex-wrap gap-2"><button type="button" className="btn bg-white/10" onClick={()=>{setCat('');setType('');setPage(0);}}>🛒 Tous les articles</button><button type="button" className="btn bg-white/10" onClick={()=>{setCat('Véhicules');setType('');setPage(0);}}>🚗 Shop véhicules</button></div>
   <div className="space-y-2 border border-white/20 rounded-xl p-3"><h4 className="font-bold">📍 Choisir mon point de livraison — {activeMap}</h4>{positionMap?<><p>{mapOnlyVehicles?'Choisis un point libre adapté au véhicule : ce sera aussi son point de réapparition.':positionMap.automaticGround?'Appuie sur la carte : le serveur placera la commande au sol automatiquement.':positionMap.cmdDzMap?'Coordonnées X/Z reliées au serveur. Livraison à un point libre en attente du test au sol.':'Appuie sur la carte pour choisir X / Z. Indique ensuite l’altitude exacte.'}</p>{mapControls}<svg viewBox={viewBox} {...mapEvents} role="img" aria-label={'Carte de livraison '+activeMap} className="w-full max-w-[650px] mx-auto bg-black/30 rounded-xl" onClick={pick}>{positionMap.imageUrl&&!positionMap.tileTemplate&&<image href={positionMap.imageUrl} width="1000" height="1000" preserveAspectRatio="none"/>}{positionTiles.map(t=><image key={t.id} href={t.url} x={t.x} y={t.y} width={t.width} height={t.width}/>)}{positionMap.cmdDzMap&&labels}{point&&[point.x,point.z].every(Number.isFinite)&&(()=>{const p=coords.project(positionMap,point.x,point.z);return <circle cx={p.x} cy={p.y} r={camera.size/65} fill="#ef4444" stroke="white" strokeWidth={camera.size/220} pointerEvents="none"/>;})()}</svg><div className="grid grid-cols-3 gap-2">{['x','z'].map(k=><label key={k}>{k.toUpperCase()}<input type="number" className="input" disabled={checkoutBusy||Boolean(checkoutReceipt)} value={point?.[k]??''} onChange={e=>setPoint({...point,[k]:e.target.value===''?undefined:Number(e.target.value)})}/></label>)}{!mapOnlyVehicles&&!positionMap.automaticGround&&!positionMap.cmdDzMap&&<label>Altitude Y<input type="number" step="any" className="input" disabled={checkoutBusy||Boolean(checkoutReceipt)} value={alt} onChange={e=>setAlt(e.target.value)}/></label>}</div><p className="text-sm text-white/70">{mapOnlyVehicles?'Point initial permanent X/Z. Aucun Y à saisir.':positionMap.automaticGround?'Aucune altitude à saisir. Sans point choisi : dernière position vérifiée en jeu.':positionMap.cmdDzMap?'Le point est enregistré en mètres. Sans point choisi : dernière position vérifiée en jeu.':'La carte 2D ne donne pas l’altitude. Sans point sélectionné, la commande utilise la dernière position vérifiée en jeu.'}</p>{point&&<button type="button" className="btn bg-white/10" disabled={checkoutBusy||Boolean(checkoutReceipt)} onClick={()=>{setPoint(null);setAlt('');}}>Utiliser ma dernière position en jeu</button>}</>:<div className="space-y-2">{previewMap&&!previewBroken?<><p className="text-amber-300">Carte de référence de {activeMap} — aperçu uniquement. Livraison non calibrée.</p>{mapControls}<svg viewBox={viewBox} {...mapEvents} role="img" onClick={previewPick} aria-label={"Aperçu de la carte "+activeMap} className="w-full max-w-[650px] mx-auto bg-black/30 rounded-xl">{previewTiles.map(t=><image key={t.id} href={t.url} x={t.x} y={t.y} width={t.width} height={t.width} onError={()=>{if(!dzPreview&&camera.size===1000)setPreviewFailed(v=>({...v,[previewMap.id]:true}));}}/>)}{labels}{previewPin&&<circle cx={previewPin.x} cy={previewPin.y} r={camera.size/200} fill="#ef4444" stroke="white" strokeWidth={camera.size/850} pointerEvents="none"/>}</svg>{locationError&&<p className="text-sm text-amber-300">Noms des lieux indisponibles.</p>}{previewPin&&<p>📍 Point sélectionné {terrainSizes[dzId]?(" — X ≈ "+Math.round(previewPin.x/1000*terrainSizes[dzId])+" / Z ≈ "+Math.round((1-previewPin.y/1000)*terrainSizes[dzId])):""} · aperçu, livraison non validée.</p>}<p className="text-xs text-white/60">{previewMap.attribution}</p></>:<p className="text-amber-300">{previewBroken?"Les tuiles de la carte "+activeMap+" ne sont pas accessibles depuis le site. Aucun aperçu erroné n’est affiché.":"Carte de livraison non disponible pour "+activeMap+"."} Le choix d’un point de livraison reste désactivé jusqu’à la publication d’une carte vérifiée et calibrée.</p>}</div>}</div>
   {realMapUrl&&<p className="text-sm"><a className="underline text-purple-300" href={realMapUrl} target="_blank" rel="noopener noreferrer">Ouvrir la vraie carte {activeMap} dans le visualiseur EXTINCTION</a></p>}
   {alternateMapUrl&&(!previewMap||previewBroken)&&!positionMap&&<p className="text-sm text-white/80">🗺️ <a href={alternateMapUrl} target="_blank" rel="noopener noreferrer" className="underline text-purple-300">{mapKey.includes("nasdar")?"Ouvrir la carte interactive Nasdara (Highwatch)":"Voir les fonds cartographiques Sakhal (projet public)"}</a>. Carte externe : les coordonnées doivent être vérifiées sur ton serveur avant toute livraison.</p>}
   {izurviveUrl&&(!previewMap||previewBroken)&&!positionMap&&<p className="text-sm text-white/80">🗺️ <a href={izurviveUrl} target="_blank" rel="noopener noreferrer" className="underline text-purple-300">Ouvrir la vraie carte {activeMap} sur iZurvive</a> (site externe). Consulte les coordonnées sur iZurvive ; la livraison du shop reste désactivée tant que la calibration du serveur n’est pas validée.</p>}
   <div className="grid gap-3 md:grid-cols-3"><label>Catégorie<select className="input mt-2" value={cat} onChange={e=>{setCat(e.target.value);setType('');setPage(0);}}><option value="">Toutes</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Type<select className="input mt-2" value={type} onChange={e=>{setType(e.target.value);setPage(0);}}><option value="">Tous</option>{types.map(t=><option key={t}>{t}</option>)}</select></label><label>Rechercher<input className="input mt-2" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Ex. clous"/></label></div>
   <label className="flex items-center gap-2"><input type="checkbox" checked={onlyReady} onChange={e=>{setOnlyReady(e.target.checked);setPage(0);}}/> Uniquement achetables</label>
   <p>{filtered.length} articles / variantes · {filtered.filter(i=>i.available).length} achetables</p>
   {selectedItem&&!checkoutReceipt&&<div className="rounded-xl border border-amber-400/60 p-4 bg-amber-900/20 space-y-3">
    <h4 className="font-bold">Article sélectionné : {selectedItem.name}</h4>
    <p>{selectedQuantity} lot(s) · Total <strong>{price(checkoutTotal)}</strong></p>
    {(!selectedItem.available||selectedItem.staffCatalogTrial||selectedItem.trial)&&<p className="text-amber-300 text-sm">{selectedItem.reason||'Livraison en attente'} — aucun débit.</p>}
    <button type="button" className="btn btn-primary w-full" disabled={addDisabled} onClick={()=>addToBasket(selectedItem)}>{basket.some(l=>l.id===selectedItem.id)?'Mettre à jour le panier':'Ajouter au panier'} — {price(checkoutTotal)}</button>
    <button type="button" className="btn bg-white/10 w-full" disabled={checkoutBusy} onClick={()=>setSelected(null)}>Retirer la sélection</button>
   </div>}
   {basketMessage&&!checkoutReceipt&&<p role="status" className="text-green-300 text-sm">{basketMessage}</p>}
   <div ref={basketRef} className="rounded-xl border border-purple-400/50 p-4 bg-black/25 space-y-4 scroll-mt-32">
    {checkoutReceipt?<div role="status" className="space-y-3"><h4 className="font-black text-xl text-green-300">✅ Panier confirmé</h4><p className="font-bold">Total {price(checkoutReceipt.price)}</p><p className="break-all text-xs">Référence panier : {checkoutReceipt.id}</p>{checkoutReceipt.orders.map(o=><div key={o.id} className="border-t border-white/15 pt-2"><p>{o.itemName} × {o.quantity} — {price(o.price)}</p><p className="text-sm">{o.map} · X {o.x} / Z {o.z} · {o.status==='cancelled'?'Annulé':o.status==='delivered'?'Livré':o.status==='staff_test_pending'?'Test en attente — livraison non confirmée':'Commande enregistrée'}</p><p className="break-all text-xs text-white/60">{o.id}</p></div>)}<p className="text-sm">Les commandes restent en attente jusqu’au traitement par le bot et à la vérification en jeu.</p><button type="button" className="btn btn-primary w-full" onClick={newOrder}>Nouvelle commande</button></div>:<>
     <h4 className="text-xl font-black">🛒 Mon panier</h4>
     {!basket.length?<p className="text-white/70">Sélectionne un article et ajoute-le au panier.</p>:<>
      <p className="text-sm">{scope.PLATFORMS[activePlatform]} · {activeMap} · {serverChoices.find(([id])=>id===activeServer)?.[1]||activeServer}</p>
      {basketItems.map(l=><div key={l.id} className="rounded-lg border border-white/15 p-3 space-y-2"><p className="font-bold">{l.item?.name||'Article retiré du catalogue'}</p><div className="flex flex-wrap gap-2 items-center"><label className="text-sm">Lots<input type="number" min="1" max={l.item?.maxQuantity||1} className="input w-24" value={l.quantity} disabled={checkoutBusy||!l.item||l.item.cmdVehicle} onChange={e=>changeBasket(l.id,e.target.value)}/></label><p className="font-bold">{price((l.item?.price||0)*l.quantity)}</p><button type="button" className="btn bg-white/10" disabled={checkoutBusy} onClick={()=>removeBasket(l.id)}>Retirer</button></div>{(!l.item||!l.item.available||l.item.staffCatalogTrial||l.item.trial)&&<p className="text-amber-300 text-sm">{l.item?.reason||'Article indisponible'}</p>}</div>)}
      <p className="text-sm">Livraison : {validPoint?'X '+point.x+' / Z '+point.z:point?'Point non validé':'Dernière position connue'}</p>
      {cartBlocked&&<p className="text-amber-300 text-sm">{(basketHasVehicle||basketHasTrial)&&!validXZ?'Choisis un point libre X/Z pour les véhicules ou les commandes test.':point&&!validPoint?'Point non validé : choisis une position compatible ou utilise ta dernière position vérifiée.':'Vérifie les articles et le serveur du panier.'}</p>}
      <p className="text-sm text-white/70">Les articles partagent le même point. Les véhicules et objets peuvent être traités sur plusieurs cycles de livraison.</p>
     </>}
     <p className="text-xl font-black">Total : {price(basketTotal)}</p>
     <button type="button" className="btn btn-primary w-full" disabled={checkoutBusy||cartBlocked} onClick={confirmOrder}>{checkoutBusy?'Confirmation en cours…':'Confirmer ma commande — '+price(basketTotal)}</button>
     {checkoutError&&<p role="alert" className="text-amber-300 text-sm">{checkoutError}</p>}
     {checkoutLogin&&<a href={loginUrl} className="btn btn-primary block text-center">Connexion Discord</a>}
     {basket.length>0&&<button type="button" className="btn bg-white/10 w-full" disabled={checkoutBusy} onClick={newOrder}>Vider le panier</button>}
    </>}
   </div>
  </div>
  <div className="grid gap-3 grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
  {filtered.slice(current*perPage,(current+1)*perPage).map(item=><article key={item.id} className={"card space-y-2 min-w-0 "+(selected===item.id?"ring-2 ring-amber-400":"")}>
   <button type="button" aria-pressed={selected===item.id} className="block w-full text-left space-y-2 cursor-pointer" onClick={()=>{if(!basket.length&&item.positionMap?.id!==correctMap?.id){setPoint(null);setAlt('');}setSelected(item.id);}}><Picture item={item}/><p className="text-xs text-white/60">{item.type}</p><h4 className="font-bold break-words">{item.name}</h4></button><p className="font-black text-xl text-amber-400">{price(item.price)}</p>{item.className&&<p className="text-xs break-all text-white/60">{item.className}</p>}{item.cmdVehicle&&<p className="text-xs">Véhicule permanent · Respawn CE : {item.vehicleRestockSeconds} s · /annuler commande-vehicule</p>}<p className={'text-sm '+(item.available?'text-green-400':'text-amber-300')}>{item.staffCatalogTrial||item.trial?item.reason:item.available?'Disponible':item.reason||'En attente'}</p>
   {item.sourceUrl&&<a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-xs underline">Fiche objet DayZ</a>}
   {!item.cmdVehicle&&item.className&&<label className="block text-sm">Nombre de lots<input type="number" min="1" max={item.maxQuantity||1} className="input" value={quantities[item.id]??1} onChange={e=>setQuantities({...quantities,[item.id]:e.target.value===''?'':Math.max(1,Math.min(item.maxQuantity||1,Math.floor(Number(e.target.value)||1)))})}/><span>Total : {price(item.price*(Number(quantities[item.id])||1))}</span></label>}
   <button type="button" aria-pressed={selected===item.id} className={"btn w-full "+(selected===item.id?"btn-primary":"bg-white/10")} onClick={()=>{if(!basket.length&&item.positionMap?.id!==correctMap?.id){setPoint(null);setAlt('');}setSelected(item.id);}}>{selected===item.id?"✅ Sélectionné":"Sélectionner"}</button>
   {selected===item.id&&!checkoutReceipt&&<button type="button" disabled={addDisabled} className="btn btn-primary w-full" onClick={()=>addToBasket(item)}>{basket.some(l=>l.id===item.id)?'Modifier le panier':'Ajouter au panier'}</button>}{basket.some(l=>l.id===item.id)&&<button type="button" className="btn bg-white/10 w-full" onClick={scrollBasket}>Voir le panier</button>}
  </article>)}
  </div>
  {!filtered.length&&<p className="card">Aucun article ne correspond à la recherche.</p>}
  <div className="flex items-center justify-center gap-3"><button className="btn bg-white/10" disabled={!current} onClick={()=>setPage(current-1)}>Précédent</button><span>{current+1} / {pages}</span><button className="btn bg-white/10" disabled={current+1>=pages} onClick={()=>setPage(current+1)}>Suivant</button></div>
  <p className="text-xs text-white/60">Images de référence : ZIPANG DayZ Wiki (non officiel). Les variantes correspondent aux classes de la Central Economy ; le loot personnalisé des serveurs peut différer.</p>
 </section>;
}
