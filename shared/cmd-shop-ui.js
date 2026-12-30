'use strict';
const {ChannelType,ActionRowBuilder:Row,ButtonBuilder:Button,ButtonStyle:Style,StringSelectMenuBuilder:Select,EmbedBuilder,ModalBuilder:Modal,TextInputBuilder:Input,TextInputStyle}=require('discord.js');
const catalog=require('../dashboard/lib/cmd-shop.cjs');
const row=(...components)=>new Row().addComponents(...components);
const button=(id,label,style=Style.Secondary)=>new Button().setCustomId(id).setLabel(label).setStyle(style);
const scope=require('../dashboard/lib/dayz-scope.cjs'),crypto=require('node:crypto'),pageSize=15;
function list(db,g,entry,category){return (db.guilds?.[g]?.shop||[]).filter(x=>x.cmdCatalog&&!x.hidden&&scope.itemAllowed(db,g,x)&&(!entry||(x.game===entry.game&&scope.mapKey(x.map)===scope.mapKey(entry.map)&&String(x.serverId||x.server||'')===entry.server))&&(!category||x.category===category));}
function choices(db,g){const entries=new Map();for(const i of list(db,g)){const game=scope.game(i),map=scope.mapName(i.map),server=String(i.serverId||i.server||'');if(!game||!map)continue;const token=crypto.createHash('sha256').update([game,scope.mapKey(map),server].join('|')).digest('hex').slice(0,12);entries.set(token,{token,game,map,server,name:i.server||map});}return [...entries.values()].sort((a,b)=>a.map.localeCompare(b.map,'fr')||a.name.localeCompare(b.name,'fr'));}
function choice(db,g,m){const entries=choices(db,g);if(m==='0'||m==='1'){const old=entries.filter(e=>e.game==='dayz_ps'&&e.map===(m==='0'?'Sakhal':'Nasdara'));return old.length===1?old[0]:null;}return entries.find(e=>e.token===String(m))||null;}
function link(url,label){try{const u=new URL(url);if(u.protocol==='https:')return new Button().setStyle(Style.Link).setLabel(label).setURL(u.toString());}catch{}return null;}
function root(db,g,url){
 const entries=choices(db,g),platforms=scope.KEYS.filter(p=>entries.some(e=>e.game===p));
 const buttons=platforms.map(p=>button('cmdshop:platform:'+p+':0',scope.PLATFORMS[p],Style.Primary));
 const web=link(url,'🗺️ Choisir ma livraison');if(web)buttons.push(web);
 return {embeds:[new EmbedBuilder().setColor(0x9b2626).setTitle('🛒 SHOP DAYZ — EXTINCTION++ RSS').setDescription(platforms.length?'Choisis ta plateforme, puis ta carte et ton serveur. Seuls les articles validés sont achetables.':'Aucun catalogue publié sur les plateformes et cartes sélectionnées.')],components:buttons.length?[row(...buttons)]:[],allowedMentions:{parse:[]}};
}
function platformPage(db,g,p,page=0){const entries=choices(db,g).filter(e=>e.game===p),count=Math.max(1,Math.ceil(entries.length/25));if(!entries.length)throw Error('Aucun catalogue pour cette plateforme. Recharge le shop.');page=Math.min(count-1,Math.max(0,Number(page)||0));const options=entries.slice(page*25,(page+1)*25).map(e=>({label:e.map.slice(0,100),value:e.token,description:String(e.name).slice(0,100)}));return {embeds:[new EmbedBuilder().setColor(0x9b2626).setTitle('🛒 SHOP — '+scope.PLATFORMS[p]).setDescription('Choisis la carte et le serveur.')],components:[row(new Select().setCustomId('cmdshop:choose').setPlaceholder('Carte / serveur').addOptions(options)),row(button('cmdshop:platform:'+p+':'+(page-1),'Précédent').setDisabled(page===0),button('cmdshop:platform:'+p+':'+(page+1),'Suivant').setDisabled(page+1>=count),button('cmdshop:home','Autre plateforme'))],allowedMentions:{parse:[]}};}
function groups(db,g,m){const entry=choice(db,g,m);if(!entry)throw Error('Carte ou serveur non sélectionné. Recharge le shop.');const map=entry.map,options=catalog.categories.map((cat,i)=>({label:cat,value:String(i),description:list(db,g,entry,cat).length+' variantes'})).filter(o=>list(db,g,entry,catalog.categories[Number(o.value)]).length);
 if(!map||!options.length)throw Error('Catalogue introuvable pour cette carte.');
 return {embeds:[new EmbedBuilder().setColor(0x9b2626).setTitle('🛒 SHOP — '+scope.PLATFORMS[entry.game]+' / '+map).setDescription('Sélectionne ta catégorie.')],components:[row(new Select().setCustomId('cmdshop:category:'+m).setPlaceholder('Choisir une catégorie').addOptions(options)),row(button('cmdshop:home','Autre carte'),button('cmdshop:vehicles:'+m,'🚗 Shop véhicules'))],allowedMentions:{parse:[]}};
}
function page(db,g,m,c,p){
 const entry=choice(db,g,m),map=entry?.map,cat=catalog.categories[c];if(!map||!cat)throw Error('Catégorie introuvable.');
 const entries=list(db,g,entry,cat);const count=Math.max(1,Math.ceil(entries.length/pageSize));p=Math.min(count-1,Math.max(0,Number(p)||0));const batch=entries.slice(p*pageSize,(p+1)*pageSize);
 const options=batch.map(x=>({label:x.name.slice(0,100),value:x.id,description:(catalog.formatPrice(x.price)+' · '+(catalog.effective(db,g,x).available?'Disponible':'En attente')).slice(0,100)}));
 const text=batch.map(x=>(catalog.effective(db,g,x).available?'🟢':'🟠')+' **'+x.name.slice(0,80)+'** — '+catalog.formatPrice(x.price)).join('\n');
 const components=[];if(options.length)components.push(row(new Select().setCustomId('cmdshop:item:'+m+':'+c+':'+p).setPlaceholder('Voir un article et son image').addOptions(options)));
 components.push(row(button('cmdshop:page:'+m+':'+c+':'+(p-1),'Précédent').setDisabled(p===0),button('cmdshop:page:'+m+':'+c+':'+(p+1),'Suivant').setDisabled(p+1>=count),button('cmdshop:map:'+m,'Catégories')));
 return {embeds:[new EmbedBuilder().setColor(0x9b2626).setTitle(scope.PLATFORMS[entry.game]+' / '+map+' — '+cat).setDescription(text||'Aucun article.').setFooter({text:'Page '+(p+1)+'/'+count+' · 🟢 Disponible · 🟠 En attente'})],components,allowedMentions:{parse:[]}};
}
function quantityMax(item){try{return catalog.maxQuantity(item);}catch{return 1;}}
function detail(db,g,m,c,p,id,qty=1){
 const entry=choice(db,g,m);if(!entry)throw Error('Carte ou serveur non sélectionné.');const item=list(db,g,entry,catalog.categories[c]).find(x=>x.id===id);if(!item)throw Error('Article introuvable.');
 const state=catalog.effective(db,g,item),max=quantityMax(item);if(!Number.isInteger(qty)||qty<1||qty>max)throw Error('Quantité maximale : '+max+' lot(s).');const order=catalog.withQuantity(item,qty),em=new EmbedBuilder().setColor(state.available?0x247765:0xb88635).setTitle(item.name.slice(0,256)).setDescription('**'+catalog.formatPrice(order.price)+'** · '+item.map+' · '+qty+' lot(s)'+'\n'+(state.available?'🟢 '+state.reason:'🟠 '+state.reason+' — aucun débit possible.'));
 if(item.className){em.setImage(catalog.imageUrl(item.className));em.addFields({name:'Classe DayZ / Nitrado',value:item.className});}if(item.cmdVehicle)em.addFields({name:'Respawn CE',value:'Persistance sans suppression au redémarrage par le bot. Réapparition CE au point initial après destruction (délai : '+item.vehicleRestockSeconds+' s). /vehicule commandes · /annuler commande-vehicule.'});
 const controls=[button('cmdshop:page:'+m+':'+c+':'+p,'Retour')];
 if(state.available&&!item.cmdVehicle){controls.unshift(button('cmdshop:buy:'+item.id+':'+item.price+':'+qty,'Confirmer · '+catalog.formatPrice(order.price),Style.Success));}if(max>1)controls.unshift(button('cmdshop:qty:'+m+':'+c+':'+p+':'+item.id,'Quantité : '+qty,Style.Primary));
 const ref=link(catalog.sourceUrl(item.className),'Image / fiche DayZ');if(ref)controls.push(ref);
 if(state.available&&item.cmdVehicle)em.addFields({name:'Commander',value:'Choisis un point X/Z sur le shop web, puis copie la commande /shop buy. Un seul véhicule permanent par commande.'});
 if(state.available&&!item.cmdVehicle)em.addFields({name:'Livraison',value:'Dernière position connue de ton personnage lié. Les objets apparaissent au sol. Pour choisir un point, ouvre le shop web ; sur les cartes au sol validées, seuls X et Z sont nécessaires.'});
 return {embeds:[em],components:[row(...controls)],allowedMentions:{parse:[]}};
}
async function openQuantity(i,staff=false){const [,action,m,c,p,itemId]=(i.customId||'').split(':');if(!i.guildId||action!=='qty'||!/^cmd-[a-f0-9]{18}$/.test(itemId||'')||!/^([01]|[a-f0-9]{12})$/.test(m||'')||![c,p].every(x=>/^\d+$/.test(x||'')))throw Error('Sélection invalide.');await i.showModal(new Modal().setCustomId((staff?'adminshop:':'cmdshop:')+'qtysubmit:'+m+':'+c+':'+p+':'+itemId).setTitle('Nombre de lots').addComponents(row(new Input().setCustomId('qty').setLabel('Quantité (lots, selon article)').setStyle(TextInputStyle.Short).setRequired(true).setValue('1').setMaxLength(3))));return true;}
const update=(i,payload)=>i.deferred?i.editReply(payload):i.update(payload);
function staffPayload(payload){return {...payload,embeds:payload.embeds.map(e=>{const d=e.toJSON();return {...d,title:('STAFF · 0 € — '+d.title).slice(0,256),description:d.description?.replaceAll('/shop buy','/shop-admin acheter'),fields:d.fields?.map(f=>({...f,value:f.value.replaceAll('/shop buy','/shop-admin acheter')}))};}),components:payload.components.map(r=>{const d=r.toJSON();return {...d,components:d.components.map(c=>c.custom_id?.startsWith('cmdshop:')?{...c,custom_id:c.custom_id.replace(/^cmdshop:/,'adminshop:')}:c)};})};}
async function handle(i,db,url,staff=false){
 if(!i.guildId)return false;const id=staff?(i.customId||'').replace(/^adminshop:/,'cmdshop:'):i.customId||'',g=i.guildId;
 const respond=payload=>update(i,staff?staffPayload(payload):payload);
 if(id==='panel_shop'&&list(db,g).length){await i.reply({...root(db,g,url),ephemeral:true});return true;}
 if(!id.startsWith('cmdshop:')||id.startsWith('cmdshop:buy:'))return false;
 const [,action,m,c,p,itemId]=id.split(':');let payload;
 if(action==='qty')return openQuantity(i,staff);
 if(action==='qtysubmit'){const raw=i.fields.getTextInputValue('qty');if(!/^\d{1,3}$/.test(raw))throw Error('Quantité invalide.');payload=detail(db,g,m,Number(c),Number(p),itemId,Number(raw));await respond(payload);return true;}
 if(action==='vehicles'){const cat=catalog.categories.indexOf('Véhicules');payload=page(db,g,m,cat,0);await respond(payload);return true;}
 if(action==='platform')payload=platformPage(db,g,m,c);else if(action==='choose')payload=groups(db,g,i.values?.[0]);else if(action==='home')payload=root(db,g,url);else if(action==='map')payload=groups(db,g,m);else if(action==='category')payload=page(db,g,m,Number(i.values?.[0]),0);else if(action==='page')payload=page(db,g,m,Number(c),Number(p));else if(action==='item')payload=detail(db,g,m,Number(c),Number(p),i.values?.[0]);else throw Error('Action inconnue.');
 await respond(payload);return true;
}
async function publishPanel(guild,db,url){
 const g=guild.id,cfg=db.guilds?.[g];if(!cfg||!list(db,g).length)return false;
 const channels=await guild.channels.fetch();const known=cfg.cmdShopPanel||{};
 const ch=channels.get('1438662871419453713');
 const valid=x=>x?.guildId===g&&x.type===ChannelType.GuildText;
 if(!valid(ch))throw Error('Nouveau salon Shop Discord inaccessible.');
 const title='🛒 CMD EXTINCTION — SHOP DAYZ';
 const btns=[];const web=link(url,'🛒 Shop — choisir ma livraison');if(web)btns.push(web);btns.push(button('panel_shop','📱 Catalogue Discord',Style.Secondary));
 const payload={embeds:[new EmbedBuilder().setColor(0x9b2626).setTitle(title).setDescription(choices(db,g).map(e=>scope.PLATFORMS[e.game]+' — '+e.map).filter((n,i,a)=>a.indexOf(n)===i).join(' · ').slice(0,1000)+' · Toutes les catégories, prix et images DayZ.\nOuvre le shop pour choisir la carte, le point de livraison et les articles. Tu peux aussi consulter le catalogue dans Discord.\n🟢 Disponible · 🟠 Livraison en attente de validation. Aucun débit pour les articles indisponibles.')],components:[row(...btns)],allowedMentions:{parse:[]}};
 let msg=known.channelId===ch.id&&known.messageId?await ch.messages.fetch(known.messageId).catch(()=>null):null;
 if(msg?.author?.id!==guild.client.user.id)msg=null;
 if(!msg){const recent=await ch.messages.fetch({limit:50});msg=recent.find(x=>x.author.id===guild.client.user.id&&x.embeds?.[0]?.title===title);}
 if(msg)await msg.edit(payload);else msg=await ch.send(payload);
 if(!msg.pinned)await msg.pin().catch(()=>{});
 const verified=await ch.messages.fetch({message:msg.id,force:true}).catch(()=>null);
 if(!verified?.pinned)throw Error('Épinglage du nouveau panneau non confirmé.');
 if(known.channelId&&known.channelId!==ch.id&&known.messageId){
  const previous=channels.get(known.channelId);const old=valid(previous)?await previous.messages.fetch(known.messageId).catch(()=>null):null;
  if(old?.author?.id===guild.client.user.id&&old.embeds?.[0]?.title===title&&old.pinned){try{await old.unpin();console.log('RSS CMD shop ancien panneau désépinglé '+known.channelId);}catch{console.warn('RSS CMD shop ancien panneau : désépinglage non confirmé');}}
 }
 cfg.cmdShopPanel={channelId:ch.id,messageId:msg.id};
 console.log('RSS CMD shop panneau '+ch.id+'/'+msg.id+' épinglé='+Boolean(verified?.pinned));
 return true;
}
module.exports={root,staffPayload,handle,openQuantity,list,detail,page,groups,publishPanel};
