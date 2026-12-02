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
  panel.innerHTML='<div class="identity"><span class="avatar" aria-hidden="true">✦</span><h2 id="neuria-companion-name"></h2></div><p>Une question, un projet à organiser ou une idée à développer ? Écris-moi ici.</p><div class="actions"><button type="button" data-talk>Écrire un message</button><button type="button" data-mic>Dicter</button><button type="button" data-rename>Personnaliser le nom</button></div><div class="rename" hidden><label for="neuria-companion-input">Nom de l’assistant</label><input id="neuria-companion-input" maxlength="32" required><button type="button" data-save>Enregistrer</button><button type="button" data-cancel>Annuler</button></div>';
  feed.before(panel);
  const title=panel.querySelector("h2");
  const rename=panel.querySelector(".rename");
  const nameInput=rename.querySelector("input");
  const mic=panel.querySelector("[data-mic]");
  const dictation=composer.querySelector('[title="Dicter un message"]');
  title.textContent=name;
  mic.hidden=!dictation;
  mic.onclick=()=>dictation?.click();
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
  button("▤","Discussions",()=>menuToggle.click());
  button("▦","Outils",()=>toolsToggle.click());
  document.body.append(nav);
})();`;
