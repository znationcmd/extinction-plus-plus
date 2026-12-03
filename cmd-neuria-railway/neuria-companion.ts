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
    ".neuria-dot-avatar{position:relative;display:grid;place-items:center;isolation:isolate;width:88px;height:78px;filter:drop-shadow(0 7px 8px #55387f32)}",
    ".neuria-dot-avatar .avatar-body{position:absolute;inset:0;z-index:-1;--dot-base:var(--dot-color,#ba9de7);--dot-light:color-mix(in srgb,var(--dot-base),white 54%);--dot-shadow:color-mix(in srgb,var(--dot-base),#241832 43%);background:var(--dot-surface);--dot-surface:radial-gradient(ellipse at 30% 20%,#fff9 0%,transparent 34%),radial-gradient(ellipse at 77% 86%,var(--dot-shadow),transparent 52%),radial-gradient(ellipse at 35% 31%,var(--dot-light),var(--dot-base) 58%,var(--dot-shadow) 98%);-webkit-mask:var(--dot-mask) center / contain no-repeat;mask:var(--dot-mask) center / contain no-repeat}",
    ".neuria-dot-avatar[data-texture='matte'] .avatar-body{--dot-surface:radial-gradient(ellipse at 32% 26%,var(--dot-light),var(--dot-base) 66%,var(--dot-shadow) 100%)}",
    ".neuria-dot-avatar[data-texture='gel'] .avatar-body{--dot-surface:radial-gradient(ellipse at 28% 22%,#fff 0%,#fffc 6%,transparent 19%),radial-gradient(ellipse at 70% 83%,#fffa,transparent 23%),radial-gradient(ellipse at 44% 36%,var(--dot-light),var(--dot-base) 47%,var(--dot-shadow) 70%,var(--dot-base) 98%)}",
    ".neuria-dot-avatar[data-texture='metal'] .avatar-body{--dot-surface:radial-gradient(ellipse at 23% 26%,#fff9,transparent 31%),linear-gradient(131deg,var(--dot-shadow) 4%,var(--dot-base) 26%,var(--dot-light) 38%,#fff 44%,var(--dot-shadow) 52%,var(--dot-base) 69%,var(--dot-light) 84%,var(--dot-shadow) 100%)}",
    ".neuria-dot-avatar[data-texture='stone'] .avatar-body{--dot-surface:radial-gradient(circle,#24183240 10%,transparent 44%) 0 0/5px 7px,radial-gradient(circle,#fffa 8%,transparent 39%) 1px 3px/7px 11px,radial-gradient(ellipse at 35% 29%,var(--dot-light),var(--dot-base) 68%,var(--dot-shadow) 100%)}",
    ".neuria-dot-avatar[data-texture='marble'] .avatar-body{--dot-surface:radial-gradient(ellipse at 25% 19%,#fff8,transparent 40%),repeating-linear-gradient(123deg,transparent 0 13%,#fff9 16%,transparent 18% 22%,#35265370 24%,transparent 27%),radial-gradient(ellipse at 38% 30%,var(--dot-light),var(--dot-base) 61%,var(--dot-shadow) 98%)}",
    ".neuria-dot-avatar canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;z-index:-1;pointer-events:none}",
    ".neuria-dot-avatar[data-rendered] .avatar-body{visibility:hidden}",
    ".neuria-dot-avatar .avatar-face{display:flex;align-items:center;gap:12px;padding-top:3px}",
    ".neuria-dot-avatar[data-shape='moon'] .avatar-face{transform:translate(-20%,28%) scale(.75)}",
    ".neuria-dot-avatar[data-shape='sun'] .avatar-face{transform:translateY(4%)}",
    ".neuria-dot-avatar .avatar-face i{display:block;width:9px;height:13px;border-radius:50%;background:#302046;box-shadow:inset 1px 2px 2px #ffffff38}",
    ".neuria-dot-avatar[data-eyes='smile'] .avatar-face i{height:8px;background:transparent;border:2px solid #302046;border-bottom:0;border-radius:8px 8px 0 0;box-shadow:none}",
    ".neuria-dot-avatar[data-eyes='dots'] .avatar-face i{height:9px}",
    ".neuria-dot-avatar[data-glasses='round'] .avatar-face i,.neuria-dot-avatar[data-glasses='sun'] .avatar-face i{width:24px;height:21px;border:2px solid #261b36;border-radius:50%;background:#e8cfff8c;box-shadow:none}",
    ".neuria-dot-avatar[data-glasses='sun'] .avatar-face i{border-radius:25% 25% 50% 50%;background:linear-gradient(145deg,#594d66 0%,#241c2f 46%,#16131d 90%);box-shadow:inset 0 1px 2px #fff3}",
    ".neuria-dot-avatar:not([data-glasses='none']) .avatar-face::before{content:'';position:absolute;left:calc(50% - 7px);width:14px;height:2px;background:#261b36}",
    ".neuria-dot-avatar[data-accessory='beret']::before,.neuria-dot-avatar[data-accessory='cap']::before{content:'';position:absolute;top:-9px;left:4%;width:81%;height:28%;border-radius:85% 50% 48% 37%;background:linear-gradient(155deg,#564167,#201729);transform:rotate(-13deg);z-index:1}",
    ".neuria-dot-avatar[data-accessory='cap']::before{left:16%;width:78%;border-radius:65% 60% 22% 25%;background:linear-gradient(155deg,#8462b7,#442c71);transform:rotate(8deg)}",
    ".neuria-dot-avatar{animation:neuria-dot-float 3.8s ease-in-out infinite}",
    ".neuria-dot-avatar[data-glasses='none'] .avatar-face i{animation:neuria-dot-blink 5.2s ease-in-out infinite}",
    ".neuria-dot-avatar[data-motion='listening']{animation:neuria-dot-listen 1.8s ease-in-out infinite}",
    ".neuria-dot-avatar[data-motion='speaking']{animation:neuria-dot-speak .65s ease-in-out infinite}",
    "@keyframes neuria-dot-float{0%,100%{translate:0 0}50%{translate:0 -4px}}",
    "@keyframes neuria-dot-blink{0%,89%,95%,100%{scale:1 1}92%{scale:1 .13}}",
    "@keyframes neuria-dot-listen{0%,100%{translate:0 -2px;rotate:-3deg}50%{translate:0 -4px;rotate:1deg}}",
    "@keyframes neuria-dot-speak{0%,100%{scale:1 1}50%{scale:1.04 .96}}",
    "@media(prefers-reduced-motion:reduce){.neuria-dot-avatar,.neuria-dot-avatar[data-glasses='none'] .avatar-face i{animation:none!important}}",
    "#neuria-companion [data-customize]{padding:4px!important;border:0!important;background:transparent!important}",
    "#neuria-dot-editor{width:min(calc(100% - 28px),520px);max-height:calc(100dvh - 28px);box-sizing:border-box;overflow:auto;border:1px solid #bba8da;border-radius:22px;padding:20px;background:#f8f4ff;color:#281f3c;box-shadow:0 12px 40px #2c184d45}",
    "#neuria-dot-editor::backdrop{background:#211834a8}",
    "#neuria-dot-editor h2{margin:0 0 15px;font-size:21px}",
    "#neuria-dot-editor .dot-preview{min-height:145px;display:grid;place-items:center;margin-bottom:12px;border-radius:14px;background:#eee6fa}",
    "#neuria-dot-editor .dot-preview .neuria-dot-avatar{width:128px;height:110px}",
    "#neuria-dot-editor .dot-categories,#neuria-dot-editor .dot-options,#neuria-dot-editor .dot-footer{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}",
    "#neuria-dot-editor .dot-options[data-category='shape']{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}",
    "body #neuria-dot-editor .dot-options[data-category='shape'] button{display:grid;justify-items:center;align-content:center;gap:4px;min-height:76px;padding:5px!important}",
    "#neuria-dot-editor .dot-shape-icon{display:block;width:40px;height:40px;fill:currentColor}",
    "#neuria-dot-editor .dot-options{min-height:52px}",
    "#neuria-dot-editor .dot-footer{justify-content:flex-end;margin-top:20px}",
    "body #neuria-dot-editor button{min-height:44px;background:white!important;color:#382357!important;border:1px solid #ccbbdf!important;box-shadow:none!important;border-radius:12px!important;font:600 13px system-ui!important;padding:8px 11px!important}",
    "body #neuria-dot-editor button[aria-pressed='true'],body #neuria-dot-editor [data-apply]{background:#573392!important;color:white!important;border-color:#573392!important}",
    "#neuria-dot-editor button:focus-visible{outline:2px solid #8a65b3;outline-offset:2px}",
    "#neuria-dot-editor .dot-custom-color{display:flex;align-items:center;gap:8px;flex-wrap:wrap;width:100%;margin-top:4px}",
    "#neuria-dot-editor .dot-custom-color input{width:48px;height:44px;background:white;border:1px solid #ccbbdf;border-radius:8px;padding:4px}",
    "#neuria-dot-editor .dot-custom-color output{font:13px monospace;color:#4f3a64}",
    "#neuria-dot-editor .dot-swatch{display:inline-block;width:15px;height:15px;border:1px solid #684b86;border-radius:50%;margin-right:6px;vertical-align:middle}",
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
  panel.innerHTML='<div class="identity"><button type="button" data-customize aria-label="Personnaliser l’apparence de Dot"><span class="neuria-dot-avatar" aria-hidden="true"><span class="avatar-body"></span><span class="avatar-face"><i></i><i></i></span></span></button><h2 id="neuria-companion-name"><button type="button" data-rename title="Changer le nom"></button></h2><button type="button" data-voice aria-label="Conversation vocale">Parler</button></div><p class="intro">Salut ! Je suis ton assistant dans CMD NEURIA. Tu peux m’écrire ou me parler.</p><div data-voice-panel hidden><p data-voice-status role="status"></p><div class="actions"><button type="button" data-repeat hidden>Écouter la réponse</button></div></div><div class="rename" hidden><label for="neuria-companion-input">Nom de l’assistant</label><input id="neuria-companion-input" maxlength="32" required><button type="button" data-save>Enregistrer</button><button type="button" data-cancel>Annuler</button></div>';
  feed.before(panel);
  const appearanceKey="cmd-neuria-dot-appearance";
  const choices={
    shape:{label:"Forme",options:{orb:"Nuage",round:"Rond",triangle:"Triangle",capsule:"Capsule",frog:"Grenouille",heart:"Cœur",butterfly:"Papillon",sprout:"Bourgeon",flower:"Fleur",moon:"Lune",sun:"Soleil"}},
    color:{label:"Couleur",options:{lilac:"Lilas",pearl:"Perle",pink:"Rose",violet:"Violet",blue:"Bleu",sky:"Ciel",mint:"Menthe",amber:"Ambre",red:"Rouge",coral:"Corail",orange:"Orange",gold:"Or",lime:"Citron vert",forest:"Forêt",teal:"Turquoise",navy:"Bleu nuit",silver:"Argent",charcoal:"Anthracite"}},
    texture:{label:"Texture",options:{satin:"Satin",matte:"Mat",gel:"Gel brillant",metal:"Métal",stone:"Pierre",marble:"Marbre"}},
    eyes:{label:"Yeux",options:{oval:"Ovales",smile:"Souriants",dots:"Ronds"}},
    glasses:{label:"Lunettes",options:{none:"Sans lunettes",round:"Rondes",sun:"Soleil"}},
    accessory:{label:"Accessoires",options:{none:"Sans accessoire",beret:"Béret",cap:"Casquette"}}
  };
  const silhouettes={
    orb:"M39 11C48 4 59 7 66 15C81 12 92 25 89 39C101 48 98 66 84 73C81 91 61 98 47 88C30 96 13 83 16 66C1 55 6 36 21 29C22 21 29 13 39 11Z",
    round:"M50 7a43 43 0 1 1 0 86a43 43 0 1 1 0-86Z",
    triangle:"M38 17C44 7 56 7 62 17L92 72C98 83 90 91 79 91H21C10 91 2 83 8 72Z",
    capsule:"M32 23H68a27 27 0 0 1 0 54H32a27 27 0 0 1 0-54Z",
    frog:"M15 38C9 23 19 10 32 14C39 16 42 21 43 27H57C58 18 65 13 73 13C86 13 91 24 86 37C104 55 93 86 70 87H30C7 87-4 57 15 38Z",
    heart:"M50 27C35 7 9 15 8 37C7 51 24 71 38 86C46 94 54 94 62 86C76 71 93 51 92 37C91 15 65 7 50 27Z",
    butterfly:"M50 31C18 8 1 27 15 49C-1 67 18 90 39 79L50 71L61 79C82 90 101 67 85 49C99 27 82 8 50 31Z",
    sprout:"M42 25C31 12 46 2 53 16C65 2 79 14 67 28C86 37 94 57 84 75C73 96 38 101 20 80C3 60 17 31 42 25Z",
    flower:"M40 11C46 4 56 4 62 12C73 9 82 15 84 25C95 27 99 39 94 48C102 57 97 70 87 73C87 86 75 92 65 88C58 99 45 100 37 90C25 96 15 86 15 76C3 71 0 60 7 50C0 40 6 29 17 26C17 16 28 9 40 11Z",
    moon:"M68 8C32-2 7 24 7 52C7 78 26 94 51 94C69 94 85 85 93 71C77 77 63 71 54 62C41 49 43 26 68 8Z",
    sun:"M45 8Q50 2 55 8L61 21Q64 25 69 24L84 21Q92 20 91 28L88 43Q87 48 91 51L96 56Q100 61 94 66L79 72Q74 74 74 79L73 91Q72 98 65 95L53 88Q50 86 47 88L35 95Q28 98 27 91L26 79Q26 74 21 72L6 66Q0 61 4 56L9 51Q13 48 12 43L9 28Q8 20 16 21L31 24Q36 25 39 21Z"
  };
  const maskUrls=Object.fromEntries(Object.entries(silhouettes).map(([name,path])=>[
    name,'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="'+path+'"/></svg>')+'")'
  ]));
  const colors={lilac:"#ba9de7",pearl:"#eee8f5",pink:"#e98db6",violet:"#9a6be6",blue:"#728de9",sky:"#75cee9",mint:"#7dcdc0",amber:"#e8ad64",red:"#e04752",coral:"#f27b72",orange:"#e97631",gold:"#e2bd43",lime:"#a7ce45",forest:"#30705a",teal:"#31b9b1",navy:"#344666",silver:"#c1c9d6",charcoal:"#494250"};
  const defaults={shape:"orb",color:"lilac",customColor:"#ba9de7",texture:"satin",eyes:"oval",glasses:"none",accessory:"none"};
  const validHex=value=>typeof value==="string"&&/^#[a-f0-9]{6}$/i.test(value);
  const selectedColor=look=>look.color==="custom"?look.customColor:colors[look.color];
  let appearance={...defaults};
  try{
    const saved=JSON.parse(localStorage.getItem(appearanceKey)||"null");
    if(saved?.shape==="soft")saved.shape="orb";
    if(saved?.shape==="square")saved.shape="capsule";
    for(const key of Object.keys(choices)){
      if(Object.hasOwn(choices[key].options,saved?.[key]))appearance[key]=saved[key];
    }
    if(validHex(saved?.customColor)){
      appearance.customColor=saved.customColor;
      if(saved.color==="custom")appearance.color="custom";
    }
  }catch{}
  const customize=panel.querySelector("[data-customize]");
  const avatar=customize.firstElementChild;
  const editor=document.createElement("dialog");
  editor.id="neuria-dot-editor";
  editor.setAttribute("aria-labelledby","neuria-dot-editor-title");
  editor.innerHTML='<h2 id="neuria-dot-editor-title">Apparence de ton Dot</h2><div class="dot-preview" aria-label="Aperçu de l’avatar"></div><div class="dot-categories" role="group" aria-label="Catégorie"></div><div class="dot-options" role="group"></div><div class="dot-footer"><button type="button" data-close>Annuler</button><button type="button" data-apply>Enregistrer</button></div>';
  document.body.append(editor);
  const preview=avatar.cloneNode(true);
  editor.querySelector(".dot-preview").append(preview);
  const tabs=editor.querySelector(".dot-categories");
  const options=editor.querySelector(".dot-options");
  let draft, category;
  const surfaceSize=192;
  const surfaces=new Map();
  const frames=new WeakMap();
  const finish={
    satin:{gloss:24,highlight:.23},
    matte:{gloss:12,highlight:.07},
    gel:{gloss:62,highlight:.58},
    metal:{gloss:37,highlight:.53},
    stone:{gloss:9,highlight:.05},
    marble:{gloss:34,highlight:.29}
  };

  function shapeSurface(shape){
    if(surfaces.has(shape))return surfaces.get(shape);
    const size=surfaceSize;
    const mask=document.createElement("canvas");
    mask.width=mask.height=size;
    const context=mask.getContext("2d",{willReadFrequently:true});
    context.scale(size/100,size/100);
    context.fill(new Path2D(silhouettes[shape]));
    const rgba=context.getImageData(0,0,size,size).data;
    const opacity=new Uint8Array(size*size);
    const depth=new Float32Array(opacity.length);
    const distance=new Float32Array(opacity.length);
    for(let i=0;i<opacity.length;i++){
      opacity[i]=rgba[i*4+3];
      distance[i]=opacity[i]>=128?size:0;
    }
    const diagonal=Math.SQRT2;
    for(let y=1;y<size-1;y++){
      for(let x=1;x<size-1;x++){
        const i=y*size+x;
        distance[i]=Math.min(distance[i],distance[i-1]+1,distance[i-size]+1,distance[i-size-1]+diagonal,distance[i-size+1]+diagonal);
      }
    }
    for(let y=size-2;y>0;y--){
      for(let x=size-2;x>0;x--){
        const i=y*size+x;
        distance[i]=Math.min(distance[i],distance[i+1]+1,distance[i+size]+1,distance[i+size-1]+diagonal,distance[i+size+1]+diagonal);
        // A rounded rim blends into the thicker centre of each lobe.
        const t=Math.max(0,distance[i]-.45);
        depth[i]=Math.sqrt(t*(t+18))*.45;
      }
    }
    // Blur the height field, not the silhouette, to smooth highlights across lobes.
    const scratch=new Float32Array(depth.length);
    const radius=7;
    const diameter=radius*2+1;
    for(let pass=0;pass<2;pass++){
      for(let y=0;y<size;y++){
        const row=y*size;
        let sum=0;
        for(let x=0;x<=radius;x++)sum+=depth[row+x];
        for(let x=0;x<size;x++){
          scratch[row+x]=sum/diameter;
          if(x>=radius)sum-=depth[row+x-radius];
          if(x+radius+1<size)sum+=depth[row+x+radius+1];
        }
      }
      for(let x=0;x<size;x++){
        let sum=0;
        for(let y=0;y<=radius;y++)sum+=scratch[y*size+x];
        for(let y=0;y<size;y++){
          depth[y*size+x]=sum/diameter;
          if(y>=radius)sum-=scratch[(y-radius)*size+x];
          if(y+radius+1<size)sum+=scratch[(y+radius+1)*size+x];
        }
      }
    }
    const surface={opacity,depth};
    surfaces.set(shape,surface);
    return surface;
  }

  function renderBody(element,look){
    if(typeof Path2D!=="function")return;
    const size=surfaceSize;
    const {opacity,depth}=shapeSurface(look.shape);
    let canvas=element.querySelector("canvas");
    if(!canvas){
      canvas=document.createElement("canvas");
      canvas.width=canvas.height=size;
      element.append(canvas);
    }
    const context=canvas.getContext("2d");
    if(!context)return;
    const pixels=context.createImageData(size,size);
    const hex=selectedColor(look).slice(1);
    const channels=[0,2,4].map(offset=>Math.pow(parseInt(hex.slice(offset,offset+2),16)/255,2.2));
    const {gloss,highlight}=finish[look.texture];
    for(let y=1;y<size-1;y++){
      for(let x=1;x<size-1;x++){
        const i=y*size+x;
        if(!opacity[i])continue;
        // The normal comes from the actual local curvature, including between lobes.
        const dx=(depth[i-1]-depth[i+1])*.5;
        const dy=(depth[i-size]-depth[i+size])*.5;
        const norm=Math.hypot(dx,dy,1);
        const nx=dx/norm,ny=dy/norm,nz=1/norm;
        const diffuse=Math.max(0,-.52*nx-.58*ny+.63*nz);
        const bounce=Math.max(0,.66*nx+.61*ny+.42*nz);
        const direct=Math.max(0,-.29*nx-.33*ny+.9*nz);
        let light=.31+.76*diffuse+.22*bounce;
        let specular=highlight*Math.pow(direct,gloss);
        if(look.texture==="gel")specular+=.10*bounce**12;
        if(look.texture==="metal"){
          light*=.72+.34*Math.cos(8*(nx+ny));
          specular+=.34*bounce**9;
        }
        if(look.texture==="stone"){
          const grain=((x*73856093^y*19349663)>>>0)%71/70;
          light*=.83+.28*grain;
        }
        if(look.texture==="marble"){
          const vein=Math.sin(x*.078+y*.13+2*Math.sin(y*.067)+Math.cos(x*.06));
          light*=.94+.23*vein**6;
        }
        const offset=i*4;
        for(let c=0;c<3;c++){
          pixels.data[offset+c]=255*Math.pow(Math.max(0,Math.min(1,channels[c]*light+specular)),1/2.2);
        }
        pixels.data[offset+3]=opacity[i];
      }
    }
    context.putImageData(pixels,0,0);
    element.setAttribute("data-rendered","");
  }

  function paint(element,look){
    element.dataset.shape=look.shape;
    element.dataset.eyes=look.eyes;
    element.dataset.glasses=look.glasses;
    element.dataset.accessory=look.accessory;
    element.dataset.texture=look.texture;
    element.style.setProperty("--dot-color",selectedColor(look));
    element.style.setProperty("--dot-mask",maskUrls[look.shape]);
    const snapshot={...look};
    cancelAnimationFrame(frames.get(element)||0);
    frames.set(element,requestAnimationFrame(()=>{
      try{renderBody(element,snapshot)}catch{element.removeAttribute("data-rendered");element.querySelector("canvas")?.remove()}
    }));
  }
  function renderOptions(){
    const group=choices[category];
    for(const button of tabs.children)button.setAttribute("aria-pressed",String(button.dataset.category===category));
    options.setAttribute("aria-label",group.label);
    options.dataset.category=category;
    options.replaceChildren();
    for(const [key,label] of Object.entries(group.options)){
      const button=document.createElement("button");
      button.type="button";
      button.setAttribute("aria-pressed",String(draft[category]===key));
      if(category==="shape"){
        button.innerHTML='<svg class="dot-shape-icon" viewBox="0 0 100 100" aria-hidden="true"><path d="'+silhouettes[key]+'"/></svg>';
      }
      if(category==="color"){
        const swatch=document.createElement("span");
        swatch.className="dot-swatch";
        swatch.style.backgroundColor=colors[key];
        button.append(swatch);
      }
      button.append(label);
      button.onclick=()=>{
        draft[category]=key;
        for(const sibling of options.children)sibling.setAttribute("aria-pressed",String(sibling===button));
        paint(preview,draft);
      };
      options.append(button);
    }
    if(category==="color"){
      const field=document.createElement("label");
      field.className="dot-custom-color";
      field.append("Couleur personnalisée");
      const picker=document.createElement("input");
      picker.type="color";
      picker.value=selectedColor(draft);
      const value=document.createElement("output");
      value.textContent=picker.value;
      picker.oninput=()=>{
        if(!validHex(picker.value))return;
        draft.color="custom";
        draft.customColor=picker.value;
        value.textContent=picker.value;
        for(const button of options.querySelectorAll("button"))button.setAttribute("aria-pressed","false");
        paint(preview,draft);
      };
      field.append(picker,value);
      options.append(field);
      for(const button of options.querySelectorAll("button")){
        button.addEventListener("click",()=>{picker.value=selectedColor(draft);value.textContent=picker.value});
      }
    }
  }
  for(const [key,group] of Object.entries(choices)){
    const button=document.createElement("button");
    button.type="button";
    button.dataset.category=key;
    button.textContent=group.label;
    button.onclick=()=>{category=key;renderOptions()};
    tabs.append(button);
  }
  customize.onclick=()=>{
    draft={...appearance};
    category="shape";
    renderOptions();
    paint(preview,draft);
    editor.showModal();
  };
  editor.querySelector("[data-close]").onclick=()=>editor.close();
  editor.querySelector("[data-apply]").onclick=()=>{
    appearance={...draft};
    try{localStorage.setItem(appearanceKey,JSON.stringify(appearance))}catch{}
    paint(avatar,appearance);
    editor.close();
  };
  paint(avatar,appearance);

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
    avatar.dataset.motion="idle";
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
      avatar.dataset.motion="idle";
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
    try{current.start();avatar.dataset.motion="listening";setStatus("Je t’écoute…")}
    catch{stop("Le microphone n’a pas pu démarrer. Appuie pour réessayer.")}
  }
  function speak(text,next){
    const currentSession=session;
    const utterance=new Utterance(text);
    utterance.lang=language;
    utterance.onstart=()=>{if(currentSession===session)avatar.dataset.motion="speaking"};
    utterance.onend=()=>{
      if(currentSession!==session)return;
      avatar.dataset.motion="idle";
      next?.();
    };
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
