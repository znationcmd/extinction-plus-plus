export const NEURIA_COMPANION_CLIENT = String.raw`(()=>{
  const feed=document.getElementById("feed");
  const input=document.getElementById("message");
  const composer=document.querySelector("main > form");
  const menuToggle=document.getElementById("menuToggle");
  const toolsToggle=composer?.querySelector('[aria-label="Ouvrir les outils"]');
  if(!feed||!input||!composer||!menuToggle||!toolsToggle||document.getElementById("neuria-companion-nav"))return;

  const nameKey="cmd-neuria-companion-name";
  const defaultName="Dot";
  let name=defaultName;
  try{name=localStorage.getItem(nameKey)||defaultName}catch{}

  const style=document.createElement("style");
  style.textContent=[
    "body{--neuria-dock-height:calc(65px + env(safe-area-inset-bottom,0px));padding-bottom:var(--neuria-dock-height)}",
    "main > form{bottom:var(--neuria-dock-height)!important}",
    "#cmd-world-language-root{bottom:calc(var(--neuria-dock-height) + 10px)!important}",
    "#neuria-companion-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);z-index:6;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;width:min(100%,560px);box-sizing:border-box;padding:5px 8px calc(5px + env(safe-area-inset-bottom,0px));background:#191229f5;border:1px solid #705994;border-radius:20px 20px 0 0}",
    "body #neuria-companion-nav button{min-height:48px;display:grid;place-items:center;gap:2px;padding:4px 2px!important;background:transparent!important;color:#e5d7fa!important;border:0!important;box-shadow:none!important;border-radius:12px!important;font:600 12px system-ui!important}",
    "body #neuria-companion-nav button[aria-current='true']{background:#402962!important;color:white!important}",
    "#neuria-companion-nav svg{display:block;width:27px;height:27px;pointer-events:none}",
    "#neuria-companion-nav button[aria-current='true'] .home-icon{fill:currentColor}",
    "#neuria-companion[hidden],#neuria-companion [hidden]{display:none!important}",
    "body[data-neuria-companion-open]{background:#f7f5fc!important;color:#25173e!important}",
    "body[data-neuria-companion-open]::before,body[data-neuria-companion-open] > header,body[data-neuria-companion-open] #cmd-world-language-root,body[data-neuria-companion-open] main > aside{display:none!important}",
    "body[data-neuria-companion-open] > main{width:min(100%,640px)!important;box-sizing:border-box;min-height:calc(100dvh - var(--neuria-dock-height));padding:max(12px,env(safe-area-inset-top,0px)) 16px 8px!important}",
    "#neuria-companion{margin:0;padding:16px 0 4px;color:#25173e}",
    "#neuria-companion .identity{position:relative;display:grid;justify-items:center;gap:10px;padding:4px 0 16px}",
    "#neuria-companion .avatar{position:relative;display:grid;place-items:center;width:88px;height:78px;border:1px solid #ac91d3;border-radius:49% 49% 44% 43% / 56% 55% 40% 40%;background:radial-gradient(ellipse at 29% 21%,#fff9ff 2%,#e6d7f9 24%,#ba9de7 63%,#9874ce 85%);box-shadow:inset -6px -9px 13px #65429730,0 8px 17px #9071ba37}",
    "#neuria-companion .avatar::after{content:'';position:absolute;inset:auto 11px 9px;width:11px;height:4px;border-radius:100%;background:#e8cfff9c;transform:rotate(-18deg)}",
    "#neuria-companion .avatar-face{display:flex;align-items:center;gap:12px;padding-top:3px}",
    "#neuria-companion .avatar-face i{display:block;width:9px;height:13px;border-radius:50%;background:#302046;box-shadow:inset 1px 2px 2px #ffffff38}",
    "body #neuria-companion button{background:#eee7fa!important;color:#352151!important;border:1px solid #d5c6e7!important;border-radius:12px!important;box-shadow:none!important;font:600 13px system-ui!important;padding:9px 12px!important;min-height:42px}",
    "body #neuria-companion [data-voice]{position:absolute;right:0;top:8px;background:#573392!important;color:white!important}",
    "body #neuria-companion [data-rename]{min-height:40px;background:#eee7fa!important;border-color:#d5c6e7!important;border-radius:999px!important;padding:6px 17px!important;font-size:18px!important;max-width:min(65vw,280px);overflow-wrap:anywhere}",
    "#neuria-companion h2{margin:0;font:700 22px system-ui;text-align:center;overflow-wrap:anywhere}",
    "#neuria-companion .intro{background:#ebe4f6;padding:12px 15px;border-radius:4px 17px 17px 17px;width:fit-content;max-width:92%;margin:0 0 8px;font-size:15px}",
    "#neuria-companion .actions,#neuria-companion .rename{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px}",
    "#neuria-companion .rename input{border:1px solid #9675ba;border-radius:8px;background:white;color:#25173e;padding:8px;min-width:120px}",
    "#neuria-companion button:focus-visible,#neuria-companion-nav button:focus-visible{outline:2px solid #9a6fe0;outline-offset:2px}",
    "body[data-neuria-companion-open] main #feed{min-height:0!important;padding:8px 0 12px!important}",
    "body[data-neuria-companion-open] #feed:empty:before{content:none!important}",
    "body[data-neuria-companion-open] #feed .bot{color:#291b43!important;background:#ebe4f6!important;border-color:#d6c6ec!important}",
    "body[data-neuria-companion-open] #feed .me{color:white!important;background:#6845a5!important}",
    "body[data-neuria-companion-open] main > form{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:8px!important;margin:0!important;padding:6px 8px!important;background:#fff!important;border:1px solid #d4c6e6!important;border-radius:20px!important;box-shadow:none!important;width:100%!important}",
    "body[data-neuria-companion-open] main > form > :not(#message):not(#send){display:none!important}",
    "body[data-neuria-companion-open] main > form > #message{flex:1 1 0%!important;width:auto!important;min-width:0!important;color:#25173e!important;background:transparent!important;border:0!important}",
    "body[data-neuria-companion-open] main > form > #send{flex:0 0 auto!important;min-width:0!important;width:auto!important;margin:0!important;padding:8px 12px!important;color:white!important;background:#573392!important;border:0!important;border-radius:12px!important;box-shadow:none!important}",
    "body[data-neuria-companion-open] #neuria-companion-nav{background:#fff!important;border-color:#ded5ee!important}",
    "body[data-neuria-companion-open] #neuria-companion-nav button{color:#3a2a54!important}",
    "body[data-neuria-companion-open] #neuria-companion-nav button[aria-current='true']{background:#e8ddf6!important;color:#3b205f!important}"
  ].join("\n");
  document.head.append(style);

  const panel=document.createElement("section");
  panel.id="neuria-companion";
  panel.hidden=true;
  panel.setAttribute("aria-labelledby","neuria-companion-name");
  panel.innerHTML='<div class="identity"><div class="avatar" aria-hidden="true"><span class="avatar-face"><i></i><i></i></span></div><h2 id="neuria-companion-name"><button type="button" data-rename title="Changer le nom"></button></h2><button type="button" data-voice aria-label="Conversation vocale">Parler</button></div><p class="intro">Salut ! Je suis ton assistant dans CMD NEURIA. Tu peux m’écrire ou me parler.</p><div data-voice-panel hidden><p data-voice-status role="status"></p><div class="actions"><button type="button" data-repeat hidden>Écouter la réponse</button></div></div><div class="rename" hidden><label for="neuria-companion-input">Nom de l’assistant</label><input id="neuria-companion-input" maxlength="32" required><button type="button" data-save>Enregistrer</button><button type="button" data-cancel>Annuler</button></div>';
  feed.before(panel);
  const title=panel.querySelector("[data-rename]");
  const rename=panel.querySelector(".rename");
  const nameInput=rename.querySelector("input");
  title.textContent=name;
  const voice=panel.querySelector("[data-voice]");
  const voicePanel=panel.querySelector("[data-voice-panel]");
  const voiceStatus=panel.querySelector("[data-voice-status]");
  const repeat=panel.querySelector("[data-repeat]");
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  const synth=window.speechSynthesis;
  const Utterance=window.SpeechSynthesisUtterance;
  const send=document.getElementById("send");
  let active=false, recognition=null, pending=null, lastReply="", session=0;
  let language="fr-FR";
  const isWork=()=>sessionStorage.getItem("neuria-mode")==="work";
  const setStatus=text=>{voiceStatus.textContent=text};
  function stop(message){
    active=false;
    session++;
    pending=null;
    const listen=recognition;
    recognition=null;
    listen?.abort();
    synth?.cancel();
    voice.textContent="Parler";
    voice.setAttribute("aria-label","Conversation vocale");
    voice.setAttribute("aria-pressed","false");
    if(message)setStatus(message);
  }
  function listen(){
    if(!active)return;
    const current=new Recognition();
    recognition=current;
    current.lang=language;
    current.interimResults=false;
    let sent=false;
    current.onresult=event=>{
      if(!active||recognition!==current||sent)return;
      const transcript=event.results[0]?.[0]?.transcript?.trim();
      if(!transcript)return;
      if(isWork()){stop("Repasse en mode Chat pour continuer la conversation vocale.");return}
      if(send?.disabled||input.value.trim()){
        stop("Le champ de message est occupé. Termine ton message puis relance la voix.");
        return;
      }
      sent=true;
      input.value=transcript;
      setStatus("NEURIA prépare sa réponse…");
      composer.requestSubmit(send||undefined);
    };
    current.onerror=event=>{
      if(recognition!==current)return;
      stop(event.error==="not-allowed"?"Autorise le microphone dans ton navigateur pour parler à NEURIA.":"La dictée a été interrompue. Appuie pour reprendre.");
    };
    current.onend=()=>{
      if(recognition!==current)return;
      recognition=null;
      if(active&&!sent)stop("Aucune phrase détectée. Appuie pour reprendre.");
    };
    try{current.start();setStatus("Je t’écoute…")}
    catch{stop("Le microphone n’a pas pu démarrer. Appuie pour réessayer.")}
  }
  function speak(text,next){
    const currentSession=session;
    const utterance=new Utterance(text);
    utterance.lang=language;
    utterance.onend=()=>{if(currentSession===session)next?.()};
    utterance.onerror=()=>{
      if(currentSession!==session)return;
      stop("La lecture automatique a été interrompue. Appuie sur Écouter la réponse.");
    };
    synth.cancel();
    synth.speak(utterance);
  }
  composer.addEventListener("submit",()=>{
    if(!active||!input.value.trim())return;
    pending={chat:window.neuriaGetActiveChatId?.(),existing:new Set(feed.children)};
  },true);
  new MutationObserver(records=>{
    if(!pending)return;
    if(window.neuriaGetActiveChatId?.()!==pending.chat){stop();return}
    const reply=records.flatMap(record=>Array.from(record.addedNodes)).find(node=>
      node.parentNode===feed&&node.matches?.(".bubble.bot")&&node.dataset.neuriaResponse!==undefined&&node.dataset.neuriaTool!=="true"&&!pending.existing.has(node));
    if(!reply)return;
    pending=null;
    lastReply=(reply.dataset.neuriaMessageText||reply.textContent||"").trim();
    if(!lastReply){stop();return}
    repeat.hidden=false;
    setStatus("NEURIA te répond…");
    speak(lastReply,listen);
  }).observe(feed,{childList:true});
  voice.setAttribute("aria-pressed","false");
  voice.onclick=()=>{
    voicePanel.hidden=false;
    if(active){stop("Conversation vocale terminée.");return}
    if(!Recognition||!synth||!Utterance){
      setStatus("Ce navigateur ne permet pas la conversation vocale.");
      return;
    }
    if(send?.disabled||input.value.trim()){
      setStatus("Termine ton message en cours avant de lancer la voix.");
      return;
    }
    if(isWork())document.getElementById("neuriaMessageMode")?.click();
    if(isWork()){setStatus("Passe en mode Chat pour démarrer la conversation vocale.");return}
    language=document.querySelector("#aiLanguage")?.value||"fr-FR";
    active=true;
    session++;
    voice.textContent="Terminer";
    voice.setAttribute("aria-label","Terminer la conversation");
    voice.setAttribute("aria-pressed","true");
    listen();
  };
  repeat.onclick=()=>{
    if(!lastReply)return;
    if(active)stop();
    setStatus("Lecture de la réponse…");
    speak(lastReply,()=>setStatus("Lecture terminée."));
  };
  window.addEventListener("pagehide",()=>stop());
  panel.querySelector("[data-rename]").onclick=()=>{
    rename.hidden=false;
    nameInput.value=name;
    nameInput.focus();
    nameInput.select();
  };
  panel.querySelector("[data-cancel]").onclick=()=>{rename.hidden=true;panel.querySelector("[data-rename]").focus()};
  function saveName(){
    name=nameInput.value.trim()||defaultName;
    try{localStorage.setItem(nameKey,name)}catch{}
    title.textContent=name;
    input.placeholder="Écris à "+name;
    rename.hidden=true;
    panel.querySelector("[data-rename]").focus();
  }
  panel.querySelector("[data-save]").onclick=saveName;
  nameInput.addEventListener("keydown",event=>{if(event.key==="Enter")saveName()});

  const nav=document.createElement("nav");
  nav.id="neuria-companion-nav";
  nav.setAttribute("aria-label","Navigation rapide NEURIA");
  const icons={
    home:'<path class="home-icon" fill-rule="evenodd" d="M3.3 10.1 10.6 4a2.1 2.1 0 0 1 2.8 0l7.3 6.1v8.4a1.8 1.8 0 0 1-1.8 1.8h-4.1v-5a2.8 2.8 0 0 0-5.6 0v5H5.1a1.8 1.8 0 0 1-1.8-1.8Z"/>',
    assistant:'<path d="M5 8.3 7 4.9l3.8-.8 2-1.4 4 1.6 2 3.2 2 2.3-.4 4-2.1 2.2-1.3 3.4-3.5 1.4-3.7-1.1-3.5-.8L4 15l-1-3.6Z"/><path d="M8 11.6q1.5-2 3 0m3-1q1.5-2 3 0"/>',
    discussions:'<rect x="3.3" y="7" width="12.2" height="13.8" rx="2.8" transform="rotate(-8 9.4 13.9)"/><path d="m9.2 6.9.9-2.7a2.5 2.5 0 0 1 3.1-1.6l6.5 2.1a2.5 2.5 0 0 1 1.6 3.1l-2.8 8.7a2.5 2.5 0 0 1-2.6 1.7"/>',
    tools:'<circle cx="7.5" cy="7.5" r="3"/><circle cx="16.5" cy="7.5" r="3"/><circle cx="7.5" cy="16.5" r="3"/><circle cx="16.5" cy="16.5" r="3"/>'
  };
  function button(icon,label,action){
    const button=document.createElement("button");
    button.type="button";
    button.setAttribute("aria-label",label);
    button.title=label;
    button.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[icon]+'</svg>';
    button.onclick=action;
    nav.append(button);
    return button;
  }
  function showAssistant(open){
    if(!open&&active)stop("Conversation vocale terminée.");
    document.body.toggleAttribute("data-neuria-companion-open",open);
    panel.hidden=!open;
    assistant.setAttribute("aria-expanded",String(open));
    assistant.setAttribute("aria-current",String(open));
    home.setAttribute("aria-current",String(!open));
    if(open){
      if(isWork())document.getElementById("neuriaMessageMode")?.click();
      input.placeholder="Écris à "+name;
      panel.scrollIntoView({block:"start"});
    }else{
      input.placeholder=isWork()?"Demander une tâche à NEURIA Work…":"Demandez à NEURIA…";
    }
    try{sessionStorage.setItem("neuria-companion-open",open?"yes":"no")}catch{}
  }
  const home=button("home","Accueil",()=>{showAssistant(false);input.focus()});
  home.setAttribute("aria-current","true");
  const assistant=button("assistant","Assistant",()=>showAssistant(panel.hidden));
  assistant.setAttribute("aria-controls",panel.id);
  assistant.setAttribute("aria-expanded","false");
  button("discussions","Discussions",()=>{showAssistant(false);menuToggle.click()});
  button("tools","Outils",event=>{event.stopPropagation();showAssistant(false);toolsToggle.click()});
  document.body.append(nav);
  try{if(sessionStorage.getItem("neuria-companion-open")==="yes")showAssistant(true)}catch{}
})();`;
