(function(){
 'use strict';
 const MAX_IMAGE=3*1024*1024;
 const html=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const date=v=>v?new Date(v).toLocaleString('fr-FR'):'—';
 const blank=()=>({draft_id:crypto.randomUUID(),name:'',content:'',channel_id:'',interval_minutes:60,enabled:true,replace_previous:false,buttons:[],has_image:false});
 function mount(root,options={}){
  if(!root||root.dataset.recurringMounted)return;
  root.dataset.recurringMounted='true';
  if(!document.getElementById('cmd-recurring-css')){const link=document.createElement('link');link.id='cmd-recurring-css';link.rel='stylesheet';link.href='/recurring-messages.css?v=1';document.head.appendChild(link);}
  const endpoint=options.endpoint||'/api/recurring-messages';
  let guild=options.guild||'',items=[],channels=[],current=blank(),imageChange,working=false,readingImage=false;
  const url=(extra={})=>{const params=new URLSearchParams(extra);if(guild){params.set(options.guildParam||'guildId',guild);}return endpoint+(params.size?'?'+params:'');};
  async function request(body){const res=await fetch(url(),{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify({...body,guildId:guild}):undefined});const data=await res.json();if(!res.ok)throw Error(data.error==='forbidden'?'Réservé aux fondateurs du Discord sélectionné.':data.error==='notFound'?'Le bot doit être installé sur le Discord sélectionné.':data.error||'Service indisponible.');return data;}
  root.innerHTML=`<section class="cmd-recurring"><header class="rm-heading"><div><h1>📅 Messages récurrents</h1><p>Programmez vos annonces Discord, avec image, boutons et fréquence personnalisée.</p></div><button type="button" class="rm-primary" data-rm="new">+ Nouvelle annonce</button></header><div class="rm-status" role="status" aria-live="polite"></div><div class="rm-layout"><section class="rm-card"><div class="rm-section-title"><h2>Mes annonces</h2><button type="button" data-rm="refresh">Actualiser</button></div><div data-rm-list>Chargement…</div></section><section class="rm-card" data-rm-editor></section></div></section>`;
  const list=root.querySelector('[data-rm-list]'),editor=root.querySelector('[data-rm-editor]'),status=root.querySelector('.rm-status');
  const notify=(message,error=false)=>{status.textContent=message;status.classList.toggle('rm-error',error);};
  function showList(){
   list.innerHTML=items.length?items.map(item=>`<article class="rm-item"><div class="rm-section-title"><strong>${html(item.name)}</strong><span class="rm-badge ${item.enabled?'rm-on':''}">${item.enabled?'Active':'En pause'}</span></div><p>#${html(channels.find(c=>c.id===item.channel_id)?.name||'Salon inaccessible')} · Toutes les ${item.interval_minutes} min</p><p class="rm-summary">${html(item.content||'Annonce image')}</p><dl><div><dt>Prochaine publication</dt><dd>${item.enabled?html(date(item.next_at)):'—'}</dd></div><div><dt>Dernière publication</dt><dd>${html(date(item.last_sent_at))}</dd></div></dl>${item.status==='error'?'<p class="rm-error">'+html(item.last_error||'Envoi échoué')+'</p>':item.status==='sending'?'<p>Publication en cours ou résultat à confirmer.</p>':''}<div class="rm-actions"><button type="button" data-rm="edit" data-id="${html(item.id)}">Modifier</button><button type="button" data-rm="publish" data-id="${html(item.id)}" ${!item.enabled?'disabled':''}>Publier maintenant</button><button type="button" class="rm-danger" data-rm="delete" data-id="${html(item.id)}">Supprimer</button></div></article>`).join(''):'<p class="rm-empty">Aucune annonce enregistrée. Créez la première à droite.</p>';
  }
  function showEditor(){
   const c=current;
   editor.innerHTML=`<h2>${c.id?'Modifier l’annonce':'Nouvelle annonce'}</h2><form data-rm-form><label>Nom interne<input name="name" required maxlength="100" value="${html(c.name)}" placeholder="Ex. Voter pour le serveur"></label><label>Salon<select name="channelId" required><option value="">Choisir un salon Discord</option>${channels.map(ch=>`<option value="${html(ch.id)}" ${String(ch.id)===String(c.channel_id)?'selected':''}>#${html(ch.name)}</option>`).join('')}</select></label><label>Texte (2 000 caractères maximum)<textarea name="content" maxlength="2000" rows="5" placeholder="Votre annonce…">${html(c.content)}</textarea></label><label>Image (PNG, JPG, GIF, WebP · 3 Mio max.)<input type="file" name="image" accept="image/png,image/jpeg,image/gif,image/webp"></label><div class="rm-image" data-rm-preview></div><button type="button" data-rm="remove-image">Retirer l’image</button><div class="rm-section-title"><h3>Boutons liens</h3><button type="button" data-rm="add-button">+ Ajouter</button></div><div data-rm-buttons></div><div class="rm-frequency"><label>Fréquence<input name="frequency" type="number" min="1" step="1" required value="${c.interval_minutes%1440===0?c.interval_minutes/1440:c.interval_minutes%60===0?c.interval_minutes/60:c.interval_minutes}"></label><label>Unité<select name="unit"><option value="1" ${c.interval_minutes%60!==0?'selected':''}>Minutes</option><option value="60" ${c.interval_minutes%60===0&&c.interval_minutes%1440!==0?'selected':''}>Heures</option><option value="1440" ${c.interval_minutes%1440===0?'selected':''}>Jours</option></select></label></div><small>Minimum 5 minutes, maximum 365 jours. Première publication après l’intervalle ou via « Publier maintenant ».</small><label class="rm-check"><input name="enabled" type="checkbox" ${c.enabled?'checked':''}> Annonce active</label><label class="rm-check"><input name="replacePrevious" type="checkbox" ${c.replace_previous?'checked':''}> Actualiser le précédent message au lieu d’en publier un nouveau</label><small>En mode actualisation, un message supprimé est recréé. Les annonces distinctes sont indépendantes.</small><div class="rm-actions"><button type="submit" class="rm-primary">Enregistrer l’annonce</button><button type="button" data-rm="new">Annuler</button></div></form>`;
   drawButtons(c.buttons||[]);drawImage();
  }
  function drawButtons(buttons){
   const box=editor.querySelector('[data-rm-buttons]');
   box.innerHTML=buttons.map((b,i)=>`<div class="rm-button-row"><label>Libellé<input name="buttonLabel" required maxlength="80" value="${html(b.label)}" placeholder="Voter"></label><label>URL<input name="buttonUrl" type="url" required maxlength="512" value="${html(b.url)}" placeholder="https://…"></label><button type="button" data-rm="remove-button" data-index="${i}" aria-label="Retirer ce bouton">✕</button></div>`).join('');
   editor.querySelector('[data-rm="add-button"]').disabled=buttons.length>=5;
  }
  function formButtons(){const f=editor.querySelector('form');return [...f.querySelectorAll('[name=buttonLabel]')].map((e,i)=>({label:e.value,url:f.querySelectorAll('[name=buttonUrl]')[i].value}));}
  function drawImage(){
   const preview=editor.querySelector('[data-rm-preview]');if(!preview)return;preview.replaceChildren();
   const src=typeof imageChange==='string'?imageChange:imageChange===undefined&&current.has_image&&current.id?url({image:current.id}):'';
   editor.querySelector('[data-rm="remove-image"]').disabled=!src;
   if(src){const img=document.createElement('img');img.src=src;img.alt='Aperçu de l’annonce';preview.appendChild(img);}
  }
  function select(item){current={...item,buttons:[...(item.buttons||[])]};imageChange=undefined;readingImage=false;showEditor();}
  async function load(){const data=await request();if(!root.isConnected)return;if(guild&&data.guildId!==guild)throw Error('Le Discord sélectionné a changé. Rechargez la page.');guild=data.guildId;items=data.items||[];channels=data.channels||[];showList();showEditor();}
  function setBusy(b){working=b;root.setAttribute('aria-busy',String(b));root.querySelectorAll('button').forEach(el=>{if(b){el.dataset.wasDisabled=String(el.disabled);el.disabled=true;}else if(el.dataset.wasDisabled){el.disabled=el.dataset.wasDisabled==='true';delete el.dataset.wasDisabled;}});}
  async function run(body,msg){if(working)return;setBusy(true);try{await request(body);current=blank();imageChange=undefined;await load();notify(msg);}catch(e){notify(e.message,true);}finally{setBusy(false);}}
  root.addEventListener('click',async e=>{
   const b=e.target.closest('button[data-rm]');if(!b||working)return;const act=b.dataset.rm,id=b.dataset.id;
   if(act==='new')select(blank());
   if(act==='edit'){const item=items.find(i=>i.id===id);if(item)select(item);}
   if(act==='refresh'){setBusy(true);try{await load();notify('Liste actualisée.');}catch(e){notify(e.message,true);}finally{setBusy(false);}}
   if(act==='add-button'){const buttons=formButtons();if(buttons.length<5)drawButtons([...buttons,{label:'',url:''}]);}
   if(act==='remove-button')drawButtons(formButtons().filter((_,i)=>i!==Number(b.dataset.index)));
   if(act==='remove-image'){imageChange=null;editor.querySelector('[name=image]').value='';drawImage();}
   if(act==='delete'&&confirm('Supprimer cette programmation ? Le dernier message Discord reste visible.'))await run({action:'delete',id},'Annonce supprimée.');
   if(act==='publish'&&confirm('Programmer une publication maintenant dans le salon configuré ?'))await run({action:'publish',id},'Publication mise en file. Actualisez pour vérifier le résultat.');
  });
  root.addEventListener('change',e=>{
   if(e.target.name!=='image')return;
   const file=e.target.files?.[0];if(!file)return;
   if(file.size>MAX_IMAGE||!['image/png','image/jpeg','image/gif','image/webp'].includes(file.type)){notify('Image refusée : 3 Mio maximum, PNG/JPG/GIF/WebP.',true);e.target.value='';return;}
   const reader=new FileReader(),input=e.target;readingImage=true;
   reader.onload=()=>{if(!input.isConnected)return;readingImage=false;imageChange=reader.result;drawImage();notify('Image prête à être enregistrée.');};reader.onerror=()=>{readingImage=false;notify('Lecture de l’image impossible.',true);};reader.readAsDataURL(file);
  });
  root.addEventListener('submit',async e=>{
   if(!e.target.matches('[data-rm-form]'))return;e.preventDefault();if(working)return;if(readingImage){notify('Attendez la fin de la lecture de l’image.',true);return;}
   const f=new FormData(e.target),id=current.id||current.draft_id;
   const body={action:'save',id,updatedAt:current.updated_at,name:f.get('name'),content:f.get('content'),channelId:f.get('channelId'),intervalMinutes:Number(f.get('frequency'))*Number(f.get('unit')),enabled:f.has('enabled'),replacePrevious:f.has('replacePrevious'),buttons:formButtons()};
   if(imageChange!==undefined)body.image=imageChange;
   await run(body,'Annonce enregistrée.');
  });
  load().catch(e=>{list.textContent='Impossible de charger les annonces.';editor.textContent='';notify(e.message,true);});
 }
 window.CMDRecurring={mount};
})();
