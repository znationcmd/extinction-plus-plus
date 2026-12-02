export const NEURIA_COMPANION_CLIENT = String.raw`(()=>{
  const feed=document.getElementById("feed");
  const input=document.getElementById("message");
  const composer=document.querySelector("main > form");
  const menuToggle=document.getElementById("menuToggle");
  const toolsToggle=composer?.querySelector('[aria-label="Ouvrir les outils"]');
  if(!feed||!input||!composer||!menuToggle||!toolsToggle||document.getElementById("neuria-companion-nav"))return;

  const nameKey="cmd-neuria-companion-name";
  const defaultName="NEURIA";
  let name=defaultName;
  try{name=localStorage.getItem(nameKey)||defaultName}catch{}

  const style=document.createElement("style");
  style.textContent=[
    "body{--neuria-dock-height:calc(64px + env(safe-area-inset-bottom,0px));padding-bottom:var(--neuria-dock-height)}",
    "main > form{bottom:var(--neuria-dock-height)!important}",
    "#neuria-companion-nav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);z-index:6;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;width:min(100%,580px);box-sizing:border-box;padding:5px 8px calc(5px + env(safe-area-inset-bottom,0px));background:#191229f5;border:1px solid #705994;border-radius:20px 20px 0 0;backdrop-filter:blur(14px)}",
    "#neuria-companion-nav button{min-height:48px;display:grid;place-items:center;gap:2px;padding:4px 2px;background:transparent;color:#e5d7fa;border:0;border-radius:12px;font-size:12px}",
    "#neuria-companion-nav button[aria-current='true']{background:#402962;color:#fff}",
    "#neuria-companion-nav button span:first-child{font-size:20px;line-height:1}",
    "#neuria-companion{margin:12px 0;padding:16px;border:1px solid #7d58b7;border-radius:16px;background:linear-gradient(125deg,#33214d,#181326 62%);color:#f5edff}",
    "#neuria-companion[hidden]{display:none}",
    "body[data-neuria-companion-open] > header{display:none!important}",
    "body[data-neuria-companion-open] > main{min-height:calc(100dvh - var(--neuria-dock-height));padding-top:max(12px,env(safe-area-inset-top,0px))}",
    "body[data-neuria-companion-open] #feed{min-height:12vh}",
    "#neuria-companion .avatar{width:64px;height:64px;font-size:32px}",
    "#neuria-companion [data-voice-status]{min-height:1.4em}",
    "#neuria-companion .identity{display:flex;align-items:center;gap:14px}",
    "#neuria-companion .avatar{width:44px;height:44px;flex:none;display:grid;place-items:center;border:1px solid #dfb5ff;border-radius:12px 4px 12px 4px;background:linear-gradient(145deg,#8e52d1,#32204b);color:white;box-shadow:0 0 14px #b277e866;font-size:23px}",
    "#neuria-companion h2{margin:0;font-size:19px;overflow-wrap:anywhere}",
    "#neuria-companion p{margin:8px 0;color:#e4d3f8}",
    "#neuria-companion .actions,#neuria-companion .rename{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}",
    "#neuria-companion .rename[hidden]{display:none}",
    "#neuria-companion .rename input{border:1px solid #9675ba;border-radius:8px;background:#1a1027;color:white;padding:8px;min-width:120px}",
    "#neuria-companion button:focus-visible,#neuria-companion-nav button:focus-visible{outline:2px solid #e3c2ff;outline-offset:2px}"
  ].join("\n");
  document.head.append(style);

  const panel=document.createElement("section");
  panel.id="neuria-companion";
  panel.hidden=true;
  panel.setAttribute("aria-labelledby","neuria-companion-name");
  panel.innerHTML='<div class="identity"><span class="avatar" aria-hidden="true">✦</span><h2 id="neuria-companion-name"></h2></div><p>Une question, un projet à organiser ou une idée à développer ? Écris-moi ici.</p><div class="actions"><button type="button" data-talk>Écrire un message</button><button type="button" data-voice>Conversation vocale</button><button type="button" data-rename>Personnaliser le nom</button></div><div data-voice-panel hidden><p data-voice-status role="status"></p><div class="actions"><button type="button" data-repeat hidden>Écouter la réponse</button></div></div><div class="rename" hidden><label for="neuria-companion-input">Nom de l’assistant</label><input id="neuria-companion-input" maxlength="32" required><button type="button" data-save>Enregistrer</button><button type="button" data-cancel>Annuler</button></div>';
  feed.before(panel);
  const title=panel.querySelector("h2");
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
    voice.textContent="Conversation vocale";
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
    voice.textContent="Terminer la conversation";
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
  panel.querySelector("[data-talk]").onclick=()=>input.focus();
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
    rename.hidden=true;
    panel.querySelector("[data-rename]").focus();
  }
  panel.querySelector("[data-save]").onclick=saveName;
  nameInput.addEventListener("keydown",event=>{if(event.key==="Enter")saveName()});

  const nav=document.createElement("nav");
  nav.id="neuria-companion-nav";
  nav.setAttribute("aria-label","Navigation rapide NEURIA");
  function button(icon,label,action){
    const button=document.createElement("button");
    button.type="button";
    const glyph=document.createElement("span");
    glyph.setAttribute("aria-hidden","true");
    glyph.textContent=icon;
    const caption=document.createElement("span");
    caption.textContent=label;
    button.append(glyph,caption);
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
    if(open)panel.scrollIntoView({block:"nearest"});
  }
  const home=button("⌂","Accueil",()=>{showAssistant(false);input.focus()});
  home.setAttribute("aria-current","true");
  const assistant=button("✦","Assistant",()=>showAssistant(panel.hidden));
  assistant.setAttribute("aria-controls",panel.id);
  assistant.setAttribute("aria-expanded","false");
  button("▤","Discussions",()=>{showAssistant(false);menuToggle.click()});
  button("▦","Outils",()=>toolsToggle.click());
  document.body.append(nav);
})();`;
