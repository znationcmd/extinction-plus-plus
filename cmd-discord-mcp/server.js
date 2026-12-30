import {createPublicAssetResponder} from "./cmd-public-asset-etag.js";
import {assertApiOrigin,readBoundedJson} from "./cmd-request-safety.js";
import {awardMessageXp,levelStatus,openLevelChest} from "./cmd-levels.js";
import {handleCmdHistorySearch} from "./cmd-message-history-search.js";
import {handleCommunityInsights} from "./cmd-community-insights.js";
import {initCmdDiscovery,handleCmdDiscovery} from "./cmd-community-discovery.js";
import {initCmdNativeAudit,appendCmdNativeAudit,nativeAuditTarget,handleCmdNativeAudit} from "./cmd-native-audit-log.js";
import {handleCmdAccountExport} from "./cmd-account-export.js";
import {initCmdOnboarding,handleNativeOnboarding} from "./cmd-native-onboarding.js";
import {initCmdNativeRules,handleCmdNativeRules,assertNativeRulesAccepted} from "./cmd-native-rules-screening.js";
import {initCmdNativeRaidProtection,handleNativeRaidProtection,guardNativeRaidAdmission} from "./cmd-native-raid-protection.js";
import {initNativeAnnouncementFollows,handleNativeAnnouncementFollows,relayNativeAnnouncement} from "./cmd-native-announcement-follows.js";
import {initCmdNativeAutoMod,guardCmdNativeAutoMod,handleCmdNativeAutoMod} from "./cmd-native-automod.js";
import {initCmdNativeVoiceConfig,handleCmdNativeVoiceConfig} from "./cmd-native-voice-config.js";
import {initCmdNativeAfk,handleNativeAfk} from "./cmd-native-afk-config.js";
import {parityStatus,parityAuditRows,parityBreakdown} from "./cmd-parity-59.js";
import { CMD_REALISTIC_ART, CMD_REALISTIC_IDS, realisticArtworkPath, realisticShopItem, CMD_REALISTIC_SHOP_CSS, CMD_REALISTIC_BADGE_CSS } from "./cmd-realistic-art.js";
import {cmdUniverseEditorPage} from "./cmd-universe-editor.js";
import {dressingPage,validDress} from "./avatar-dressing.js";
import { createServer } from "node:http";
import { initCmdStarsDb,handleCmdStars } from "./cmd-stars.js";
import { cmdBoostCount,cmdBoostLevel,requireCmdBoosts,requireCmdExtraPerk,handleCmdServerBoosts } from "./cmd-boost-levels.js";
import { CMD_SHOP_ATELIER_FILTER,CMD_SHOP_ATELIER_MARKUP } from "./cmd-shop-atelier.js";
import { CMD_ART_FRAMES,CMD_ART_AVATARS,CMD_PREMIUM_ART_CSS,CMD_SHOP_REFINEMENT_CSS,renderCmdPremiumSvg } from "./cmd-premium-art.js";
import { listNativeWebhooks,createNativeWebhook,receiveNativeWebhook,deleteNativeWebhook } from "./native-webhooks.js";
import {restoreAllMirrors,getImportDiagnostics} from "./cmd-import-restore.js";
import {freeMessageTranslation} from "./cmd-translation.js";
import crypto from "node:crypto";
import {initCmdEmojiLibrary,handleCmdEmojiLibrary} from "./cmd-emoji-library.js";
import {handleCmdGifSearch} from "./cmd-gif-public.js";
import {initCmdPromos,handleCmdPromos} from "./cmd-promo-studio-api.js";
import {initCmdNativeInvites,activeInviteForGuild,previewNativeInvite,joinNativeInvite,handleCmdNativeInvites} from "./cmd-native-invites.js";
import {initCmdSlowmode,parseSlowmodeSeconds,saveNativeMessageWithSlowmode} from "./cmd-native-slowmode.js";
import {initCmdSocialPrivacy,isBlockedPair,assertNotBlocked,assertFriendRequestPermitted,listAccountBlocks,setAccountBlock,getFriendRequestPrivacy,updateFriendRequestPrivacy} from "./cmd-social-privacy.js";
import {initCmdDmGuildPrivacy,listDmGuildPrivacy,updateDmGuildPrivacy,assertDmGuildPermitted} from "./cmd-dm-guild-privacy.js";
import {initCmdStreamerMode,readCmdStreamerMode,writeCmdStreamerMode} from "./cmd-streamer-mode.js";
import {initCmdSensitiveMedia,getCmdSensitiveMedia,saveCmdSensitiveMedia} from "./cmd-sensitive-media.js";
import {initCmdMessageReminders,createCmdMessageReminder,listCmdMessageReminders,cancelCmdMessageReminder,dispatchDueCmdMessageReminders} from "./cmd-message-reminders.js";
import {initCmdForumTags,getCmdForumSettings,setCmdForumSettings,validateForumPostTags} from "./cmd-forum-tags.js";
import {initCmdForumThreadControls,getForumThreadState,setForumThreadState,assertForumThreadReplyAllowed,touchForumThreadReply} from "./cmd-forum-thread-controls.js";
import {initCmdServerVerification,getCmdServerVerification,setCmdServerVerification} from "./cmd-server-verification.js";
import {assertNativeMediaPost} from "./cmd-native-media-channels.js";
import {initCmdProfileScene,handleCmdProfileScene} from "./cmd-profile-scene-api.js";
import {initCmdProfile3D,handleCmdProfile3D} from "./cmd-profile-3d-api.js";
import {initCmdProfilePremium,handleCmdProfilePremium} from "./cmd-profile-premium-api.js";
import {handleCmdStudioMusic} from "./cmd-studio-music.js";
import {seedCmdPhotoEmojis} from "./cmd-emoji-photo-seed.js";
import {initCmdBubbleColors,cmdBubbleColorsRoute} from "./cmd-bubble-colors.js";
import {initCmdEmailDb,cmdEmailRoute,sendCmdAccountMail,attachFounderEmail,normalizeEmail} from "./cmd-account-email.js";
import {initDeveloperDb,developerRoute} from "./cmd-developer-api.js";
import {cmdDeveloperRailIcon,cmdDeveloperInlineIcon} from "./cmd-developer-logo.js";
import {initCmdOAuthDb,handleCmdOAuth} from "./cmd-oauth-identity.js";
import {initCmdHostingBridge,handleCmdHostingBridge} from "./cmd-hosting-bridge.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import pg from "pg";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { setupNotifications,pushPublicKey,subscribePush,unsubscribePush,pollNotifications,notifyUsers } from "./notifications.js";
import { initConnections, getConnections, saveConnection, removeConnection, connectionsPage, profileConnectionsHtml, statusConnection } from "./connections.js";
import { callPage } from "./call-ui.js";
import { publicPersonCard } from "./cmd-public-profile.js";
import { answerCMD,allowRequest,aiMode } from "./cmd-ai.js";
import { cmdImageGenerationConfigured,cmdGenerateSharedImage } from "./cmd-ai-free-provider.js";
import { cmdReviewAttachment,cmdAnalyzePhoto,cmdRetouchPhoto } from "./cmd-ai-media.js";

const port=Number(process.env.PORT||8787);
const baseUrl=String(process.env.PUBLIC_BASE_URL||"").replace(/\/$/,"");
const backendSecret=String(process.env.CMD_MCP_SECRET||"");
const oauthSecret=String(process.env.OAUTH_SIGNING_SECRET||"");
const discordBridgeSecret=String(process.env.DISCORD_BRIDGE_SECRET||"");
const bridgeLoginUrl=String(process.env.DISCORD_ACCOUNT_BRIDGE_URL||"https://dashboard-production-e07b.up.railway.app/api/mod-auth/login");
const databaseUrl=String(process.env.DATABASE_URL||"");
const logoB64=String(process.env.CMD_DISCORD_LOGO_B64||"");
const iconB64=String(process.env.CMD_DISCORD_ICON_B64||"");
const cmdPwaPngCache=new Map();
function cmdSphereRoundPwaIcon(input,size){
  // Keep the official bitmap and its own dark background. Only the OUTSIDE of the circle is transparent.
  const inset=Math.max(1,Math.round(size*0.012)),r=size/2-inset;
  const mask=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'"><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="white"/></svg>');
  return sharp(input,{failOn:"error"}).resize(size,size,{fit:"contain",background:{r:0,g:0,b:0,alpha:0}}).composite([{input:mask,blend:"dest-in"}]).png({compressionLevel:8}).toBuffer();
}
const cmdPwaSourceB64=readFileSync(new URL("./cmd-sphere-pwa-icon.webp",import.meta.url)).toString("base64"); // Dedicated PWA icon, leaving existing website logo unchanged.
const cmdPwaRuntimeVersion=crypto.createHash("sha256").update(String(process.env.RAILWAY_DEPLOYMENT_ID||process.env.RAILWAY_GIT_COMMIT_SHA||Date.now())).digest("hex").slice(0,16);
// Version only the updater script by its actual bytes; a Railway redeploy alone must not bust its cache.
const cmdPwaScriptVersion=crypto.createHash("sha256").update(readFileSync(new URL("./cmd-pwa-update.js",import.meta.url))).digest("hex").slice(0,16);
const cmdPwaUpdaterAsset=createPublicAssetResponder(new URL("./cmd-pwa-update.js",import.meta.url),"application/javascript; charset=utf-8");
const cmdCountryLanguageCatalogAsset=createPublicAssetResponder(new URL("./cmd-country-language-catalog.json",import.meta.url),"application/json; charset=utf-8");
const pool=databaseUrl?new pg.Pool({connectionString:databaseUrl,max:3,idleTimeoutMillis:10000,connectionTimeoutMillis:5000}):null;
if(!/^https:\/\//.test(baseUrl))throw new Error("PUBLIC_BASE_URL must be HTTPS");
if(backendSecret.length<32)throw new Error("CMD_MCP_SECRET must be at least 32 characters");
if(oauthSecret.length<32)throw new Error("OAUTH_SIGNING_SECRET must be at least 32 characters");
if(discordBridgeSecret.length<32)throw new Error("DISCORD_BRIDGE_SECRET must be at least 32 characters");

const issuer=baseUrl;
const resource=baseUrl;
const MCP_PATH="/mcp";
const readScope="discord.read";
const writeScope="discord.write";
const readSecurity=[{type:"oauth2",scopes:[readScope]}];
const writeSecurity=[{type:"oauth2",scopes:[writeScope]}];

const discordMessageFallbackCache=new Map();
const bots={
  dayz:{label:"CMD DayZ Gate",base:String(process.env.DAYZ_ADMIN_URL||"")},
  ark:{label:"CMD BOT ARK",base:String(process.env.ARK_ADMIN_URL||"")},
  extinction:{label:"CMD Extinction ++ RSS",base:String(process.env.EXT_ADMIN_URL||"")}
};
for(const [k,v] of Object.entries(bots))if(!/^https:\/\//.test(v.base))throw new Error("Missing "+k+" backend URL");

const jsonText=value=>JSON.stringify(value,null,2);
const ok=(message,data)=>({content:[{type:"text",text:message+"\n"+jsonText(data)}],structuredContent:data});
const failResult=e=>({isError:true,content:[{type:"text",text:String(e?.message||e)}]});
const b64url=input=>Buffer.from(input).toString("base64url");

function signPayload(payload,secret=oauthSecret){
  const encoded=b64url(JSON.stringify(payload));
  const sig=crypto.createHmac("sha256",secret).update(encoded).digest("base64url");
  return encoded+"."+sig;
}
function verifySigned(value,secret=oauthSecret){
  const parts=String(value||"").split(".");
  if(parts.length!==2)throw new Error("Jeton signé invalide.");
  const [encoded,sig]=parts;
  const expected=crypto.createHmac("sha256",secret).update(encoded).digest("base64url");
  const a=Buffer.from(sig),b=Buffer.from(expected);
  if(a.length!==b.length||!crypto.timingSafeEqual(a,b))throw new Error("Signature invalide.");
  let data;try{data=JSON.parse(Buffer.from(encoded,"base64url").toString("utf8"))}catch{throw new Error("Jeton invalide.")}
  const pendingLogin=(data.typ==="dashboard_tx"||data.typ==="oauth_tx")&&data.exp===0;
  if(!pendingLogin&&Number(data.exp||0)<Date.now())throw new Error("Jeton expiré.");
  return data;
}
function verifyDiscordBridge(value){
  const data=verifySigned(value,discordBridgeSecret);
  if(data?.v!==1||!data?.user?.id||!Array.isArray(data.guilds))throw new Error("Connexion Discord invalide.");
  const guilds=data.guilds.map(g=>({
    id:String(g.id||""),
    name:String(g.name||g.id||"Discord").slice(0,100),
    icon:g.icon?String(g.icon).slice(0,300):null,
    owner:Boolean(g.owner),
    permissions:String(g.permissions||"0")
  })).filter(g=>/^\d{15,22}$/.test(g.id)).slice(0,100);
  return {
    user:{
      id:String(data.user.id),
      name:String(data.user.name||"Discord").slice(0,100),
      displayName:String(data.user.displayName||data.user.name||"Discord").slice(0,100),
      avatar:data.user.avatar?String(data.user.avatar).slice(0,500):null,
      banner:data.user.banner?String(data.user.banner).slice(0,500):null,
      accentColor:data.user.accentColor??null,
      avatarDecorationData:data.user.avatarDecorationData||null,
      collectibles:data.user.collectibles||null,
      primaryGuild:data.user.primaryGuild||null
    },
    guildIds:[...new Set(guilds.map(g=>g.id))],
    guilds
  };
}
function pkceS256(value){return crypto.createHash("sha256").update(String(value)).digest("base64url")}
function parseScopes(value){
  const requested=String(value||"").split(/\s+/).filter(Boolean);
  const allowed=new Set([readScope,writeScope]);
  const scopes=requested.filter(x=>allowed.has(x));
  if(!scopes.includes(readScope))scopes.unshift(readScope);
  return [...new Set(scopes)];
}
function validateChatGPTClient(clientId,redirectUri){
  let c,r;try{c=new URL(String(clientId));r=new URL(String(redirectUri))}catch{throw new Error("Client OAuth invalide.")}
  if(c.protocol!=="https:"||c.hostname!=="chatgpt.com"||!c.pathname.startsWith("/oauth/"))throw new Error("Client OAuth non autorisé.");
  if(r.protocol!=="https:"||r.hostname!=="chatgpt.com"||!(r.pathname==="/connector_platform_oauth_redirect"||r.pathname.startsWith("/connector/oauth/")))throw new Error("Redirect OAuth non autorisé.");
}
function sendJson(res,status,data,headers={}){
  res.writeHead(status,{"content-type":"application/json","cache-control":"no-store",...headers});
  res.end(JSON.stringify(data));
}
function redirect(res,url){res.writeHead(302,{Location:url,"cache-control":"no-store"});res.end()}
async function readFormBodyJson(req){
  return readBoundedJson(req,12*1024*1024);
}
async function readNativeMessageBodyJson(req){
  // 12 MiB of attachments expand to 16 MiB of base64, plus JSON metadata.
  return readBoundedJson(req,17*1024*1024);
}
async function readForm(req){
  const chunks=[];let size=0;
  for await(const chunk of req){size+=chunk.length;if(size>65536)throw new Error("Requête OAuth trop volumineuse.");chunks.push(chunk)}
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}
function oauthErrorRedirect(res,redirectUri,state,error,description){
  const url=new URL(redirectUri);url.searchParams.set("error",error);if(description)url.searchParams.set("error_description",description);if(state)url.searchParams.set("state",state);url.searchParams.set("iss",issuer);redirect(res,url);
}
function issueTokens(codeData){
  const now=Date.now();
  const access={typ:"access",exp:now+8*3600*1000,iat:now,user:codeData.user,guildIds:codeData.guildIds,scope:codeData.scope,aud:resource,clientId:codeData.clientId};
  const refresh={typ:"refresh",exp:now+30*24*3600*1000,iat:now,user:codeData.user,guildIds:codeData.guildIds,scope:codeData.scope,aud:resource,clientId:codeData.clientId};
  return {access_token:signPayload(access),token_type:"Bearer",expires_in:8*3600,refresh_token:signPayload(refresh),scope:codeData.scope.join(" ")};
}
function parseCookies(req){
  const out=Object.create(null);for(const part of String(req.headers.cookie||"").split(";")){const i=part.indexOf("=");if(i<0)continue;const k=part.slice(0,i).trim(),v=part.slice(i+1).trim();if(k){try{out[k]=decodeURIComponent(v)}catch{}}}
  return out;
}
function dashboardAuth(req){
  const cookies=parseCookies(req);
  const raw=cookies.cmd_sphere_session||cookies.cmd_discord_dashboard;
  if(!raw)return null;
  try{const d=verifySigned(raw);return d.typ==="dashboard_session"&&d.user?.id&&Array.isArray(d.guildIds)?d:null}catch{return null}
}
function dashboardCookie(value,maxAge=10*365*24*3600){
  return "cmd_sphere_session="+encodeURIComponent(value)+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+maxAge+"; Expires="+new Date(Date.now()+maxAge*1000).toUTCString();
}
function clearDashboardCookies(){
  return [
    "cmd_sphere_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "cmd_discord_dashboard=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT"
  ];
}
const CMD_APP_RELEASE=String(process.env.RAILWAY_GIT_COMMIT_SHA||process.env.GIT_COMMIT_SHA||"20261017-unified").slice(0,40);
function html(res,body,status=200,headers={}){
  // Every native CMD Sphere page exposes the same alphabetic language selector.
  if(typeof body==="string"&&/<html\b/i.test(body)&&/<\/body>/i.test(body)&&/CMD Sphere/.test(body)&&!body.includes('src="/cmd-world-language-picker.js')){
    body=body.replace(/<\/body>/i,'<script defer src="/cmd-world-language-picker.js?v=20261019-profile-lang-full"></script></body>');
  }

    if(typeof body==="string"&&body.includes('rel="manifest"')&&/<\/body>/i.test(body)){
      body=body.replace(/<\/head>/i,'<meta name="cmd-sphere-release" content="'+CMD_APP_RELEASE+'"></head>');
      body=body.replace(/<\/body>/i,'<script defer src="/cmd-app-update.js?v=20261017pwa2"></script></body>');
    }
    if(typeof body==="string"&&body.includes("<title>Profil · CMD Sphere</title>"))body=body.replace(/<\/head>/i,'<link rel="stylesheet" href="/cmd-profile-scene.css?v=20261010-sharp8"><link rel="stylesheet" href="/cmd-profile-premium.css?v=20261010layout2"><link rel="stylesheet" href="/cmd-promo-studio.css?v=20261012-studio-free-catalog-v9"><script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/"}}</script></head>').replace(/<\/body>/i,'<script src="/cmd-profile-draft.js?v=20261009keep2" defer></script><script defer src="/cmd-profile-live-preview.js?v=20261010live1"></script><script src="/cmd-profile-scene.js?v=20261014-full-preview" defer></script><script src="/cmd-profile-premium.js?v=20261012-studio-free-catalog-v9" defer></script><script defer src="/cmd-gif-encoder.js?v=20261010studio2"></script><script defer src="/cmd-promo-studio.js?v=20261012-studio-free-catalog-v9"></script><script type="module" src="/cmd-profile-3d.js?v=20261010avatarcard1"></script></body>');
    // Only message/member pages need a three.js import map for read-only member scenes.
    if(typeof body==="string"&&!body.includes('type="importmap"')&&(body.includes('id="channelMessages"')||body.includes('id="messages"')||body.includes('id="msgs"'))){
      body=body.replace(/<\/head>/i,'<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/"}}</script></head>');
    }
    // The profile owns the world-language control beside Streamer mode.
    if(typeof body==="string"&&body.includes("<title>Profil · CMD Sphere</title>")&&!body.includes('src="/cmd-streamer-mode-ui.js'))
      body=body.replace(/<\/body>/i,'<script defer src="/cmd-streamer-mode-ui.js?v=20261019-profile-streamer-language"></script></body>');
    if(typeof body==="string"&&body.includes("<title>Messages · CMD Sphere</title>"))body=body.replace(/<\/body>/i,'<script defer src="/cmd-message-translate.js?v=20261008auto5"></script><script defer src="/cmd-message-polish.js?v=20261010uifix8"></script></body>');
    if(typeof body==="string"&&(body.includes('class="sphere-app"')||body.includes("<title>Messages · CMD Sphere</title>")||body.includes("<title>Profil · CMD Sphere</title>")))body=body.replace(/<[/]body>/i,'<script defer src="/cmd-touch-organizer.js?v=20261010uifix8"></script></body>');
    if(typeof body==="string"&&(body.includes('class="sphere-app"')||body.includes("<title>Messages · CMD Sphere</title>")||body.includes("<title>Profil · CMD Sphere</title>")))body=body.replace(/<[/]body>/i,'<script defer src="/cmd-page-position.js?v=20261010keep1"></script></body>');

    if(typeof body==="string"&&body.includes('id="dockProfileMain"'))body=body.replace(/<\/body>/i,'<script defer src="/cmd-settings.js?v=20261008settingsfix6"></script><script defer src="/cmd-ai-ui.js?v=20261008b"></script></body>');
    if(typeof body==="string"&&body.includes('id="dockProfileMain"'))body=body.replace(/<\/head>/i,'<link rel="stylesheet" href="/discord-native-layout.css?v=20261017message-composer-frame1"></head>');
    // HD emergency catalogue: staged, reversible, loaded only in CMD Sphere HTML pages.
    if(typeof body==="string"&&(body.includes('class="sphere-app"')||body.includes('id="dockProfileMain"')))
      body=body.replace(/<\/body>/i,'<script defer src="/hd-secours/v1/catalogue-resolver.js?v=1"></script><script defer src="/hd-secours/v1/catalogue-enable.js?v=1"></script></body>');

    if(typeof body==="string"&&body.includes('id="dockProfileMain"'))body=body.replace(/<\/body>/i,'<script defer src="/cmd-pull-refresh.js?v=20261009polished7"></script></body>');
    if(typeof body==="string"&&body.includes('id="channelEmojiSheet"'))body=body.replace(/<\/head>/i,'<link rel="stylesheet" href="/cmd-emoji-picker-v2.css?v=20261009media9"><link rel="stylesheet" href="/cmd-chat-polish.css?v=20261009chatfix9"><link rel="stylesheet" href="/cmd-promo-studio.css?v=20261012-studio-free-catalog-v9"></head>').replace(/<\/body>/i,'<script defer src="/cmd-unicode-emojis.js?v=20261009media9"></script><script defer src="/cmd-emoji-picker-v2.js?v=20261009media9"></script><script defer src="/cmd-emoji-uploader.js?v=20261009media9"></script><script defer src="/cmd-chat-polish.js?v=20261017pwa-dom-sibling2"></script><script defer src="/cmd-gif-encoder.js?v=20261009music5"></script><script defer src="/cmd-promo-studio.js?v=20261012-studio-free-catalog-v9"></script></body>');

    if(typeof body==="string"&&body.includes('id="dockProfileMain"'))body=body.replace(/<\/head>/i,'<link rel="stylesheet" href="/cmd-server-manager.css?v=20261012-reorder-cross-category-v11"></head>').replace(/<\/body>/i,'<script defer src="/cmd-server-manager.js?v=20261230-banner-v1"></script><script defer src="/cmd-role-wizard.js?v=20261010roleswizard2"></script><script defer src="/bulk-sync.js?v=20261008a"></script><script defer src="/cmd-message-translate.js?v=20261008auto5"></script></body>');
    if(typeof body==="string"&&(body.includes('id="dockProfileMain"')||body.includes("<title>Profil · CMD Sphere</title>")))body=body.replace(/<\/body>/i,'<script defer src="/cmd-hosting-panel.js?v=20261010hostingfix1"></script></body>');
  if(typeof body==="string"&&/<html\b/i.test(body)&&/<\/body>/i.test(body)&&(/<title>Messages · CMD Sphere<\/title>/.test(body)||/<title>CMD Sphere<\/title>/.test(body)||/<title>Appel · CMD Sphere<\/title>/.test(body))){
    body=body.replace(/<\/body>/i,'<script defer src="/notification-client.js"></script></body>');
  }

    if(typeof body==="string"&&(body.includes('id="channelMessages"')||body.includes('id="messages"')||body.includes('id="msgs"'))){
      body=body.replace(/<\/body>/i,'<script defer src="/cmd-social-message-actions.js?v=20261019avatar-character-fix"></script></body>');
      if(body.includes('id="channelMessages"'))body=body.replace(/<\/body>/i,'<script defer src="/cmd-message-forward-ui.js?v=20261018forward1"></script></body>');
      if(body.includes('id="channelMessages"'))body=body.replace(/<\/body>/i,'<script defer src="/cmd-sensitive-media-ui.js?v=20261018media1"></script></body>');
      body=body.replace(/<\/body>/i,'<script defer src="/cmd-conversation-frames.js?v=20261017-text-safe-frame7"></script></body>');
      if(body.includes('id="messages"'))body=body.replace(/<\/body>/i,'<script defer src="/cmd-dm-nameplate.js?v=20261016dmplate"></script></body>');
    }
  if(typeof body==="string"&&body.includes('id="channelMessages"')){body=body.replace(/<\/body>/i,'<script defer src="/cmd-message-reminders-ui.js?v=20261018rem1"></script></body>');}
  if(typeof body==="string"&&(body.includes('id="channelMessages"')||body.includes('id="msgs"')||body.includes('id="messages"'))){
    body=body.replace(/<\/body>/i,'<script defer src="/cmd-productivity.js?v=20261016lot4"></script></body>');
    body=body.replace(/<\/body>/i,'<script defer src="/cmd-chat-search.js?v=20261016lot5"></script></body>');
    body=body.replace(/<\/body>/i,'<script defer src="/cmd-chat-history-ui.js?v=20261016fullhistory"></script></body>');
    body=body.replace(/<\/body>/i,'<script defer src="/cmd-chat-navigation.js?v=20261016lot6"></script></body>');
  }
  if(typeof body==="string"&&body.includes('id="channelMessages"')){
        body=body.replace("</head>",'<style>#channelMessages.cmd-forum-gallery{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));align-content:start;gap:12px!important;padding:14px!important}#channelMessages.cmd-forum-gallery article.discord-message{margin:0!important;align-self:stretch!important;width:100%!important;max-width:100%!important;min-width:0!important}#channelMessages.cmd-forum-gallery .message-day{grid-column:1/-1}#channelMessages .cmd-forum-message-tags{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0}#channelMessages .cmd-forum-message-tag{padding:3px 8px;background:#553180;color:#f5ddff;border:1px solid #a275dc;border-radius:999px;font-size:12px}</style></head>');
body=body.replace("</head>",'<style>#channelMessages.cmd-media-channel{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));align-content:start;gap:12px!important;padding:14px!important}#channelMessages.cmd-media-channel .discord-message{box-sizing:border-box;width:100%!important;max-width:100%!important;margin:0!important;align-self:stretch!important;min-width:0!important;border-radius:16px!important}#channelMessages.cmd-media-channel .message-day{grid-column:1/-1}#channelMessages.cmd-media-channel .msg-image{display:block;max-height:350px;max-width:100%;width:100%;object-fit:contain;border-radius:12px}#channelMessages.cmd-media-channel .msg-main{min-width:0;max-width:100%}</style></head>');
  }
  // All CMD Sphere application views and the installed PWA share the same wallpaper controls.
  // The native + menu and direct messages must never create a second wallpaper dialog.
  if(typeof body==="string"&&/</.test(body)&&(
       body.includes('id="channelMessages"')||body.includes('id="messages"')||
       body.includes('id="msgs"')||body.includes('class="sphere-app"')||
       body.includes('<title>Profil · CMD Sphere</title>'))){
    body=body.replace(/<\/body>/i,'<script defer src="/cmd-personal-backgrounds.js?v=20261017-seamless4"></script></body>');
  }
  if(typeof body==="string"&&body.includes('rel="manifest"')&&/<\/body>/i.test(body)){
    const pwaIcons='<link rel="icon" type="image/x-icon" href="/favicon.ico?v='+cmdPwaRuntimeVersion+'"><link rel="icon" type="image/png" sizes="192x192" href="/pwa-icon-192.png?v='+cmdPwaRuntimeVersion+'"><link rel="icon" type="image/png" sizes="512x512" href="/pwa-icon-512.png?v='+cmdPwaRuntimeVersion+'"><link rel="apple-touch-icon" sizes="180x180" href="/pwa-icon-180.png?v='+cmdPwaRuntimeVersion+'">';
    body=body.replace(/<link\s+rel=["']apple-touch-icon["'][^>]*>/gi,'').replace(/<\/head>/i,pwaIcons+'</head>').replace(/<\/body>/i,'<script defer src="/cmd-pwa-update.js?v='+cmdPwaScriptVersion+'"></script></body>');
  }
  if(typeof body==="string"&&/<html\b/i.test(body)){
    body=body.replace(/<html\b/i,'<html class="cmd-depth-ui"').replace(/<\/head>/i,'<link rel="stylesheet" href="/cmd-ui-depth.css?v=20261016relief1"></head>').replace(/<\/body>/i,'<script defer src="/cmd-ui-depth.js?v=20261016relief1"></script></body>');
  }
  res.writeHead(status,{"content-type":"text/html; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer",...headers});res.end(body);
}
function dashboardPage(auth,initialNativeGuilds=[]){
  const user=String(auth?.user?.name||"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[ch]));
  const userDisplay=escHtml(auth?.user?.displayName||auth?.user?.name||"CMD");
  const userAvatar=escHtml(auth?.user?.avatar||"/app-icon.webp?v=5");
  const nativeGuilds=Array.isArray(initialNativeGuilds)?initialNativeGuilds:[];
  const nativeRailHtml=nativeGuilds.map(g=>{
    const label=escHtml(g.name||"Serveur"),rawIcon=String(g.icon||"").trim(),sourceId=String(g.source_discord_id||g.id||"");
    const icon=/^https?:\/\//i.test(rawIcon)||/^data:image\/(png|jpeg|webp|gif);base64,/i.test(rawIcon)||/^\/(?!\/)[\w./?=&%-]+$/.test(rawIcon)
      ?rawIcon:/^\d{15,22}$/.test(sourceId)&&/^[a-z0-9_]{12,100}$/i.test(rawIcon)
      ?"https://cdn.discordapp.com/icons/"+sourceId+"/"+rawIcon+(rawIcon.startsWith("a_")?".gif":".webp")+"?size=256":"";
    const initial=escHtml(String(g.name||"?").slice(0,2).toUpperCase());const visual=icon?'<img src="'+escHtml(icon)+'" alt="" onerror="this.parentElement.classList.add(\'cmd-icon-failed\')"><span class="rail-initial cmd-icon-fallback">'+initial+'</span>':'<span class="rail-initial">'+initial+'</span>';
    return '<a class="rail-server" href="/dashboard?openNative='+encodeURIComponent(g.id)+'" title="'+label+'">'+visual+'</a>';
  }).join("");
  const nativeListHtml=nativeGuilds.map(g=>'<a class="btn guild" href="/dashboard?openNative='+encodeURIComponent(g.id)+'"><strong>'+escHtml(g.name||"Serveur")+'</strong><br><span class="muted">CMD Sphere'+(g.source_discord_id?' · importé depuis un service externe':'')+'</span></a>').join("")||'<div class="empty">Aucun serveur CMD Sphere.</div>';
  const style='*{box-sizing:border-box}body{margin:0;font-family:Inter,system-ui,Segoe UI,Arial;background:radial-gradient(circle at 20% 0,#2b1c55 0,#0b0d15 38%,#05070b 100%);color:#fff;min-height:100vh}a{color:inherit}.wrap{max-width:1180px;margin:auto;padding:24px}.top{display:flex;align-items:center;gap:14px;justify-content:space-between;flex-wrap:wrap}.brand{display:flex;gap:12px;align-items:center}.logo{width:52px;height:52px;border-radius:15px;background:linear-gradient(135deg,#7c3aed,#ec4899);display:grid;place-items:center;font-weight:1000;box-shadow:0 10px 35px #7c3aed44}.muted{color:#aeb4c0}.btn{border:1px solid #ffffff22;background:#ffffff0d;color:#fff;border-radius:12px;padding:11px 14px;font-weight:800;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:8px}.btn:hover{background:#ffffff17}.primary{background:linear-gradient(135deg,#7c3aed,#db2777);border:0}.grid{display:grid;grid-template-columns:320px 1fr;gap:18px;margin-top:24px}.card{background:#10131bcc;border:1px solid #ffffff14;border-radius:18px;padding:16px;box-shadow:0 16px 50px #0005;backdrop-filter:blur(10px)}label{display:grid;gap:6px;font-size:13px;color:#c9ced8;margin-bottom:12px}input,select,textarea{width:100%;background:#080a10;border:1px solid #ffffff1d;color:#fff;border-radius:11px;padding:11px;font:inherit}textarea{min-height:84px;resize:vertical}.guild{width:100%;text-align:left;margin:7px 0}.guild.active{outline:2px solid #a78bfa}.bot{display:inline-flex;padding:3px 7px;border-radius:999px;background:#ffffff12;font-size:11px;margin-right:5px}.cols{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.section{margin-top:16px}.list{display:grid;gap:8px;max-height:460px;overflow:auto}.row{padding:10px 12px;border:1px solid #ffffff12;background:#ffffff08;border-radius:12px}.row small{color:#9aa1ad}.status{position:fixed;right:18px;bottom:18px;max-width:360px;padding:12px 15px;border-radius:12px;background:#111827;border:1px solid #ffffff22;display:none}.status.show{display:block}.hero{padding:70px 20px;text-align:center}.hero h1{font-size:clamp(38px,7vw,72px);margin:0 0 12px}.hero p{font-size:18px;color:#b9bfca;max-width:720px;margin:0 auto 24px}.empty{padding:30px;text-align:center;color:#aeb4c0}.sphere-app{min-height:100dvh;padding-left:82px;width:100%;max-width:100%;overflow-x:hidden}.sphere-app>.wrap{width:100%;max-width:none;margin:0;padding:16px clamp(12px,2vw,32px) 100px}.sphere-app>.wrap>.grid{width:100%;grid-template-columns:minmax(270px,320px) minmax(0,1fr);align-items:stretch}.sphere-app>.wrap>.grid>main{min-width:0;min-height:calc(100dvh - 200px)}.sphere-app #workspace{width:100%;min-width:0}.sphere-app #workspace .cols{grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))}@media(max-width:800px){.sphere-app>.wrap>.grid{grid-template-columns:minmax(0,1fr)}.sphere-app>.wrap>.grid>main{min-height:50dvh}}.server-rail{position:fixed;z-index:15;left:0;top:0;bottom:0;width:82px;background:#0d0a11;border-right:1px solid #ffffff10;padding:10px 9px;display:flex;flex-direction:column;align-items:center;gap:9px;overflow-y:auto}.server-rail::-webkit-scrollbar{display:none}.rail-home,.rail-server,.rail-plus,.rail-messages{width:56px;height:56px;min-height:56px;border:0;border-radius:19px;background:#24172d;color:#fff;display:grid;place-items:center;overflow:hidden;position:relative;transition:.16s}.rail-messages{font-size:26px;text-decoration:none;background:linear-gradient(135deg,#5865f2,#7c3aed)}.rail-messages:after{content:"MP";position:absolute;bottom:2px;left:50%;transform:translateX(-50%);font-size:7px;font-weight:1000;background:#09070dcb;padding:1px 4px;border-radius:4px}.rail-home:hover,.rail-server:hover,.rail-server.active,.rail-plus:hover,.rail-messages:hover{border-radius:15px;background:#5865f2}.rail-count{position:absolute;right:-1px;bottom:-1px;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#ed4245;color:#fff;border:3px solid #0d0a11;display:grid;place-items:center;font-size:10px;font-style:normal;font-weight:1000;z-index:5}.rail-home img,.rail-server img{width:100%;height:100%;object-fit:cover;object-position:center;border-radius:50%}.rail-server>.cmd-icon-fallback{display:none}.rail-server.cmd-icon-failed>img{display:none}.rail-server.cmd-icon-failed>.cmd-icon-fallback{display:grid;place-items:center;width:100%;height:100%}.rail-server.off{opacity:.4;filter:grayscale(.5)}.rail-server.off:after{content:"+";position:absolute;right:0;bottom:0;width:20px;height:20px;border-radius:50%;background:#5865f2;border:3px solid #0d0a11;display:grid;place-items:center;font-size:13px;font-weight:1000}.rail-initial{font-weight:950}.rail-folder-wrap{width:58px;display:flex;flex-direction:column;align-items:center;gap:6px;border-radius:18px;padding:3px 1px}.rail-folder{width:56px;height:56px;min-height:56px;border:0;border-radius:18px;background:color-mix(in srgb,var(--folder-color,#5865f2) 28%,#24172d);display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:3px;padding:7px;overflow:hidden;position:relative}.rail-folder:hover{border-radius:15px}.rail-folder .mini{border-radius:7px;background:#15121a;display:grid;place-items:center;overflow:hidden;font-size:10px;font-weight:900;color:#fff}.rail-folder .mini img{width:100%;height:100%;object-fit:cover}.rail-folder .mini.empty{padding:0;background:#ffffff0a}.rail-folder:after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:var(--folder-color,#5865f2)}.rail-folder-servers{display:none;flex-direction:column;gap:6px;align-items:center}.rail-folder-wrap.open .rail-folder-servers{display:flex}.rail-folder-wrap.open{background:color-mix(in srgb,var(--folder-color,#5865f2) 16%,transparent)}.folder-list-row{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid #ffffff12;border-radius:12px;background:#ffffff07;margin:8px 0}.folder-dot{width:24px;height:24px;border-radius:8px;flex:none}.folder-list-row .grow{flex:1;min-width:0}.folder-list-row b,.folder-list-row small{display:block}.folder-list-row small{color:#aeb4c0}.server-checks{display:grid;gap:7px;max-height:48dvh;overflow:auto;margin:12px 0}.server-check{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #ffffff10;border-radius:11px;background:#ffffff06}.server-check input{width:auto}.server-check img{width:36px;height:36px;border-radius:12px;object-fit:cover}.rail-sep{width:36px;height:2px;border-radius:3px;background:#ffffff17}.rail-plus{margin-top:auto;font-size:31px;color:#aab5ff}.rail-top{background:linear-gradient(135deg,#5b21b6,#db2777);font-size:27px;text-decoration:none}.rail-top:after{content:\"VOTE\";position:absolute;bottom:2px;left:50%;transform:translateX(-50%);font-size:7px;font-weight:1000;background:#09070dcb;padding:1px 4px;border-radius:4px}.logo-img{width:58px;height:58px;border-radius:16px;object-fit:cover;box-shadow:0 10px 35px #5b21b655}.user-dock{position:fixed;z-index:14;left:94px;bottom:12px;width:304px;min-height:62px;border:1px solid #ffffff12;background:#17131dcc;backdrop-filter:blur(18px);border-radius:16px;padding:8px;display:grid;grid-template-columns:46px minmax(0,1fr) auto;align-items:center;gap:10px;box-shadow:0 18px 50px #0008}.user-dock-avatar{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#25212b;border:3px solid #7c3aed}.user-dock-presence-indicator{position:absolute;left:39px;top:39px;width:18px;height:18px;border:3px solid #17131d;border-radius:50%;background:#23a55a;pointer-events:none;z-index:2}.user-dock-avatar,.user-dock-main{touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.user-dock-avatar:focus-visible,.user-dock-main:focus-visible{outline:2px solid #a78bfa;outline-offset:3px}.dock-presence-overlay{position:fixed;z-index:95;inset:0;background:#000b;display:none;align-items:flex-end;justify-content:center}.dock-presence-overlay.on{display:flex}.dock-presence-card{width:min(550px,100%);border-radius:24px 24px 0 0;background:#202028;padding:15px 19px calc(24px + env(safe-area-inset-bottom));box-shadow:0 12px 60px #0009}.dock-presence-handle{width:46px;height:5px;border-radius:8px;background:#4b4b54;margin:0 auto 12px}.dock-presence-head{display:flex;align-items:center;justify-content:space-between}.dock-presence-head h3{margin:8px 0 12px}.dock-presence-head button{background:transparent;color:#fff;border:0;font-size:20px}.dock-presence-modes button{display:flex;width:100%;border:0;border-bottom:1px solid #ffffff0e;color:#f4f4f6;background:transparent;text-align:left;padding:14px 5px;align-items:center;gap:12px}.dock-presence-modes button.selected{color:#a5b4fc;font-weight:900}.dock-presence-modes button i{width:15px;height:15px;border-radius:50%;flex:none}.dock-presence-modes button span{margin-left:auto}.dock-presence-card label{margin:14px 0 5px;font-weight:800}.dock-presence-card input,.dock-presence-card select{background:#12121b;color:#fff;width:100%;border:1px solid #ffffff30;border-radius:11px;padding:11px}.dock-presence-card #dockPresenceSave{background:#5865f2;color:#fff;border:0;border-radius:12px;padding:13px;width:100%;font-weight:900;margin-top:16px}.dock-presence-link{display:block;text-align:center;color:#c7c9fa;padding-top:12px;text-decoration:none}.user-dock-main{min-width:0}.user-dock-main b,.user-dock-main small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.user-dock-main small{color:#aeb4c0}.user-dock-actions{display:flex;gap:5px}.user-dock-actions a,.user-dock-actions button{width:34px;height:34px;border:0;border-radius:9px;background:#ffffff0a;color:#fff;display:grid;place-items:center;text-decoration:none;cursor:pointer;position:relative}.user-dock-actions a:hover,.user-dock-actions button:hover{background:#ffffff16}.dock-count{position:absolute;right:-4px;top:-4px;min-width:17px;height:17px;padding:0 4px;border-radius:999px;background:#ed4245;font-size:9px;font-weight:1000;display:none;place-items:center}.dock-count.on{display:grid}.dashboard-profile-pop,.dashboard-notif-pop{display:none;position:fixed;z-index:45;left:94px;bottom:82px;width:304px;background:#111214;border:1px solid #ffffff18;border-radius:18px;overflow:hidden;box-shadow:0 24px 70px #000c}.dashboard-profile-pop.on,.dashboard-notif-pop.on{display:block}.dashboard-profile-banner{height:80px;background:linear-gradient(135deg,#7c3aed,#24102f)}.dashboard-profile-body{padding:0 14px 14px}.dashboard-profile-avatar-wrap{position:relative;width:82px;height:82px;margin-top:-41px}.dashboard-profile-avatar{width:82px;height:82px;border-radius:50%;object-fit:cover;border:5px solid #111214}.dashboard-profile-deco{position:absolute;inset:-7px;display:grid;place-items:start end;font-size:25px}.dashboard-profile-body h3{margin:8px 0 2px}.dashboard-profile-body p{margin:7px 0;color:#b5bac1;font-size:13px}.dashboard-mini-tag{display:inline-flex;padding:4px 7px;border-radius:7px;background:#ffffff12;font-size:11px;font-weight:900}.dashboard-profile-links{display:flex;gap:6px;margin-top:10px}.dashboard-profile-links a{flex:1;text-align:center;text-decoration:none;background:#2b2d31;border-radius:9px;padding:8px}.dashboard-notif-pop{padding:13px}.dashboard-notif-line{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #ffffff0d}.dashboard-notif-line:last-child{border-bottom:0}@media(max-width:760px){.user-dock{left:88px;right:8px;width:auto;bottom:8px}.dashboard-profile-pop,.dashboard-notif-pop{left:88px;right:8px;width:auto;bottom:80px}.wrap{padding-bottom:92px}}.brand-logo{width:min(560px,92vw);display:block;margin:0 auto 20px;border-radius:24px;box-shadow:0 24px 70px #0009}.server-settings-head{display:flex;align-items:center;gap:12px;margin-bottom:14px}.server-settings-icon{width:64px;height:64px;border-radius:18px;background:#2b2d31;display:grid;place-items:center;overflow:hidden;font-size:30px}.server-settings-icon img{width:100%;height:100%;object-fit:cover}.settings-section-title{color:#9fa5af;font-weight:800;margin:18px 4px 8px}.settings-group{border:1px solid #ffffff10;background:#ffffff06;border-radius:14px;overflow:hidden}.settings-row{width:100%;border:0;border-bottom:1px solid #ffffff0d;background:transparent;color:#fff;padding:13px 14px;display:flex;align-items:center;gap:12px;text-align:left;font:inherit}.settings-row:last-child{border-bottom:0}.settings-row:hover{background:#ffffff0a}.settings-row .ico{width:30px;text-align:center;font-size:20px}.settings-row .grow{flex:1;min-width:0}.settings-row b,.settings-row small{display:block}.settings-row small{color:#9fa5af;margin-top:2px}.settings-row .chev{font-size:22px;color:#9fa5af}.add-modal{display:none;position:fixed;z-index:30;inset:0;background:#000b;align-items:center;justify-content:center;padding:18px}.add-modal.on{display:flex}.add-card{width:min(620px,100%);max-height:88dvh;overflow:auto;background:#1b1221;border:1px solid #ffffff16;border-radius:22px;padding:20px;box-shadow:0 28px 80px #000c}.add-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.add-choice{min-height:90px;text-align:left}.add-card input{width:100%;background:#09070d;border:1px solid #ffffff1c;border-radius:11px;padding:12px;color:#fff}.native-box{padding:13px;border:1px solid #ffffff12;border-radius:14px;background:#ffffff07;margin-top:10px}.native-box strong,.native-box small{display:block}.native-box small{color:#aeb4c0}.layout-dragging{opacity:.65!important;transform:none!important;z-index:auto!important}.rail-folder-wrap[data-layout-key],.rail-server[data-layout-key]{user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-user-drag:none;touch-action:pan-y}.rail-server[data-layout-key] img,.rail-folder-wrap[data-layout-key] img{pointer-events:none;-webkit-user-drag:none;-webkit-touch-callout:none;user-select:none}.discord-channel-list{display:grid;gap:7px}.channel-category{border:1px solid #ffffff0d;border-radius:13px;background:#ffffff04;overflow:hidden}.category-title{padding:10px 12px;color:#b5bac1;font-weight:900;background:#ffffff05}.channel-link,.channel-static{width:100%;display:flex;align-items:center;gap:9px;border:0;border-top:1px solid #ffffff0a;background:transparent;color:#d9dde3;padding:11px 12px;text-align:left;font:inherit}.channel-link:hover{background:#ffffff0d;color:#fff}.channel-link>span:first-child{font-size:22px;color:#949ba4;font-weight:900}.channel-link .channel-name{flex:1;min-width:0;overflow-wrap:anywhere;white-space:normal;line-height:1.35;font-weight:760}.channel-link small,.channel-static small{color:#8f96a0}.channel-link b{font-size:24px;color:#949ba4}.channelUnread{min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#ed4245;color:#fff;display:grid;place-items:center;font-size:10px;font-style:normal;font-weight:1000}.channel-overlay{display:none;position:fixed;inset:0;z-index:80;background:#313338;color:#dbdee1;grid-template-rows:auto minmax(0,1fr) auto}.channel-overlay.on{display:grid}.channel-head{display:flex;align-items:center;gap:12px;min-height:68px;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;border-bottom:1px solid #1f2023;background:#2b2d31}.channel-back{width:42px;height:42px;border:0;background:transparent;color:#fff;font-size:30px}.channel-head-main{min-width:0;flex:1}.channel-head-main b,.channel-head-main small{display:block}.channel-head-main b{font-size:20px;color:#fff}.channel-head-main small{color:#b5bac1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.channel-actions{display:flex;gap:6px}.channel-actions .btn{padding:9px 10px}.channel-messages{overflow:auto;padding:12px 10px 18px;scroll-behavior:smooth}.history-tools{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;padding:8px 0 16px}.discord-message{display:flex;gap:11px;padding:9px 8px;border-radius:8px}.message-day{display:flex;align-items:center;gap:10px;margin:18px 8px 10px;color:#949ba4;font-size:12px;font-weight:850}.message-day:before,.message-day:after{content:"";height:1px;background:#ffffff18;flex:1}.discord-message:hover{background:#2e3035}.msg-avatar{width:42px;height:42px;min-width:42px;border-radius:50%;overflow:hidden;background:#1e1f22;display:grid;place-items:center;font-weight:900}.msg-avatar img{width:100%;height:100%;object-fit:cover}.msg-main{min-width:0;flex:1}.msg-meta{display:flex;align-items:center;gap:7px;min-height:22px;flex-wrap:wrap}.msg-meta b{color:#f2f3f5;font-size:15px;font-weight:900}.msg-meta time{color:#949ba4;font-size:11px}.msg-text{font-size:15px;overflow-wrap:anywhere;word-break:break-word}.bot-badge{font-size:10px;background:#5865f2;color:white;border-radius:4px;padding:2px 4px;font-weight:900}.reply-mini{margin-left:auto;border:0;background:#1e1f22;color:#b5bac1;border-radius:7px;padding:4px 7px}.msg-text{line-height:1.42;word-break:break-word;color:#dbdee1}.msg-reply{border-left:3px solid #4e5058;padding-left:8px;color:#b5bac1;font-size:13px;margin:3px 0 5px}.msg-image-link{display:block;margin-top:8px}.msg-image{display:block;max-width:min(520px,100%);max-height:430px;border-radius:8px;object-fit:contain;background:#1e1f22}.msg-file{display:block;width:max-content;max-width:100%;margin-top:8px;padding:9px 10px;border-radius:8px;background:#1e1f22;color:#c7d2fe;text-decoration:none;overflow:hidden;text-overflow:ellipsis}.msg-embed{border-left:4px solid #5865f2;background:#2b2d31;border-radius:4px;padding:10px;margin-top:8px;max-width:520px}.msg-embed b,.msg-embed small{display:block;margin-bottom:5px}.embed-field{display:grid;gap:2px;margin-top:7px}.msg-stickers{margin-top:7px;color:#c4b5fd}.msg-reactions{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}.msg-reactions span{border:1px solid #4e5058;background:#2b2d31;border-radius:8px;padding:3px 7px}.msg-empty{color:#949ba4;font-style:italic}.channel-empty{padding:60px 20px;text-align:center;color:#949ba4}.channel-compose-wrap{background:#2b2d31;padding:0 14px calc(12px + env(safe-area-inset-bottom))}.reply-bar{display:none;align-items:center;gap:8px;background:#232428;padding:8px 10px;border-radius:9px 9px 0 0;color:#b5bac1;font-size:13px}.reply-bar.on{display:flex}.reply-bar span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.reply-bar button{border:0;background:transparent;color:#fff;font-size:18px}.channel-composer{display:flex;gap:7px;background:#383a40;border-radius:14px;padding:7px;align-items:flex-end}.channel-composer textarea{flex:1;min-height:42px;max-height:130px;resize:none;background:transparent;border:0;color:#f2f3f5;padding:10px 4px;outline:none}.channel-composer button{border:0;border-radius:9px;background:transparent;color:#d6d9df;padding:0 10px;font-weight:900;min-width:42px;height:42px;font-size:20px}.channel-composer button:hover{background:#ffffff0d}.channel-composer #channelSend{background:#5865f2;color:#fff;font-size:13px;padding:0 14px}.compose-preview{display:none;gap:7px;flex-wrap:wrap;padding:7px 2px}.compose-preview.on{display:flex}.compose-chip{display:flex;align-items:center;gap:7px;background:#1e1f22;border:1px solid #ffffff14;border-radius:10px;padding:7px 9px;max-width:240px}.compose-chip img{width:40px;height:40px;object-fit:cover;border-radius:7px}.compose-chip button{border:0;background:transparent;color:#fff}.compose-sheet{display:none;position:fixed;left:12px;right:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:80;background:#211427;border:1px solid #ffffff16;border-radius:22px;padding:14px;box-shadow:0 24px 70px #000b;backdrop-filter:blur(18px)}.compose-sheet.on{display:block}.compose-sheet-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:9px}.compose-tool{border:0;background:#ffffff0a;color:#fff;border-radius:14px;padding:12px 5px;display:grid;gap:7px;place-items:center;font-size:12px}.compose-tool b{font-size:24px}.emoji-sheet{display:none;position:fixed;left:12px;right:12px;bottom:calc(82px + env(safe-area-inset-bottom));z-index:81;background:#241128;border:1px solid #ffffff18;border-radius:22px;padding:12px;box-shadow:0 24px 70px #000b}.emoji-sheet.on{display:block}.emoji-tabs{display:flex;gap:6px;margin-bottom:10px}.emoji-tabs button{flex:1;border:0;border-radius:10px;background:#ffffff0c;color:#fff;padding:9px}.emoji-grid{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;max-height:230px;overflow:auto}.emoji-grid button{border:0;background:transparent;font-size:25px;padding:6px;border-radius:8px}.emoji-grid button:hover{background:#ffffff10}.poll-card{border-left:4px solid #a855f7;background:#25172d;border-radius:8px;padding:10px;margin-top:8px}.poll-card b{display:block;margin-bottom:8px}.poll-option{display:block;background:#ffffff0a;border:1px solid #ffffff10;border-radius:8px;padding:7px 9px;margin:5px 0}.send-note{color:#949ba4;font-size:11px;padding:5px 3px 0}.webhook-toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0 14px}.webhook-toolbar input{flex:1;min-width:180px}.webhook-guild{border:1px solid #ffffff12;border-radius:16px;overflow:hidden;background:#ffffff05;margin:12px 0}.webhook-guild-head{display:flex;align-items:center;gap:10px;padding:12px;background:#ffffff08}.webhook-guild-head img{width:38px;height:38px;border-radius:13px;object-fit:cover}.webhook-guild-head .grow{flex:1;min-width:0}.webhook-guild-head b,.webhook-guild-head small{display:block}.webhook-guild-head small{color:#9aa1ad}.webhook-row{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 14px;border-top:1px solid #ffffff0c}.webhook-row img,.webhook-avatar{width:48px;height:48px;border-radius:50%;object-fit:cover;background:#25272d;display:grid;place-items:center;font-size:22px}.webhook-main{min-width:0}.webhook-main b,.webhook-main small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.webhook-main small{color:#aeb4c0;margin-top:3px}.webhook-id{font-size:10px;color:#737b88}.webhook-empty{padding:28px;text-align:center;color:#aeb4c0}.bot-manager-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.bot-card{border:1px solid #ffffff12;background:#ffffff06;border-radius:14px;padding:12px;display:grid;grid-template-columns:48px minmax(0,1fr);gap:10px;align-items:center}.bot-card .bot-avatar{width:48px;height:48px;border-radius:50%;background:#27282d;display:grid;place-items:center;overflow:hidden;font-size:22px}.bot-card .bot-avatar img{width:100%;height:100%;object-fit:cover}.bot-card .bot-info{min-width:0}.bot-card b,.bot-card small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bot-card small{color:#aeb4c0}.bot-card .bot-actions{grid-column:1/-1;display:flex;gap:7px;flex-wrap:wrap}.bot-section{margin:16px 0}.bot-guild{border:1px solid #ffffff12;border-radius:14px;padding:12px;margin:10px 0;background:#ffffff04}.generic-bot-form{display:grid;grid-template-columns:1fr 140px auto;gap:8px}.generic-bot-form input{min-width:0}@media(max-width:680px){.bot-manager-grid{grid-template-columns:1fr}.generic-bot-form{grid-template-columns:1fr}}.mirror-hero{padding:16px;border-radius:16px;background:linear-gradient(135deg,#1d4ed8,#6d28d9,#be185d);margin-bottom:14px}.mirror-hero h2{margin:0 0 6px}.mirror-stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;margin:12px 0}.mirror-stat{background:#ffffff0b;border:1px solid #ffffff12;border-radius:12px;padding:12px;text-align:center}.mirror-stat b{display:block;font-size:22px}.mirror-stat small{color:#aeb4c0}.mirror-progress{height:10px;border-radius:999px;background:#ffffff12;overflow:hidden;margin:12px 0}.mirror-progress>span{display:block;height:100%;width:0;background:linear-gradient(90deg,#5865f2,#a855f7,#ec4899);transition:width .25s}.mirror-log{background:#090b10;border:1px solid #ffffff12;border-radius:12px;padding:11px;max-height:220px;overflow:auto;color:#cbd5e1;font-size:12px;white-space:pre-wrap}.hidden{display:none!important}@media(max-width:850px){.sphere-app{padding-left:72px}.server-rail{width:72px;padding-inline:7px}.rail-home,.rail-server,.rail-plus{width:52px;height:52px;min-height:52px}.grid{grid-template-columns:1fr}.grid>aside.card{display:none}.cols{grid-template-columns:1fr}.wrap{padding:14px}.top{align-items:flex-start}.brand>div:not(.logo-img){min-width:0}.add-grid{grid-template-columns:1fr}}';
  const cmdVisualPolish='<style id="cmd-dashboard-visual-v1">body{background:radial-gradient(ellipse at 70% 0%,#49217b44,transparent 70%),#090a13}.card{border:1px solid #c4a3ff26;box-shadow:0 12px 36px #0005,inset 0 1px #ffffff10;backdrop-filter:blur(12px)}.btn,button{touch-action:manipulation;transition:transform .15s,box-shadow .15s}.btn:active,button:not(:disabled):active{transform:scale(.975)}.btn:focus-visible,button:focus-visible{outline:2px solid #b58aff;outline-offset:3px}.btn.primary{background:linear-gradient(125deg,#6533d6,#9b4dff,#6730cc);box-shadow:0 6px 24px #823eff45}.btn:hover{border-color:#b48aff}img[src*="/universe/v2/"],img[src*="/avatars/v4/"]{object-fit:contain;max-width:100%}@media(max-width:850px){.btn,button{min-height:42px}}@media(prefers-reduced-motion:reduce){.btn,button{transition:none}}</style>';
  if(!auth)return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>CMD Sphere</title><meta name="theme-color" content="#9b4dff"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/app-icon.webp?v=5"><style>'+style+'.authbox{width:min(920px,94vw);margin:0 auto;display:grid;grid-template-columns:1fr 1fr;gap:14px;text-align:left}.authpanel{background:#121019dd;border:1px solid #ffffff14;border-radius:20px;padding:18px}.authpanel h2{margin-top:0}.authpanel .btn{width:100%;justify-content:center}.authpanel input{margin-bottom:10px}.or{text-align:center;color:#8e8795;margin:14px 0}@media(max-width:720px){.authbox{grid-template-columns:1fr}}</style></head><body><div class="hero" style="padding-bottom:22px"><img class="brand-logo" src="/brand-logo.webp?v=5" alt="CMD Sphere"><h1>CMD Sphere</h1><p>Un seul compte CMD Sphere. Connecte-toi avec un compte externe lié ou directement avec ton compte CMD Sphere.</p></div><div class="authbox"><div class="authpanel"><h2>Connexion avec un compte lié</h2><p class="muted">Ton compte externe peut être associé à CMD Sphere sans perdre tes serveurs accessibles.</p><a class="btn primary" href="/dashboard-login">💬 Continuer avec mon compte lié</a><div class="or">ou</div><h2>Se connecter</h2><form id="nativeLogin"><input name="username" autocomplete="username" placeholder="Identifiant CMD Sphere" required minlength="3" maxlength="32"><input name="password" autocomplete="current-password" type="password" placeholder="Mot de passe" required minlength="6" maxlength="128"><button class="btn" type="submit">Connexion CMD Sphere</button><p><a href="/account-recovery">Mot de passe oublié ? / Vérifier mon e-mail</a></p></form></div><div class="authpanel"><h2>Créer un compte CMD Sphere</h2><p class="muted">Pas besoin de Discord. Tu pourras le lier plus tard au même compte.</p><form id="nativeSignup"><input name="displayName" autocomplete="name" placeholder="Nom affiché" maxlength="80"><input name="username" autocomplete="username" placeholder="Identifiant (3 à 32 caractères)" required minlength="3" maxlength="32"><input name="email" autocomplete="email" type="email" placeholder="Adresse e-mail obligatoire" required maxlength="254"><input name="password" autocomplete="new-password" type="password" placeholder="Mot de passe (6 caractères minimum)" required minlength="6" maxlength="128"><button class="btn primary" type="submit">Créer mon compte</button></form><p id="authMsg" class="muted"></p></div></div><script>async function account(url,form){const msg=document.getElementById("authMsg");msg.textContent="";const body=Object.fromEntries(new FormData(form));const r=await fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Erreur");if(url.includes("/signup")){msg.textContent=d.message||"Vérifie ta boîte e-mail.";return;}location.href="/dashboard"}document.getElementById("nativeLogin").onsubmit=async e=>{e.preventDefault();try{await account("/api/account/login",e.currentTarget)}catch(x){document.getElementById("authMsg").textContent=x.message}};document.getElementById("nativeSignup").onsubmit=async e=>{e.preventDefault();try{await account("/api/account/signup",e.currentTarget)}catch(x){document.getElementById("authMsg").textContent=x.message}}</script></body></html>';
  const script=String.raw`
  const S={guild:null,bot:null,structure:null,nativeGuild:null,nativeChannels:new Map(),nativeImportedOwner:false};const CHAT={open:false,mode:'discord',guildId:null,bot:null,channelId:null,name:'',messages:[],nextBefore:null,hasMore:false,loading:false,replyTo:null,poll:null,pendingAttachments:[],pendingPoll:null,recording:false,recorder:null,forumGallery:false,forumTags:[],forumFilter:''};const qs=s=>document.querySelector(s);
  window.cmdSphereMessageActions={
    mode:()=>CHAT.mode,
    context:()=>CHAT.mode==="native"?{guildId:String(CHAT.guildId||""),channelId:String(CHAT.channelId||""),channelType:String(CHAT.channelType||"text")}:null,
    delete:async id=>{if(CHAT.mode!=="native")throw new Error("Suppression disponible uniquement pour les messages CMD Sphere natifs.");const res=await fetch("/api/native/messages/delete",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:CHAT.guildId,channelId:CHAT.channelId,messageId:String(id)})});const body=await res.json();if(!res.ok)throw new Error(body.error||"Suppression impossible");CHAT.messages=CHAT.messages.filter(m=>String(m.id)!==String(id));renderChannelMessages();return body},
    edit:async(id,content)=>{if(CHAT.mode!=="native")throw new Error("Modification disponible uniquement pour les messages natifs.");const res=await fetch("/api/native/messages/edit",{method:"POST",credentials:"same-origin",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:CHAT.guildId,channelId:CHAT.channelId,messageId:String(id),content})});const body=await res.json();if(!res.ok)throw new Error(body.error||"Modification impossible");const m=CHAT.messages.find(x=>String(x.id)===String(id));if(m)m.content=content;renderChannelMessages();return body},
    reply:id=>{const m=CHAT.messages.find(x=>String(x.id)===String(id));if(!m)throw new Error("Message introuvable");replyDiscordMessage(id,m.author?.displayName||m.author?.username||"Utilisateur",String(m.content||"").slice(0,90));qs("#channelInput")?.focus()}
  };

  function esc(v){return String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))}
  function toast(m,ok=true){const e=qs('#status');e.textContent=m;e.style.borderColor=ok?'#34d39966':'#fb718566';e.classList.add('show');setTimeout(()=>e.classList.remove('show'),3500)}
  async function api(url,opt){const r=await fetch(url,{cache:'no-store',...opt,headers:{'content-type':'application/json',...(opt&&opt.headers||{})}}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Erreur');return d}
  function rememberDashboardPosition(kind,guildId,channelId){
    if(!guildId)return;
    try{
      const url=new URL(location.href);
      if(url.pathname!=="/dashboard")return;
      const key=kind==="native"?"openNative":"openGuild",other=kind==="native"?"openGuild":"openNative";
      const same=url.searchParams.get(key)===String(guildId);
      url.searchParams.delete(other);url.searchParams.set(key,String(guildId));
      if(channelId)url.searchParams.set("openChannel",String(channelId));
      else if(!same)url.searchParams.delete("openChannel");
      history.replaceState(history.state||{},"",url.pathname+url.search+url.hash);
    }catch{}
  }
  function iconUrl(g){if(!g||!g.icon)return '';const v=String(g.icon).trim();if(/^https?:\/\//i.test(v)||/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v)||/^\/(?!\/)[\w./?=&%-]+$/.test(v))return v;const id=String(g.source_discord_id||g.id||'');if(/^\d{15,22}$/.test(id)&&/^[a-z0-9_]{12,100}$/i.test(v))return 'https://cdn.discordapp.com/icons/'+id+'/'+v+(v.startsWith('a_')?'.gif':'.webp')+'?size=256';return ''}
  function iconHtml(g){const u=iconUrl(g),initial=esc((g.name||'?').slice(0,2).toUpperCase());return u?'<img src="'+esc(u)+'" alt="" onerror="this.parentElement.classList.add(\'cmd-icon-failed\')"><span class="rail-initial cmd-icon-fallback" aria-hidden="true">'+initial+'</span>':'<span class="rail-initial">'+initial+'</span>'}
  async function loadGuilds(){
    const results=await Promise.allSettled([api('/api/dashboard/guilds'),api('/api/native/guilds'),api('/api/folders'),api('/api/server-layout')]);
    const [d,n,fd,ld]=results.map((r,i)=>r.status==='fulfilled'?r.value:([{guilds:[]},{guilds:[]},{folders:[]},{itemKeys:[]}][i]));
    const failed=results.filter(r=>r.status==='rejected');
    if(failed.length)toast('Affichage partiel : '+failed.map(r=>r.reason?.message||'service indisponible').join('; '),false);
    const e=qs('#guilds'),rail=qs('#railGuilds');e.innerHTML='';rail.innerHTML='';
    const nativeGuilds=n.guilds||[],sourceIds=new Set(nativeGuilds.map(x=>String(x.source_discord_id||'')).filter(Boolean));
    const entries=[];
    for(const g of nativeGuilds)entries.push({key:'native:'+g.id,kind:'native',g});
    for(const g of d.guilds||[])if(!sourceIds.has(String(g.id)))entries.push({key:'discord:'+g.id,kind:'discord',g});
    const byKey=new Map(entries.map(x=>[x.key,x])),foldered=new Set(),folderMap=new Map();
    window.__cmdFolderState={folders:fd.folders||[],entries,layout:ld.itemKeys||[]};window.__nativeGuilds=nativeGuilds;
    window.__discordManagedGuilds=d.guilds||[];
    function railButton(entry,inFolder=false){
      const r=document.createElement('button');r.className='rail-server '+(entry.kind==='discord'&&!entry.g.installed?'off':'');r.title=entry.g.name;r.innerHTML=iconHtml(entry.g);
      if(entry.kind==='native'){r.dataset.nativeId=entry.g.id;const n=Number(entry.g.unread_count||0);if(n)r.insertAdjacentHTML('beforeend','<i class="rail-count">'+Math.min(99,n)+'</i>')}
      if(inFolder)r.dataset.folderChildKey=entry.key;else r.dataset.layoutKey=entry.key;
      r.onclick=()=>{if(Date.now()<(window.__suppressRailClick||0))return;entry.kind==='native'?selectNative(entry.g,r):selectGuild(entry.g,null,r)};
      return r;
    }
    function mini(entry){
      const m=document.createElement('span');m.className='mini';
      if(!entry){m.classList.add('empty');return m}
      const u=iconUrl(entry.g);if(u){const im=document.createElement('img');im.src=u;im.alt='';m.appendChild(im)}else m.textContent=(entry.g.name||'?').slice(0,1).toUpperCase();
      return m;
    }
    function makeFolder(folder){
      const keys=(folder.serverKeys||[]).filter(k=>byKey.has(k));if(!keys.length)return null;
      keys.forEach(k=>foldered.add(k));
      const wrap=document.createElement('div');wrap.className='rail-folder-wrap'+(folder.collapsed?'':' open');wrap.style.setProperty('--folder-color',folder.color||'#5865F2');wrap.dataset.layoutKey='folder:'+folder.id;wrap.dataset.folderId=folder.id;
      const b=document.createElement('button');b.className='rail-folder';b.title=folder.name+' · appuie pour ouvrir/fermer';
      for(let i=0;i<4;i++)b.appendChild(mini(byKey.get(keys[i])));
      const folderUnread=keys.reduce((n,k)=>n+(byKey.get(k)?.kind==='native'?Number(byKey.get(k).g.unread_count||0):0),0);if(folderUnread)b.insertAdjacentHTML('beforeend','<i class="rail-count">'+Math.min(99,folderUnread)+'</i>');
      const children=document.createElement('div');children.className='rail-folder-servers';children.dataset.folderId=folder.id;
      keys.forEach(k=>{const child=railButton(byKey.get(k),true);const remove=document.createElement('button');remove.type='button';remove.className='cmd-folder-remove';remove.textContent='×';remove.title='Sortir ce serveur du dossier';remove.setAttribute('aria-label','Sortir '+byKey.get(k).g.name+' du dossier');remove.style.cssText='position:absolute;right:-3px;top:-3px;z-index:2;border-radius:50%;width:23px;height:23px;background:#31263f;color:white;border:1px solid #a58abf;cursor:pointer;font-size:18px;line-height:18px';child.style.position='relative';remove.onclick=async ev=>{ev.preventDefault();ev.stopPropagation();remove.disabled=true;try{await api('/api/folders/save',{method:'POST',body:JSON.stringify({id:folder.id,name:folder.name,color:folder.color,serverKeys:(folder.serverKeys||[]).filter(x=>x!==k)})});await loadGuilds();toast('Serveur sorti du dossier')}catch(e){remove.disabled=false;toast(e.message,false)}};child.appendChild(remove);children.appendChild(child)});
      b.onclick=async()=>{if(Date.now()<(window.__suppressRailClick||0))return;wrap.classList.toggle('open');try{await api('/api/folders/collapse',{method:'POST',body:JSON.stringify({id:folder.id,collapsed:!wrap.classList.contains('open')})})}catch{}};
      wrap.appendChild(b);wrap.appendChild(children);return wrap;
    }
    for(const folder of fd.folders||[]){const node=makeFolder(folder);if(node)folderMap.set('folder:'+folder.id,node)}
    const nodes=new Map();
    for(const entry of entries)if(!foldered.has(entry.key))nodes.set(entry.key,railButton(entry,false));
    for(const [k,v] of folderMap)nodes.set(k,v);
    const appended=new Set();
    for(const key of ld.itemKeys||[]){const node=nodes.get(key);if(node&&!appended.has(key)){rail.appendChild(node);appended.add(key)}}
    for(const [key,node] of nodes)if(!appended.has(key)){rail.appendChild(node);appended.add(key)}
    setupRailReorder();
    window.__cmdRefreshGuildRail=loadGuilds;
    for(const g of d.guilds||[]){
      const b=document.createElement('button');b.className='btn guild'+(g.installed?'':' off');b.innerHTML='<strong>'+esc(g.name)+'</strong><br><span class="muted">'+(g.installed?g.availableBots.map(x=>esc(x.name)).join(' · '):'Aucun bot CMD installé')+'</span>';b.onclick=()=>selectGuild(g,b);e.appendChild(b);
    }
    if(!e.children.length)e.innerHTML='<div class="empty">Tes serveurs liés apparaîtront ici.</div>';
    const params=new URLSearchParams(location.search),openGuild=params.get('openGuild'),openNative=params.get('openNative');
    if(openNative&&!window.__openedNativeFromQuery){const entry=entries.find(x=>x.kind==='native'&&String(x.g.id)===String(openNative));if(entry){window.__openedNativeFromQuery=true;const btn=[...rail.querySelectorAll('.rail-server')].find(b=>b.dataset.nativeId===String(entry.g.id));void selectNative(entry.g,btn)}}
    else if(openGuild&&!window.__openedGuildFromQuery){const entry=entries.find(x=>x.kind==='discord'&&String(x.g.id)===String(openGuild));if(entry){window.__openedGuildFromQuery=true;const btn=[...rail.querySelectorAll('.rail-server')].find(b=>b.title===entry.g.name);selectGuild(entry.g,null,btn)}}
    refreshUnread().catch(()=>{});
  }
  async function saveRailLayout(){
    const keys=[...qs('#railGuilds').children].map(x=>x.dataset.layoutKey).filter(Boolean);
    try{await api('/api/server-layout',{method:'POST',body:JSON.stringify({itemKeys:keys})})}catch(e){toast(e.message,false)}
  }
  function setupRailReorder(){
    const rail=qs('#railGuilds');if(rail.__reorderCleanup)rail.__reorderCleanup();
    let timer=null,startX=0,startY=0,pointer=null,menu=null;
    const cancel=()=>{clearTimeout(timer);timer=null;pointer=null};
    const close=()=>{menu?.remove();menu=null};
    function show(item){
      close();window.__suppressRailClick=Date.now()+900;
      menu=document.createElement('div');menu.setAttribute('role','dialog');
      menu.style.cssText='position:fixed;left:76px;top:50%;transform:translateY(-50%);z-index:9999;background:#25232d;color:white;border:1px solid #777;border-radius:12px;padding:12px;display:grid;gap:8px;max-width:calc(100vw - 90px);box-shadow:0 8px 30px #0009';
      const title=document.createElement('strong');title.textContent=item.title||item.querySelector('button')?.title||'Ordre des serveurs';menu.appendChild(title);
      const add=(label,action)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=label;b.onclick=async()=>{action();close();await saveRailLayout()};menu.appendChild(b)};
      add('↑ Tout en haut',()=>rail.prepend(item));
      add('↑ Monter',()=>{if(item.previousElementSibling)rail.insertBefore(item,item.previousElementSibling)});
      add('↓ Descendre',()=>{if(item.nextElementSibling)rail.insertBefore(item.nextElementSibling,item)});
      add('↓ Tout en bas',()=>rail.appendChild(item));
      const handle=document.createElement('button');handle.type='button';handle.className='btn';handle.textContent='↕ Glisser pour déplacer';handle.style.touchAction='none';handle.onpointerdown=e=>{
        e.preventDefault();e.stopPropagation();const id=e.pointerId;handle.setPointerCapture(id);item.classList.add('layout-dragging');let destination=null,before=true;
        const move=ev=>{if(ev.pointerId!==id)return;const bounds=rail.getBoundingClientRect();if(ev.clientY<bounds.top+35)rail.scrollTop-=18;else if(ev.clientY>bounds.bottom-35)rail.scrollTop+=18;
          const nodes=[...rail.children].filter(x=>x!==item&&x.dataset.layoutKey);destination=nodes.find(x=>ev.clientY<x.getBoundingClientRect().bottom)||nodes[nodes.length-1]||null;
          if(destination){const r=destination.getBoundingClientRect();before=ev.clientY<r.top+r.height/2;nodes.forEach(x=>x.style.outline='');destination.style.outline='2px solid #a78bfa'}
        };
        const finish=ev=>{if(ev.pointerId!==id)return;handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',finish);handle.removeEventListener('pointercancel',finish);handle.removeEventListener('lostpointercapture',finish);item.classList.remove('layout-dragging');[...rail.children].forEach(x=>x.style.outline='');if(ev.type==='pointerup'&&destination){rail.insertBefore(item,before?destination:destination.nextSibling);close();void saveRailLayout()}};
        handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);handle.addEventListener('lostpointercapture',finish);
      };menu.appendChild(handle);
      const done=document.createElement('button');done.className='btn';done.textContent='Fermer';done.onclick=close;menu.appendChild(done);document.body.appendChild(menu);
    }
    const down=e=>{if(e.button!==0||pointer!==null)return;const item=e.target.closest('[data-layout-key]');if(!item||item.parentNode!==rail||e.target.closest('[data-folder-child-key]'))return;pointer=e.pointerId;startX=e.clientX;startY=e.clientY;timer=setTimeout(()=>{cancel();show(item)},450)};
    const move=e=>{if(e.pointerId===pointer&&Math.hypot(e.clientX-startX,e.clientY-startY)>8)cancel()};
    const context=e=>{const item=e.target.closest('[data-layout-key]');if(item&&item.parentNode===rail&&!e.target.closest('[data-folder-child-key]')){e.preventDefault();cancel();show(item)}};
    const click=e=>{if(Date.now()<(window.__suppressRailClick||0)){e.preventDefault();e.stopPropagation()}};
    rail.ondragstart=e=>{e.preventDefault();return false};
    rail.querySelectorAll('img,[data-layout-key]').forEach(el=>el.draggable=false);
    rail.addEventListener('contextmenu',context);rail.addEventListener('pointerdown',down);rail.addEventListener('click',click,true);window.addEventListener('pointermove',move);window.addEventListener('pointerup',cancel);window.addEventListener('pointercancel',cancel);
    rail.__reorderCleanup=()=>{cancel();close();rail.removeEventListener('contextmenu',context);rail.removeEventListener('pointerdown',down);rail.removeEventListener('click',click,true);window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',cancel);window.removeEventListener('pointercancel',cancel)};
  }
  function closeFolderManager(){qs('#folderModal').classList.remove('on')}
  async function openFolderManager(folderId=''){
    qs('#folderModal').classList.add('on');const box=qs('#folderBody');box.innerHTML='<p class="muted">Chargement…</p>';
    try{
      const [fd,n,d]=await Promise.all([api('/api/folders'),api('/api/native/guilds'),api('/api/dashboard/guilds')]);
      const folders=fd.folders||[];
      if(!folderId){
        box.innerHTML='<h2>Dossiers de serveurs</h2><p class="muted">Regroupe tes serveurs CMD Sphere dans des dossiers. Appuie sur un dossier dans la barre de gauche pour l’ouvrir ou le fermer.</p><button class="btn primary" id="newFolder">＋ Nouveau dossier</button><div id="folderList"></div>';
        const list=qs('#folderList');
        list.innerHTML=folders.map(f=>'<div class="folder-list-row"><span class="folder-dot" style="background:'+esc(f.color||'#5865F2')+'"></span><span class="grow"><b>'+esc(f.name)+'</b><small>'+Number((f.serverKeys||[]).length)+' serveur(s)</small></span><button class="btn folderEdit" data-id="'+esc(f.id)+'">Modifier</button></div>').join('')||'<p class="muted">Aucun dossier pour le moment.</p>';
        qs('#newFolder').onclick=()=>openFolderManager('new');box.querySelectorAll('.folderEdit').forEach(b=>b.onclick=()=>openFolderManager(b.dataset.id));return;
      }
      const existing=folderId==='new'?null:folders.find(x=>x.id===folderId);if(folderId!=='new'&&!existing)throw new Error('Dossier introuvable.');
      const selected=new Set(existing?.serverKeys||[]),nativeGuilds=n.guilds||[],sourceIds=new Set(nativeGuilds.map(x=>String(x.source_discord_id||'')).filter(Boolean));
      const choices=[];
      for(const g of nativeGuilds)choices.push({key:'native:'+g.id,name:g.name,icon:iconUrl(g)});
      for(const g of d.guilds||[])if(!sourceIds.has(String(g.id)))choices.push({key:'discord:'+g.id,name:g.name,icon:iconUrl(g)});
      box.innerHTML='<h2>'+(existing?'Paramètres du dossier':'Nouveau dossier')+'</h2><form id="folderForm"><label>Nom du dossier<input name="name" required maxlength="60" value="'+esc(existing?.name||'')+'" placeholder="Ex. Extinction"></label><label>Couleur du dossier<input name="color" type="color" value="'+esc(existing?.color||'#9B59B6')+'"></label><h3>Serveurs dans ce dossier</h3><div class="server-checks">'+choices.map(c=>'<label class="server-check">'+(c.icon?'<img src="'+esc(c.icon)+'" alt="">':'<span style="width:36px;height:36px;border-radius:12px;background:#35373c;display:grid;place-items:center">◎</span>')+'<input type="checkbox" name="serverKey" value="'+esc(c.key)+'" '+(selected.has(c.key)?'checked':'')+'><span>'+esc(c.name)+'</span></label>').join('')+'</div><p><button class="btn primary">Enregistrer</button> <button class="btn" type="button" id="folderBack">Retour</button>'+(existing?' <button class="btn" type="button" id="folderDelete" style="border-color:#ef444466;color:#fca5a5">Supprimer le dossier</button>':'')+'</p></form>';
      qs('#folderBack').onclick=()=>openFolderManager();
      if(existing)qs('#folderDelete').onclick=async()=>{if(!confirm('Supprimer le dossier '+existing.name+' ? Les serveurs resteront disponibles.'))return;try{await api('/api/folders/delete',{method:'POST',body:JSON.stringify({id:existing.id})});await loadGuilds();openFolderManager();toast('Dossier supprimé')}catch(e){toast(e.message,false)}};
      qs('#folderForm').onsubmit=async ev=>{ev.preventDefault();const f=new FormData(ev.currentTarget),serverKeys=f.getAll('serverKey');try{await api('/api/folders/save',{method:'POST',body:JSON.stringify({id:existing?.id||'',name:f.get('name'),color:f.get('color'),serverKeys})});await loadGuilds();openFolderManager();toast('Dossier enregistré')}catch(e){toast(e.message,false)}};
    }catch(e){box.innerHTML='<h2>Dossiers</h2><p>'+esc(e.message)+'</p>'}
  }
  async function selectGuild(g,el,railEl){closeDiscordChannel();qs('.sphere-app')?.classList.remove('cmd-native-selected');document.querySelectorAll('.guild,.rail-server').forEach(x=>x.classList.remove('active'));el&&el.classList.add('active');railEl&&railEl.classList.add('active');S.guild=g;S.nativeGuild=null;rememberDashboardPosition('discord',g.id);S.bot=g.availableBots[0]?.id||null;qs('#serverSettingsBtn').disabled=false;qs('#gtitle').textContent=g.name;qs('#gbots').innerHTML=g.availableBots.map(x=>'<span class="bot">'+esc(x.name)+'</span>').join('');qs('#refresh').disabled=!g.installed;if(!g.installed){qs('#workspace').className='empty';qs('#workspace').innerHTML='<h2>'+esc(g.name)+'</h2><p>Ce serveur lié est visible car tu le gères, mais aucun bot CMD n’y est installé. Il reste grisé dans la barre à gauche.</p><button class="btn primary" onclick="openAdd(\'import\')">Importer / connecter</button>';return}await loadStructure()}
  function nativeChannelListItem(gid,x){
    const openable=['text','announcement','forum','media','voice'].includes(String(x.type||'')),unread=Number(x.unread_count||0);
    const badge=unread?'<span class="cmd-channel-badge">'+Math.min(99,unread)+'</span>':'';
    const archiveCount=Number(x.archived_count||0);
    const archived=archiveCount?'<span class="cmd-channel-archive-count" title="'+archiveCount+' messages archivés">📜 '+(archiveCount>=1000?Math.round(archiveCount/100)/10+'k':archiveCount)+'</span>':'';
    return openable?'<a class="cmd-channel-row" href="/native/'+encodeURIComponent(String(gid))+'?channel='+encodeURIComponent(String(x.id))+'" data-native-channel="'+esc(String(x.id))+'" data-native-name="'+esc(String(x.name||'salon'))+'"><span class="cmd-channel-icon">'+(x.type==='voice'?'🔊':'#')+'</span><span class="cmd-channel-title">'+esc(x.name)+'</span>'+badge+archived+'</a>':'<div class="cmd-channel-row static" aria-disabled="true"><span class="cmd-channel-icon">'+((x.type==='voice')?'🔊':'#')+'</span><span class="cmd-channel-title">'+esc(x.name)+'</span></div>';
  }
  async function nativeSubmit(ev,action,gid){
    ev.preventDefault();const f=new FormData(ev.currentTarget),body={action,nativeGuildId:gid};for(const [k,v] of f)body[k]=v;
    if(S.nativeGuild?.source_discord_id&&!confirm('Confirmer la modification du salon CMD Sphere. Le serveur externe ne sera pas modifié. Continuer ?'))return;
    try{const out=await api('/api/native/action',{method:'POST',body:JSON.stringify(body)});toast(out.warning||'Modification CMD Sphere enregistrée',!out.warning);await selectNative(S.nativeGuild)}catch(e){toast(e.message,false)}
  }
  async function selectNative(g,railEl){
    closeDiscordChannel();
    document.querySelectorAll('.guild,.rail-server').forEach(x=>x.classList.remove('active'));railEl&&railEl.classList.add('active');
    qs('.sphere-app')?.classList.add('cmd-native-selected');
    S.guild=null;S.bot=null;S.structure=null;S.nativeGuild=g;rememberDashboardPosition('native',g.id);qs('#refresh').disabled=false;qs('#serverSettingsBtn').disabled=false;qs('#gtitle').textContent=g.name;qs('#gbots').innerHTML='<span class="bot">CMD Sphere · autonome</span>';
    try{
      const d=await api('/api/native/guild/'+encodeURIComponent(g.id)),cats=(d.channels||[]).filter(x=>x.type==='category'),chs=(d.channels||[]).filter(x=>x.type!=='category'),admin=['owner','admin'].includes(String(d.member?.membership_role||''));
      S.nativeChannels=new Map((d.channels||[]).map(ch=>[String(ch.id),ch]));
      S.nativeImportedOwner=String(d.member?.membership_role||'')==='owner';
      qs('#workspace').dataset.nativeGuildId=String(g.id);
      let create='';
      if(admin){
        create='<div class="cols section"><form id="nativeCatForm" class="card"><h3>Nouvelle catégorie</h3><label>Nom<input name="name" maxlength="100" required></label><button class="btn primary">Créer</button></form><form id="nativeChForm" class="card"><h3>Nouveau salon</h3><label>Nom<input name="name" maxlength="100" required></label><label>Type<select name="type"><option value="text">Texte</option><option value="voice">Vocal</option><option value="announcement">Annonce</option><option value="forum">Forum</option></select></label><label>Catégorie<select name="parentId"><option value="">Aucune</option>'+cats.map(c=>'<option value="'+esc(c.id)+'">'+esc(c.name)+'</option>').join('')+'</select></label><button class="btn primary">Créer</button></form></div>';
      }
      qs('#workspace').className='';
      const headIcon=d.guild.icon?'<img src="'+esc(String(d.guild.icon))+'" alt="">':'';
      const heading='<header class="cmd-server-head">'+(d.guild.server_banner&&/^data:image[/](png|jpeg|webp|gif);base64,/.test(d.guild.server_banner)?'<img alt="" decoding="async" style="display:block;width:100%;aspect-ratio:3/1;object-fit:cover;border-radius:12px;margin-bottom:10px" src="'+esc(d.guild.server_banner)+'">':'')+'<div class="cmd-server-heading">'+headIcon+'<div><strong>'+esc(d.guild.name)+'</strong><small>'+Number(d.guild.member_count||1)+' membres · '+(d.guild.source_discord_id?'Communauté importée':'Communauté CMD Sphere')+'</small>'+(d.guild.founder_auto_boost?'<small style="color:#86f8ef;font-weight:800">👑 ★ Boost fondateur permanent</small>':"")+'</div><button type="button" class="cmd-server-refresh" aria-label="Actualiser les salons" title="Actualiser">↻</button><button type="button" class="cmd-server-settings" data-csm-open-settings aria-label="Paramètres du serveur">⚙</button></div><label class="cmd-server-search"><span>⌕</span><input id="cmdChannelSearch" type="search" aria-label="Rechercher un salon" placeholder="Rechercher des salons…" autocomplete="off"></label><div class="cmd-server-head-actions"><button type="button" id="cmdInviteCopy">👥 Inviter</button><button type="button" id="cmdHostingServerAction" hidden>🎮 CMD Hosting · État du serveur</button><a href="/server-boosts/'+encodeURIComponent(String(g.id))+'">★ Niveaux & avantages</a><a href="/stars">★ Ajouter un boost</a><a href="/profile?server='+encodeURIComponent(String(g.id))+'">Profil du serveur</a></div></header>';
      const categories=cats.map(c=>'<section class="cmd-server-section" data-category><button class="cmd-category-toggle" type="button" aria-expanded="true"><svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2"><path d="m3 5 5 6 5-6"/></svg><span>'+esc(c.name)+'</span></button>'+(admin?'<button type="button" class="cmd-category-settings" data-csm-channel-settings="'+esc(String(c.id))+'" aria-label="Modifier la catégorie '+esc(c.name)+'">⚙</button>':'')+'<div class="cmd-category-children">'+chs.filter(x=>String(x.source_parent_id||'')===String(c.source_channel_id||c.id)).map(x=>nativeChannelListItem(g.id,x)).join('')+'</div></section>').join('');
      const parentIds=new Set(cats.map(c=>String(c.source_channel_id||c.id)));
      const ungrouped=chs.filter(x=>!x.source_parent_id||!parentIds.has(String(x.source_parent_id))).map(x=>nativeChannelListItem(g.id,x)).join('');
      const adminTools=admin?'<details id="cmdServerAdmin" class="cmd-native-tools"><summary>⚙ Gestion du serveur (catégories et salons)</summary>'+create+'<h3>Rôles du serveur</h3>'+(d.roles||[]).map(r=>'<p>'+esc(r.name)+'</p>').join('')+'</details>':'';
      const activeBoosts=Number(d.guild.boost_count||0),cmdTier=Number(d.guild.boost_level||0);
      const availableBoosts=Math.max(0,activeBoosts-Number(d.guild.boost_allocated||0));
      const nextBoostTarget=availableBoosts<2?2:availableBoosts<5?5:availableBoosts<7?7:availableBoosts;
      const boostPercent=nextBoostTarget?Math.round(Math.min(100,availableBoosts/nextBoostTarget*100)):100;
      const progressBoost= d.guild.show_boost_bar===false?'':'<a class="cmd-sphere-boost-progress" href="/server-boosts/'+encodeURIComponent(String(g.id))+'" aria-label="Voir les boosts et avantages du serveur">'+
       '<span>★ Niveau '+cmdTier+' · '+activeBoosts+' boost(s)</span><span class="cmd-sphere-boost-track"><span style="width:'+boostPercent+'%"></span></span>'+
       '<small>'+(availableBoosts>=7?'Niveau maximal atteint':availableBoosts+' / '+nextBoostTarget+' boosts pour le prochain niveau')+'</small></a>';
      qs('#workspace').innerHTML='<div class="cmd-server-panel">'+heading+progressBoost+'<nav id="cmdServerChannels" class="cmd-server-channels" aria-label="Salons du serveur"><a class="cmd-server-quick" href="#cmdChannelSearch" id="cmdSearchShortcut">⌕ Chercher des salons</a>'+categories+ungrouped+(!categories&&!ungrouped?'<p class="cmd-channel-search-empty">Aucun salon synchronisé.</p>':'')+adminTools+'</nav></div>';
      if(admin){qs('#nativeCatForm').onsubmit=e=>nativeSubmit(e,'create_category',g.id);qs('#nativeChForm').onsubmit=e=>nativeSubmit(e,'create_channel',g.id)}
      qs('.cmd-server-refresh')?.addEventListener('click',()=>refreshEverything());
      qs('#cmdInviteCopy')?.addEventListener('click',()=>copyInvite(d.inviteUrl));
      // Show hosting controls only to the owner or members with an explicitly owner-assigned role.
      const hostingButton=qs('#cmdHostingServerAction');
      if(hostingButton){
        hostingButton.onclick=()=>{if(typeof window.cmdOpenHostingPanel==='function')window.cmdOpenHostingPanel(String(g.id));else toast('Panneau CMD Hosting indisponible : réactualise la page.',false)};
        fetch('/api/cmd-hosting/association?guildId='+encodeURIComponent(String(g.id)),{credentials:'same-origin',cache:'no-store'})
          .then(async resp=>{if(!resp.ok)return null;return resp.json()})
          .then(data=>{if(!hostingButton.isConnected||!data)return;hostingButton.hidden=!(data.owner||data.canManage);if(!hostingButton.hidden)hostingButton.textContent=data.server?(data.server.running?'🟢 CMD Hosting · En ligne':data.server.online?'⚪ CMD Hosting · Arrêté':'🟠 CMD Hosting · Machine hors ligne'):'🎮 Lier CMD Hosting'})
          .catch(()=>{hostingButton.hidden=true});
      }

      qs('#cmdSearchShortcut')?.addEventListener('click',e=>{e.preventDefault();qs('#cmdChannelSearch')?.focus()});
      qs('#cmdChannelSearch')?.addEventListener('input',e=>{
        const q=String(e.target.value||'').toLocaleLowerCase('fr').trim();
        qs('#workspace').querySelectorAll('.cmd-server-section').forEach(section=>{
          const title=section.querySelector('.cmd-category-toggle')?.textContent?.toLocaleLowerCase('fr')||'';
          const categoryMatch=title.includes(q);
          let matches=0;
          section.querySelectorAll('.cmd-channel-row').forEach(row=>{
            const ok=!q||categoryMatch||row.textContent.toLocaleLowerCase('fr').includes(q);
            row.hidden=!ok;if(ok)matches++;
          });
          section.hidden=!!q&&!categoryMatch&&!matches;
          if(q&&matches){section.classList.remove('collapsed');section.querySelector('.cmd-category-toggle')?.setAttribute('aria-expanded','true')}
        });
        qs('#workspace').querySelectorAll('.cmd-server-channels>.cmd-channel-row').forEach(row=>row.hidden=!!q&&!row.textContent.toLocaleLowerCase('fr').includes(q));
      });
      qs('#workspace').querySelectorAll('.cmd-category-toggle').forEach(btn=>btn.addEventListener('click',()=>{
        const section=btn.closest('.cmd-server-section');section.classList.toggle('collapsed');
        btn.setAttribute('aria-expanded',String(!section.classList.contains('collapsed')));
      }));
      qs('#workspace').querySelectorAll('a.cmd-channel-row[data-native-channel]').forEach(link=>{
        link.addEventListener('click',async e=>{
          e.preventDefault();
          if(link.dataset.opening==='1')return;
          qs('#workspace')?.querySelectorAll('.cmd-channel-row.active').forEach(row=>row.classList.remove('active'));
          link.dataset.opening='1';link.classList.add('active');
          try{await openNativeChannel(g.id,link.dataset.nativeChannel,link.dataset.nativeName||'salon');try{sessionStorage.setItem('cmd-last-channel-'+g.id,String(link.dataset.nativeChannel))}catch{}}
          catch(err){toast('Ouverture du salon : '+err.message,false);location.assign(link.href)}
          finally{link.dataset.opening='0'}
        });
      });
      if(admin)qs('#workspace').querySelectorAll('[data-native-channel]').forEach(row=>{const gear=document.createElement('button');gear.type='button';gear.className='cmd-channel-settings';gear.dataset.csmChannelSettings=row.dataset.nativeChannel;gear.setAttribute('aria-label','Modifier le salon '+row.dataset.nativeName);gear.textContent='⚙';row.insertAdjacentElement('afterend',gear)});
      // Ouvrir les salons uniquement après un clic : changer de serveur affiche toujours la liste.
      // Exception volontaire : un lien profond avec un salon explicite peut toujours l'ouvrir.
      const query=new URLSearchParams(location.search),channelId=String(query.get('openChannel')||'');
      const exact=channelId&&String(query.get('openNative'))===String(g.id)
        ?chs.find(x=>String(x.id)===channelId&&!x.permission_denied&&!x.is_hidden&&['text','announcement','forum','media','voice'].includes(String(x.type||'')))
        :null;
      if(exact){
        try{
          await openNativeChannel(g.id,exact.id,exact.name);
          qs('#workspace')?.querySelectorAll('.cmd-channel-row[data-native-channel]').forEach(row=>
            row.classList.toggle('active',String(row.dataset.nativeChannel)===String(exact.id)));
        }catch(openError){toast('Impossible d’ouvrir le lien du salon : '+openError.message,false)}
      }else if(!chs.some(x=>['text','announcement','forum','media'].includes(String(x.type||''))&&!x.permission_denied&&!x.is_hidden)){
        const note=document.createElement('p');note.className='cmd-channel-search-empty';
        note.textContent=admin?'Aucun salon texte : crée un salon général dans la gestion du serveur.':'Aucun salon texte accessible sur ce serveur.';
        qs('#cmdServerChannels')?.append(note);
      }
    }catch(e){toast(e.message,false)}
  }
  async function loadStructure(){try{const d=await api('/api/dashboard/structure?guildId='+encodeURIComponent(S.guild.id)+(S.bot?'&bot='+encodeURIComponent(S.bot):''));S.structure=d;render();
    const params=new URLSearchParams(location.search),id=params.get('openChannel');
    if(id&&String(params.get('openGuild'))===String(S.guild.id)&&!CHAT.open){
      const ch=(d.channels||[]).find(x=>String(x.id)===String(id)&&['text','announcement','thread'].includes(String(x.type||'')));
      if(ch)await openDiscordChannel(ch.id,ch.name);
    }
  }catch(e){toast(e.message,false)}}
  function channelListItem(x){
    const openable=['text','announcement','thread'].includes(String(x.type||''));
    return openable?'<button type="button" class="channel-link" data-discord-channel="'+esc(String(x.id))+'" data-discord-name="'+esc(String(x.name||'salon'))+'"><span>#</span><span class="channel-name">'+esc(x.name)+'</span><small>'+esc(x.type)+'</small><b>›</b></button>':'<div class="channel-static"><span>'+((x.type==='voice')?'🔊':'#')+'</span> '+esc(x.name)+' <small>'+esc(x.type)+'</small></div>';
  }
  function render(){const d=S.structure||{},cats=(d.channels||[]).filter(x=>x.type==='category'),channels=(d.channels||[]).filter(x=>x.type!=='category'),roles=(d.roles||[]).filter(x=>!x.managed),w=qs('#workspace');w.className='';
    let h='<div class="cols section">';
    h+='<form id="catf" class="card"><h3>Nouvelle catégorie</h3><label>Nom<input name="name" required maxlength="100"></label><button class="btn primary">Créer</button></form>';
    h+='<form id="chf" class="card"><h3>Nouveau salon</h3><label>Nom<input name="name" required maxlength="100"></label><label>Type<select name="type"><option value="text">Texte</option><option value="voice">Vocal</option><option value="announcement">Annonce</option><option value="forum">Forum</option></select></label><label>Catégorie<select name="parentId"><option value="">Aucune</option>';
    h+=cats.map(c=>'<option value="'+c.id+'">'+esc(c.name)+'</option>').join('');
    h+='</select></label><label>Sujet<textarea name="topic" maxlength="1024"></textarea></label><button class="btn primary">Créer</button></form>';
    h+='<form id="rolef" class="card"><h3>Nouveau rôle</h3><label>Nom<input name="name" required maxlength="100"></label><label>Couleur<input name="color" value="#7c3aed" pattern="#?[0-9A-Fa-f]{6}"></label><label><input type="checkbox" name="hoist" style="width:auto"> Afficher séparément</label><label><input type="checkbox" name="mentionable" style="width:auto"> Mentionnable</label><button class="btn primary">Créer</button></form></div>';
    h+='<div class="section"><h3>Catégories & salons</h3><p class="muted">Appuie sur un salon texte pour ouvrir les messages synchronisés et écrire dedans.</p><div class="discord-channel-list">';
    h+=cats.map(c=>'<div class="channel-category"><div class="category-title">⌄ '+esc(c.name)+'</div>'+channels.filter(x=>String(x.parentId||'')===String(c.id)).map(channelListItem).join('')+'</div>').join('');
    h+=channels.filter(x=>!x.parentId).map(channelListItem).join('');
    h+='</div></div><div class="section"><h3>Rôles</h3><div class="list">';
    h+=roles.map(r=>'<div class="row"><strong>'+esc(r.name)+'</strong> <small>position '+Number(r.position||0)+'</small></div>').join('');
    h+='</div></div>';w.innerHTML=h;
    w.querySelectorAll('[data-discord-channel]').forEach(b=>b.addEventListener('click',()=>openDiscordChannel(b.dataset.discordChannel,b.dataset.discordName)));
    qs('#catf').onsubmit=e=>submit(e,'create_category');qs('#chf').onsubmit=e=>submit(e,'create_channel');qs('#rolef').onsubmit=e=>submit(e,'create_role');
  }
  function formatWhen(v){try{return new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v))}catch{return ''}}
  function messageBody(m){
    let out='';
    if(m.referencedMessage){const ra=m.referencedMessage.author?.displayName||m.referencedMessage.author?.username||'Utilisateur';out+='<div class="msg-reply">↩ Réponse à <b>'+esc(ra)+'</b> · '+esc(String(m.referencedMessage.content||'').slice(0,180))+'</div>'}
    if(m.content)out+='<div class="msg-text">'+esc(m.content).replace(/&lt;(a?):([A-Za-z0-9_]{2,32}):(\d{15,22})&gt;/g,(_,animated,name,id)=>'<img class="cmd-inline-emoji-v2" src="https://cdn.discordapp.com/emojis/'+id+(animated?'.gif':'.png')+'?size=64" alt=":'+name+':" title=":'+name+':" loading="lazy">').replace(/:cmdemoji:([0-9a-fA-F-]{36}):/g,(_,id)=>'<img class="cmd-inline-emoji-v2" src="/api/cmd-emojis/file/'+id+'" alt="emoji CMD Sphere" loading="lazy">').replace(/:cmdgif:([0-9a-fA-F-]{36}):/g,(_,id)=>'<img class="cmd-chat-gif" src="/api/cmd-emojis/file/'+id+'" alt="GIF animé CMD Sphere" loading="lazy">').replace(/:cmdsticker:([0-9a-fA-F-]{36}):/g,(_,id)=>'<img class="cmd-chat-sticker" src="/api/cmd-emojis/file/'+id+'" alt="Autocollant CMD Sphere" loading="lazy">').replace(/https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/[A-Za-z0-9_.\/%\-]+\.gif/gi,u=>'<a class="cmd-chat-gif-link" href="'+u+'" target="_blank" rel="noopener noreferrer"><img class="cmd-chat-gif" src="'+u+'" alt="GIF Wikimedia Commons" loading="lazy"></a>').replace(/https:\/\/static(?:1|2)?\.klipy\.com\/[A-Za-z0-9_.\/%\-]+\.gif/gi,u=>'<a class="cmd-chat-gif-link" href="'+u+'" target="_blank" rel="noopener noreferrer"><img class="cmd-chat-gif" src="'+u+'" alt="GIF KLIPY" loading="lazy"></a>').replace(/https:\/\/media\.discordapp\.net\/stickers\/\d{15,22}\.png\?size=160/gi,u=>'<img class="cmd-chat-sticker" src="'+u+'" alt="Autocollant importé" loading="lazy">').replace(/\n/g,'<br>')+'</div>';
    for(const a of m.attachments||[]){const u=String(a.url||a.dataUrl||''),safe=/^https:\/\//i.test(u)||/^data:(image\/(png|jpeg|webp|gif)|audio\/(webm|mpeg|mp4)|video\/(mp4|webm|quicktime)|application\/pdf|text\/plain);base64,/i.test(u);if(!safe)continue;const image=String(a.contentType||'').startsWith('image/')||/\.(png|jpe?g|gif|webp)$/i.test(String(a.filename||'')),audio=String(a.contentType||'').startsWith('audio/'),video=String(a.contentType||'').startsWith('video/');out+=image?'<a class="msg-image-link" href="'+esc(u)+'" target="_blank" rel="noopener"><img class="msg-image" src="'+esc(u)+'" alt="'+esc(a.filename||'image')+'"></a>':video?'<div class="msg-file"><video controls playsinline preload="metadata" style="max-width:100%;max-height:340px;border-radius:12px" src="'+esc(u)+'"></video><div>'+esc(a.filename||'Vidéo')+'</div></div>':audio?'<div class="msg-file">🎙️ '+esc(a.filename||'Vocal')+'<br><audio controls src="'+esc(u)+'"></audio></div>':'<a class="msg-file" href="'+esc(u)+'" download="'+esc(a.filename||'fichier')+'">📎 '+esc(a.filename||'Fichier')+' · '+Math.max(1,Math.round(Number(a.size||0)/1024))+' Ko</a>'}
    if(m.metadata?.poll){const p=m.metadata.poll;out+='<div class="poll-card"><b>📊 '+esc(p.question||'Sondage')+'</b>'+(p.options||[]).map((x,i)=>'<span class="poll-option">'+(i+1)+'. '+esc(x)+'</span>').join('')+'</div>'}
    for(const em of m.embeds||[]){out+='<div class="msg-embed">'+(em.author?.name?'<small>'+esc(em.author.name)+'</small>':'')+(em.title?'<b>'+esc(em.title)+'</b>':'')+(em.description?'<div>'+esc(em.description).replace(/\n/g,'<br>')+'</div>':'')+(em.fields||[]).map(f=>'<div class="embed-field"><strong>'+esc(f.name)+'</strong><span>'+esc(f.value).replace(/\n/g,'<br>')+'</span></div>').join('')+(em.image?.url&&/^https:\/\//i.test(em.image.url)?'<img class="msg-image" src="'+esc(em.image.url)+'" alt="">':'')+'</div>'}
    for(const row of (m.components||m.metadata?.compat?.components||[])){
      const controls=(row.components||[]).map(b=>{
        const label=esc(b.label||b.placeholder||'Interaction Discord');
        if(Number(b.type)===2&&Number(b.style)===5&&/^https:\/\//i.test(String(b.url||''))&&!b.disabled)return '<a class="btn" href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';
        if(Number(b.type)===2)return '<button class="btn" disabled title="Interaction Discord non connectée">'+label+'</button>';
        if([3,5,6,7,8].includes(Number(b.type)))return '<select class="btn" disabled aria-label="'+label+'"><option>'+label+'</option>'+(b.options||[]).map(o=>'<option>'+esc(o.label||o.value||'')+'</option>').join('')+'</select>';
        return '';
      }).join('');
      if(controls)out+='<div class="msg-components" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+controls+'</div>';
    }
    if((m.stickers||[]).length)out+='<div class="msg-stickers">'+m.stickers.map(st=>'🏷️ '+esc(st.name||'Sticker')).join(' · ')+'</div>';
    if((m.reactions||[]).length)out+='<div class="msg-reactions">'+m.reactions.map(r=>'<span>'+esc(r.emoji?.name||'⭐')+' '+Number(r.count||0)+'</span>').join('')+'</div>';
    if(!out){
      const remote=CHAT.mode==='discord'||CHAT.mode==='archive'||m.source==='discord_archive',system=Number(m.type||0)!==0;
      const archived=m.source==='discord_archive'||CHAT.mode==='archive';
      const gid=CHAT.mode==='discord'?String(CHAT.guildId||''):archived?String(S.nativeGuild?.source_discord_id||''):'',
        cid=CHAT.mode==='discord'?String(CHAT.channelId||''):archived?String(m.channelId||S.nativeChannels?.get(String(CHAT.channelId))?.source_channel_id||''):'',mid=String(m.id||'');
      const url=/^\d{15,22}$/.test(gid)&&/^\d{15,22}$/.test(cid)&&/^\d{15,22}$/.test(mid)?'https://discord.com/channels/'+gid+'/'+cid+'/'+mid:'';
      out='<div class="msg-empty">'+(system?'Événement système du service lié.':remote?'Le service connecté ne transmet pas le contenu de ce message au bot CMD.':'Message sans texte ni fichier.')+(url?'<a class="cmd-view-discord" href="'+url+'" target="_blank" rel="noopener noreferrer">Voir sur le service lié ↗</a>':'')+'</div>';
    }
    return out;
  }
  function hasDiscordMessageContent(m){
    return Boolean(String(m?.content||'').trim()||(m?.attachments||[]).length||(m?.embeds||[]).length||(m?.stickers||[]).length||(m?.components||[]).length||m?.poll||m?.metadata?.poll);
  }
  function renderChannelMessages(scrollBottom=false){
    const box=qs('#channelMessages');if(!box)return;
    box.classList.toggle('cmd-media-channel',CHAT.mode==='native'&&CHAT.channelType==='media');
    box.classList.toggle('cmd-forum-gallery',CHAT.mode==='native'&&CHAT.channelType==='forum'&&CHAT.forumGallery===true);
    const rows=CHAT.messages.slice().filter(m=>CHAT.channelType!=='forum'||!CHAT.forumFilter||(Array.isArray(m.metadata?.forumTags)&&m.metadata.forumTags.includes(CHAT.forumFilter))).sort((a,b)=>{const ta=Date.parse(a.timestamp||0)||0,tb=Date.parse(b.timestamp||0)||0;if(ta!==tb)return ta-tb;try{return BigInt(a.id)<BigInt(b.id)?-1:1}catch{return String(a.id).localeCompare(String(b.id))}});
    let lastDay='';
    const rendered=rows.map(m=>{
      const dt=new Date(m.timestamp||0),day=isNaN(dt)?'':dt.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
      const divider=day&&day!==lastDay?'<div class="message-day">'+esc(day)+'</div>':'';if(day)lastDay=day;
      const authorName=m.author?.displayName||m.author?.globalName||m.author?.username||'Utilisateur';
      const nicknameStyle=['plain','journal','prism','glow','gradient','neon','cartoon','pop','gelatine'].includes(String(m.author?.nameStyle||''))?String(m.author.nameStyle):'plain';
      const av=m.author?.avatar&&/^https:\/\//i.test(m.author.avatar)?'<img src="'+esc(m.author.avatar)+'" alt="">':'<span>'+esc(String(authorName).slice(0,1).toUpperCase())+'</span>';
      return divider+'<article class="discord-message'+(String(m.author?.id||"")===String(window.CMD_CHAT_USER_ID||"")?' cmd-own-message':'')+'" data-message-id="'+esc(m.id)+'" data-cmd-author-id="'+esc(m.author?.id||"")+'" data-cmd-author-name="'+esc(authorName)+'" data-cmd-author-bot="'+(m.author?.bot?'1':'0')+'" data-cmd-source="'+esc(m.source||(CHAT.mode==='native'?'cmd':CHAT.mode==='archive'?'discord_archive':'discord'))+'"><div class="msg-avatar">'+av+'</div><div class="msg-main"><div class="msg-meta"><b class="cmd-nickname cmd-nickname-'+esc(nicknameStyle)+'">'+esc(authorName)+'</b>'+(m.author?.bot?'<span class="bot-badge">BOT</span>':'')+(m.source==='discord_archive'?'<span class="bot-badge">DISCORD</span>':'')+'<time>'+esc(formatWhen(m.timestamp))+'</time>'+(m.source==='discord_archive'?'':'<button class="reply-mini" data-reply-message="'+esc(String(m.id))+'">↩</button>')+'</div>'+messageBody(m)+(Array.isArray(m.metadata?.forumTags)&&m.metadata.forumTags.length?'<div class="cmd-forum-message-tags">'+m.metadata.forumTags.map(t=>'<span class="cmd-forum-message-tag"># '+esc(String(t).slice(0,32))+'</span>').join('')+'</div>':'')+(String(m.content||'').trim()||(m.embeds||[]).some(e=>e.title||e.description||(e.fields||[]).some(f=>f.name||f.value))?'<div class="cmd-translation-tools"><button type="button" class="cmd-translate-action">🌐 Traduire</button><button type="button" class="cmd-original-action" hidden>Voir l’original</button></div>':'')+'</div></article>';
    }).join('');
    const normal=rows.filter(m=>Number(m.type||0)===0&&(CHAT.mode!=='combined'||m.source==='discord_archive')),
      empty=normal.filter(m=>!hasDiscordMessageContent(m));
    const inaccessible=(CHAT.mode==='discord'||CHAT.mode==='archive'||CHAT.mode==='combined')&&normal.length>0&&empty.length>=Math.min(2,normal.length)&&empty.length/normal.length>=.8;
    const warning=inaccessible?'<div class="cmd-message-warning">⚠️ Le service externe renvoie les auteurs et les dates, mais pas le contenu de '+empty.length+' message(s). Le bot n’a probablement pas accès au <b>Message Content Intent</b>. Pour voir le texte, les images et les fichiers, active cette autorisation pour le bot dans le <a href="https://discord.com/developers/applications" target="_blank" rel="noopener noreferrer">Portail des développeurs Discord</a> → Bot → Privileged Gateway Intents, puis recharge le salon. Une approbation Discord peut être nécessaire.</div>':'';
    box.innerHTML=warning+(CHAT.hasMore?'<div class="history-tools"><button class="btn" id="loadMoreMessages">↑ Charger 100 messages plus anciens</button><button class="btn" id="loadAllMessages">⇧ Tout récupérer</button></div>':'')+(rendered||'<div class="channel-empty">Aucun message visible dans ce salon.</div>');
    box.querySelectorAll('[data-reply-message]').forEach(b=>b.addEventListener('click',()=>{const m=CHAT.messages.find(x=>String(x.id)===b.dataset.replyMessage);if(m)replyDiscordMessage(m.id,m.author?.displayName||m.author?.globalName||m.author?.username||'Utilisateur',String(m.content||'').slice(0,120))}));
    if(qs('#loadMoreMessages'))qs('#loadMoreMessages').onclick=()=>loadDiscordMessages(false,false);
    if(qs('#loadAllMessages')){if(CHAT.mode==='combined')qs('#loadAllMessages').textContent='⇧ Charger trois lots (sans bloquer le téléphone)';qs('#loadAllMessages').onclick=()=>loadDiscordMessages(false,true)}
    if(scrollBottom)requestAnimationFrame(()=>box.scrollTop=box.scrollHeight);
  }
  function reconcileNativeRecentMessages(list){
    if(!Array.isArray(list))return;
    const native=m=>m.source==='cmd'||(CHAT.mode==='native'&&m.source!=='discord_archive');
    if(!list.length){CHAT.messages=CHAT.messages.filter(m=>!native(m));return}
    const latest=new Set(list.map(m=>String(m.id)));
    const dates=list.map(m=>Date.parse(m.timestamp||0)).filter(Number.isFinite);
    if(!dates.length)return;
    const oldest=Math.min(...dates);
    CHAT.messages=CHAT.messages.filter(m=>!native(m)||Date.parse(m.timestamp||0)<oldest||latest.has(String(m.id)));
  }
  function mergeChannelMessages(list){
    const map=new Map(CHAT.messages.map(m=>[String(m.id),m]));
    for(const m of list||[]){const prev=map.get(String(m.id));map.set(String(m.id),prev&&hasDiscordMessageContent(prev)&&!hasDiscordMessageContent(m)?prev:m)}
    CHAT.messages=[...map.values()];
  }
  async function openArchivedDiscordChannel(guildId,id,name){
    qs('#cmdChannelSourceToggle')?.remove();qs('#cmdArchiveHistoryToggle')?.remove();qs('#cmdLiveMessagesToggle')?.remove();
    CHAT.version=(CHAT.version||0)+1;CHAT.loading=false;qs('#channelMessages').textContent='Chargement des messages…';CHAT.open=true;CHAT.mode='archive';CHAT.guildId=String(guildId);CHAT.bot=null;CHAT.channelId=String(id);CHAT.name=String(name||'salon');CHAT.messages=[];CHAT.nextBefore=null;CHAT.hasMore=false;CHAT.replyTo=null;
    qs('#channelTitle').textContent='# '+CHAT.name;qs('#channelSubtitle').textContent='Archive externe · lecture seule';
    qs('#channelOverlay').classList.add('on');qs('#channelInput').disabled=true;qs('#channelSend').disabled=true;
    const toggle=document.createElement('button');toggle.type='button';toggle.id='cmdChannelSourceToggle';toggle.className='btn';
    toggle.style.cssText='font-size:12px;padding:5px 9px;margin:6px;max-width:100%';
    toggle.textContent='Revenir au salon';toggle.onclick=()=>openNativeChannel(guildId,id,name,false);
    qs('#channelSubtitle')?.insertAdjacentElement('afterend',toggle);
    await loadDiscordMessages(true,false);clearInterval(CHAT.poll);CHAT.poll=null;
  }
  async function openNativeChannel(guildId,id,name,localOnly=false,sourceMode='combined'){
    const chBtn=document.querySelector('[data-native-channel="'+CSS.escape(String(id))+'"]');
    chBtn?.querySelector('.channelUnread')?.remove();
    const ch=S.nativeChannels?.get(String(id)),sourceId=String(S.nativeGuild?.source_discord_id||'');
    const managed=(window.__discordManagedGuilds||[]).find(g=>String(g.id)===sourceId);
    const linked=Boolean(ch?.type!=='voice'&&S.nativeImportedOwner&&/^\d{15,22}$/.test(sourceId)&&/^\d{15,22}$/.test(String(ch?.source_channel_id||'')));
    const live=Boolean(!localOnly&&linked&&sourceMode==='discord'&&managed?.installed&&(managed.availableBots||[]).length);
    const combined=Boolean(!localOnly&&linked&&!live&&sourceMode==='combined');
    const archive=Boolean(!localOnly&&linked&&!live&&!combined);
    CHAT.version=(CHAT.version||0)+1;CHAT.loading=false;CHAT.open=true;CHAT.mode=combined?'combined':archive?'archive':live?'discord':'native';
    CHAT.guildId=live?sourceId:String(guildId);CHAT.bot=live?managed.availableBots[0].id:null;
    CHAT.channelId=live?String(ch.source_channel_id):String(id);CHAT.name=String(name||'salon');CHAT.channelType=String(ch?.type||"text");rememberDashboardPosition('native',guildId,id);
    CHAT.messages=[];CHAT.nextBefore=null;CHAT.hasMore=false;CHAT.replyTo=null;CHAT.pendingAttachments=[];CHAT.pendingPoll=null;
    CHAT.forumGallery=false;CHAT.forumTags=[];CHAT.forumFilter='';qs('#cmdForumPostTag')?.remove();qs('#cmdForumFilter')?.remove();
    if(CHAT.mode==='native'&&CHAT.channelType==='forum')void loadForumPostTags(guildId,id).catch(()=>{});
    qs('#channelMessages').textContent='Chargement des messages…';
    qs('#channelTitle').textContent='# '+CHAT.name;
    qs('#channelSubtitle').textContent=CHAT.channelType==='voice'?'Salon vocal · discussions écrites CMD Sphere (appel vocal indépendant)':combined?'Messages CMD Sphere + archives externes':archive?'Historique externe sauvegardé · lecture seule':live?'Messages liés en direct':'Messages CMD Sphere';
    qs('#channelOverlay').classList.add('on');
    qs('#channelInput').disabled=archive;qs('#channelSend').disabled=archive;
    updateReplyBar();
    qs('#cmdChannelSourceToggle')?.remove();qs('#cmdArchiveHistoryToggle')?.remove();qs('#cmdLiveMessagesToggle')?.remove();
    const addSwitch=(label,fn,buttonId)=>{
      const b=document.createElement('button');b.type='button';b.className='btn';b.id=buttonId;
      b.style.cssText='font-size:12px;padding:6px 9px;margin:4px 3px;max-width:100%;white-space:normal';
      b.textContent=label;b.onclick=fn;
      qs('#channelSubtitle')?.insertAdjacentElement('afterend',b);
    };
    if(combined){
      addSwitch('Archive externe seule',()=>openNativeChannel(guildId,id,name,false,'archive'),'cmdArchiveHistoryToggle');
      addSwitch('Messages CMD Sphere seuls',()=>openNativeChannel(guildId,id,name,true),'cmdChannelSourceToggle');
      if(managed?.installed&&(managed.availableBots||[]).length)addSwitch('Service lié en direct',()=>openNativeChannel(guildId,id,name,false,'discord'),'cmdLiveMessagesToggle');
    }else if(archive){
      addSwitch('Messages CMD Sphere',()=>openNativeChannel(guildId,id,name,true),'cmdChannelSourceToggle');
      if(managed?.installed&&(managed.availableBots||[]).length)
        addSwitch('Messages liés en direct',()=>openNativeChannel(guildId,id,name,false,'discord'),'cmdArchiveHistoryToggle');
    }else if(live){
      addSwitch('Historique externe sauvegardé',()=>openNativeChannel(guildId,id,name,false,'archive'),'cmdArchiveHistoryToggle');
      addSwitch('Messages CMD Sphere',()=>openNativeChannel(guildId,id,name,true),'cmdChannelSourceToggle');
    }else if(linked){
      addSwitch('Historique externe sauvegardé',()=>openNativeChannel(guildId,id,name,false,'archive'),'cmdArchiveHistoryToggle');
      if(managed?.installed&&(managed.availableBots||[]).length)
        addSwitch('Messages liés en direct',()=>openNativeChannel(guildId,id,name,false,'discord'),'cmdChannelSourceToggle');
    }
    await loadDiscordMessages(true,false);
    // An imported Discord guild can have a partial or still-running archive.
    // Do not leave its conversation empty when the source has no archived messages yet.
    if(archive&&CHAT.open&&CHAT.mode==='archive'&&!CHAT.messages.length){
      if(managed?.installed&&(managed.availableBots||[]).length){
        await openNativeChannel(guildId,id,name,false,'discord');
        if(CHAT.open&&CHAT.mode==='discord'&&!CHAT.messages.length){
          qs('#channelSubtitle').textContent='Aucun message externe lisible pour ce salon · Messages CMD Sphere disponibles';
          addSwitch('Ouvrir les messages CMD Sphere',()=>openNativeChannel(guildId,id,name,true),'cmdEmptyNativeSwitch');
        }
        return;
      }
      await openNativeChannel(guildId,id,name,true);
      if(CHAT.open&&CHAT.mode==='native'&&!CHAT.messages.length)
        qs('#channelSubtitle').textContent='Aucun message dans ce salon · Archive externe inaccessible au bot';
      return;
    }
    clearInterval(CHAT.poll);CHAT.poll=setInterval(()=>refreshDiscordMessages().catch(()=>{}),archive?25000:live?6000:10000);
  }
  async function openDiscordChannel(id,name){
    if(!S.guild||!S.bot){toast('Aucun bot CMD disponible pour ce serveur lié.',false);return}
    CHAT.version=(CHAT.version||0)+1;CHAT.loading=false;qs('#channelMessages').textContent='Chargement des messages…';CHAT.open=true;CHAT.mode='discord';CHAT.guildId=String(S.guild.id);CHAT.bot=S.bot;CHAT.channelId=String(id);CHAT.name=String(name||'salon');rememberDashboardPosition('discord',S.guild.id,id);CHAT.messages=[];CHAT.nextBefore=null;CHAT.hasMore=false;CHAT.replyTo=null;CHAT.pendingAttachments=[];CHAT.pendingPoll=null;
    qs('#channelTitle').textContent='# '+CHAT.name;qs('#channelSubtitle').textContent='Chargement des messages synchronisés…';qs('#channelOverlay').classList.add('on');qs('#channelInput').disabled=false;qs('#channelSend').disabled=false;updateReplyBar();
    await loadDiscordMessages(true,false);clearInterval(CHAT.poll);CHAT.poll=setInterval(()=>refreshDiscordMessages().catch(()=>{}),5000);
  }
  function closeDiscordChannel(){CHAT.version=(CHAT.version||0)+1;CHAT.loading=false;CHAT.open=false;clearInterval(CHAT.poll);CHAT.poll=null;qs('#channelOverlay').classList.remove('on');qs('#cmdChannelSourceToggle')?.remove();qs('#cmdArchiveHistoryToggle')?.remove()}

  // Merges the reader's CMD posts and their previously authorized Discord archive.
  // Independent pagination for each source, no copying or changing original content.
  async function loadCombinedMessages(reset=false,all=false){
    if(CHAT.loading||!CHAT.open)return;
    const version=CHAT.version;CHAT.loading=true;
    if(reset||!CHAT.combinedCursors)CHAT.combinedCursors={native:{before:"",done:false},archive:{before:"",done:false}};
    const urlFor=(mode,before)=>"/api/native/"+(mode==="native"?"messages":"history")+
      "?guildId="+encodeURIComponent(CHAT.guildId)+"&channelId="+encodeURIComponent(CHAT.channelId)+
      "&limit=100"+(before?"&before="+encodeURIComponent(before):"");
    let pages=0;
    try{
      do{
        const active=Object.entries(CHAT.combinedCursors).filter(([mode,c])=>!c.done);
        if(!active.length)break;
        const results=await Promise.allSettled(active.map(([mode,c])=>api(urlFor(mode,c.before))));
        if(version!==CHAT.version||!CHAT.open)return;
        const warnings=[];let received=0;
        active.forEach(([mode,c],i)=>{
          const result=results[i];
          if(result.status!=="fulfilled"){warnings.push(mode+": "+String(result.reason?.message||result.reason));c.done=true;return}
          const d=result.value,msg=Array.isArray(d.messages)?d.messages:[];
          received+=msg.length;
          mergeChannelMessages(msg.map(m=>({...m,source:mode==="archive"?"discord_archive":"cmd"})));
          c.before=String(d.nextBefore||"");c.done=!d.hasMore||!c.before;
        });
        CHAT.hasMore=Object.values(CHAT.combinedCursors).some(c=>!c.done);
        CHAT.nextBefore=CHAT.hasMore?"next":null;
        renderChannelMessages(reset&&pages===0);
        qs("#channelSubtitle").textContent=CHAT.messages.length+" message(s) · CMD Sphere + archives externes"+
          (warnings.length?" · Lecture partielle : "+warnings.join(" ; "):"");
        pages++;
        // Avoid huge DOM loads on phones, even if the user presses "Tout récupérer".
        if(!all||pages>=3||!received)break;
      }while(CHAT.hasMore&&version===CHAT.version&&CHAT.open);
    }catch(e){
      if(version===CHAT.version){toast("Lecture des messages : "+e.message,false);qs("#channelSubtitle").textContent=e.message}
    }finally{if(version===CHAT.version)CHAT.loading=false}
  }

  async function loadDiscordMessages(reset=false,all=false){
    if(CHAT.mode==='combined')return loadCombinedMessages(reset,all);
    if(CHAT.loading||!CHAT.open)return;const version=CHAT.version;CHAT.loading=true;const moreBtn=qs('#loadAllMessages');if(moreBtn&&all)moreBtn.textContent='Récupération…';
    try{
      let keep=true,first=true,total=0;
      do{
        const before=reset&&first?'':(CHAT.nextBefore||'');
        const u=CHAT.mode==='native'
          ? '/api/native/messages?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&limit=100'+(before?'&before='+encodeURIComponent(before):'')
          : CHAT.mode==='archive'
          ? '/api/native/history?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&limit=100'+(before?'&before='+encodeURIComponent(before):'')
          : '/api/dashboard/messages?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&bot='+encodeURIComponent(CHAT.bot)+'&limit=100'+(before?'&before='+encodeURIComponent(before):'');
        const d=await api(u);if(version!==CHAT.version||!CHAT.open)return;if(CHAT.mode!=='native')CHAT.bot=d.bot||CHAT.bot;mergeChannelMessages(d.messages||[]);CHAT.nextBefore=d.nextBefore||null;CHAT.hasMore=Boolean(d.hasMore&&CHAT.nextBefore);total+=(d.messages||[]).length;
        if(first){qs('#channelSubtitle').textContent=(d.channel?.topic?d.channel.topic+' · ':'')+(CHAT.mode==='native'?'CMD Sphere · sans bot':CHAT.mode==='archive'?'archives externes':('via '+(d.botName||CHAT.bot)))+' · '+CHAT.messages.length+' message(s) chargés';}
        renderChannelMessages(reset&&first);first=false;keep=all&&CHAT.hasMore;
        if(keep){qs('#channelSubtitle').textContent='Récupération complète… '+CHAT.messages.length+' message(s)';await new Promise(r=>setTimeout(r,180))}
      }while(keep&&version===CHAT.version&&CHAT.open);
      if(version!==CHAT.version||!CHAT.open)return;
      qs('#channelSubtitle').textContent=(CHAT.hasMore?'Historique partiel · ':'Historique chargé · ')+CHAT.messages.length+' message(s) · '+(CHAT.mode==='native'?'envoi direct CMD Sphere':CHAT.mode==='archive'?'archive externe en lecture seule':'envoi via '+CHAT.bot);
      if(all&&!CHAT.hasMore)toast('Tout l’historique accessible a été récupéré : '+CHAT.messages.length+' message(s)');
    }catch(e){if(version===CHAT.version){toast(e.message,false);qs('#channelSubtitle').textContent='Impossible de charger ce salon : '+e.message;qs('#channelMessages').textContent='Messages indisponibles : '+e.message}}finally{if(version===CHAT.version)CHAT.loading=false}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&CHAT.open&&!CHAT.loading)refreshDiscordMessages().catch(()=>{});
  });
  async function refreshDiscordMessages(){
    // Sleep the chat refresh loop when the browser tab or PWA is not visible.
    if(document.hidden||!CHAT.open||CHAT.loading)return;const version=CHAT.version;
    if(CHAT.mode==='combined'){
      try{
        const modes=['native','archive'];
        const fetched=await Promise.allSettled(modes.map(mode=>api('/api/native/'+(mode==='native'?'messages':'history')+
          '?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&limit=100')));
        if(version!==CHAT.version||!CHAT.open)return;
        const previous=JSON.stringify(CHAT.messages);
        fetched.forEach((out,i)=>{if(out.status==='fulfilled'){const list=(out.value.messages||[]).map(m=>({...m,source:modes[i]==='native'?'cmd':'discord_archive'}));if(modes[i]==='native')reconcileNativeRecentMessages(list);mergeChannelMessages(list)}});
        if(previous!==JSON.stringify(CHAT.messages))renderChannelMessages(false);
      }catch{}
      return;
    }
    try{const u=CHAT.mode==='native'?'/api/native/messages?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&limit=100':CHAT.mode==='archive'?'/api/native/history?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&limit=100':'/api/dashboard/messages?guildId='+encodeURIComponent(CHAT.guildId)+'&channelId='+encodeURIComponent(CHAT.channelId)+'&bot='+encodeURIComponent(CHAT.bot)+'&limit=100';const d=await api(u);if(version!==CHAT.version||!CHAT.open)return;const before=CHAT.messages.length,previous=JSON.stringify(CHAT.messages);if(CHAT.mode==='native')reconcileNativeRecentMessages(d.messages||[]);mergeChannelMessages(d.messages||[]);if(JSON.stringify(CHAT.messages)!==previous){renderChannelMessages(CHAT.messages.length>before);qs('#channelSubtitle').textContent=CHAT.messages.length+' message(s) · actualisé à '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}}catch{}
  }
  function replyDiscordMessage(id,author,content){CHAT.replyTo=String(id);qs('#replyText').textContent='Répondre à '+author+(content?' · '+content:'');updateReplyBar()}
  function updateReplyBar(){const b=qs('#replyBar');if(!b)return;b.classList.toggle('on',Boolean(CHAT.replyTo));if(!CHAT.replyTo)qs('#replyText').textContent=''}
  function closeComposeSheets(){qs('#channelToolSheet')?.classList.remove('on');qs('#channelEmojiSheet')?.classList.remove('on')}
  function renderComposePreview(){
    const box=qs('#composePreview');if(!box)return;
    const chips=(CHAT.pendingAttachments||[]).map((a,i)=>'<span class="compose-chip">'+(String(a.contentType||'').startsWith('image/')?'<img src="'+esc(a.dataUrl)+'" alt="">':(String(a.contentType||'').startsWith('video/')?'<span>🎬</span>':String(a.contentType||'').startsWith('audio/')?'<span>🎙️</span>':'<span>📎</span>'))+'<span>'+esc(a.filename)+'</span><button type="button" onclick="removePendingAttachment('+i+')">×</button></span>');
    if(CHAT.pendingPoll)chips.push('<span class="compose-chip"><span>📊</span><span>'+esc(CHAT.pendingPoll.question)+'</span><button type="button" onclick="CHAT.pendingPoll=null;renderComposePreview()">×</button></span>');
    box.innerHTML=chips.join('');box.classList.toggle('on',Boolean(chips.length));
  }
  function removePendingAttachment(i){CHAT.pendingAttachments.splice(Number(i),1);renderComposePreview()}
  async function fileToAttachment(file){
    if(!file)return null;
    const type=String(file.type||'application/octet-stream');if(!/^(image\/(png|jpeg|webp|gif)|audio\/(webm|mpeg|mp4)|video\/(mp4|webm|quicktime)|application\/pdf|text\/plain)$/i.test(type))throw new Error('Format non pris en charge.');
    if(file.size>8*1024*1024)throw new Error('Fichier trop volumineux (8 Mo maximum).');
    const dataUrl=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>reject(new Error('Lecture du fichier impossible'));r.readAsDataURL(file)});
    return {filename:String(file.name||'fichier').slice(0,120),contentType:type,size:file.size,dataUrl};
  }
  async function addFiles(list){
    try{const files=[...(list||[])];if(CHAT.pendingAttachments.length+files.length>5)throw new Error("5 fichiers maximum par message.");const existingBytes=CHAT.pendingAttachments.reduce((n,a)=>n+Number(a.size||0),0),incomingBytes=files.reduce((n,f)=>n+Number(f.size||0),0);if(existingBytes+incomingBytes>12*1024*1024)throw new Error("12 Mo maximum de pièces jointes par message.");const prepared=[];for(const file of files)prepared.push(await fileToAttachment(file));CHAT.pendingAttachments.push(...prepared);renderComposePreview()}catch(e){toast(e.message,false)}
  }
  function openEmojiTab(tab='emoji'){
    const box=qs('#emojiContent');if(!box)return;
    if(tab==='gif'){box.innerHTML='<div class="row"><b>GIF</b><p class="muted">Colle un lien GIF dans le message ou utilise une application GIF connectée.</p></div>';return}
    const set=tab==='sticker'?['🦖','☣️','🛡️','⚔️','👑','🔥','★','🪓','🎮','🚨','🏆','🌌','💜','💀','🧟','🚀']:['😀','😂','😍','🥳','😎','😭','😡','👍','👎','❤️','🔥','✅','❌','🎉','💯','🤝','👀','🙏','💪','⚔️','🛡️','☣️','🦖','🎮','🚨','🏆','★','👑','🪓','🌙','⭐','⚡'];
    box.innerHTML='<div class="emoji-grid">'+set.map(x=>'<button type="button" data-insert-emoji="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>';
    box.querySelectorAll('[data-insert-emoji]').forEach(button=>button.addEventListener('click',()=>insertChannelEmoji(button.dataset.insertEmoji)));
  }
  function insertChannelEmoji(v){const input=qs('#channelInput');input.value=(input.value||'')+String(v||'');input.focus()}
  function createChannelPoll(){
    if(CHAT.mode!=='native'&&CHAT.mode!=='combined'){toast('Les sondages CMD Sphere sont disponibles dans les salons CMD.',false);return}
    const question=prompt('Question du sondage ?');if(!question)return;const raw=prompt('Choix séparés par |','Oui | Non');if(!raw)return;
    const options=raw.split('|').map(x=>x.trim()).filter(Boolean).slice(0,10);if(options.length<2){toast('Ajoute au moins 2 choix.',false);return}
    CHAT.pendingPoll={question:String(question).slice(0,300),options};renderComposePreview();closeComposeSheets()
  }
  async function toggleVoiceRecording(){
    if(CHAT.mode!=='native'&&CHAT.mode!=='combined'){toast('Le vocal direct est disponible dans les salons CMD Sphere.',false);return}
    if(CHAT.recording&&CHAT.recorder){CHAT.recorder.stop();return}
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true}),chunks=[],rec=new MediaRecorder(stream);CHAT.recorder=rec;CHAT.recording=true;qs('#channelMic').textContent='⏹️';toast('Enregistrement vocal en cours…');
      rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
      rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());CHAT.recording=false;CHAT.recorder=null;qs('#channelMic').textContent='🎙️';const blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});const dataUrl=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(String(fr.result||''));fr.readAsDataURL(blob)});CHAT.pendingAttachments.push({filename:'vocal-'+Date.now()+'.webm',contentType:blob.type||'audio/webm',size:blob.size,dataUrl});renderComposePreview();toast('Message vocal prêt à envoyer')};
      rec.start();setTimeout(()=>{if(CHAT.recording&&CHAT.recorder?.state==='recording')CHAT.recorder.stop()},60000);
    }catch(e){toast('Microphone indisponible : '+e.message,false)}
  }
  async function loadForumPostTags(guildId,channelId){
    const response=await api('/api/forums/tags?guildId='+encodeURIComponent(guildId)+'&channelId='+encodeURIComponent(channelId));
    if(!CHAT.open||CHAT.mode!=='native'||CHAT.channelType!=='forum'||String(CHAT.guildId)!==String(guildId)||String(CHAT.channelId)!==String(channelId))return;
    CHAT.forumGallery=response.gallery===true;CHAT.forumTags=Array.isArray(response.tags)?response.tags:[];
    const composer=qs('.channel-composer'),input=qs('#channelInput');
    if(!composer||!input)return;
    const select=document.createElement('select');select.id='cmdForumPostTag';select.setAttribute('aria-label','Tag du message forum');
    select.title='Tag de cette publication';select.style.cssText='min-height:38px;max-width:135px;border-radius:9px;background:#1d162d;color:#fff;border:1px solid #9863d5';
    const blank=document.createElement('option');blank.value='';blank.textContent='Sans tag';select.append(blank);
    for(const tag of CHAT.forumTags){const option=document.createElement('option');option.value=String(tag.name);option.textContent='# '+String(tag.name);select.append(option)}
    input.insertAdjacentElement('beforebegin',select);
    const filter=document.createElement('select');filter.id='cmdForumFilter';filter.setAttribute('aria-label','Filtrer les publications du forum');
    filter.style.cssText='background:#1d162d;color:#fff;border:1px solid #9863d5;min-height:35px;border-radius:9px;margin:5px;max-width:150px';
    const showAll=document.createElement('option');showAll.value='';showAll.textContent='Tous les tags';filter.append(showAll);
    for(const tag of CHAT.forumTags){const opt=document.createElement('option');opt.value=String(tag.name);opt.textContent='# '+String(tag.name);filter.append(opt)}
    filter.onchange=()=>{CHAT.forumFilter=filter.value;renderChannelMessages()};
    qs('#channelSubtitle')?.insertAdjacentElement('afterend',filter);
    renderChannelMessages();
  }
  async function sendDiscordMessage(ev){
    ev.preventDefault();const input=qs('#channelInput'),content=String(input.value||'').trim(),attachments=[...(CHAT.pendingAttachments||[])],metadata=CHAT.pendingPoll?{poll:CHAT.pendingPoll}:{};
    if(CHAT.mode==='native'&&CHAT.channelType==='forum'&&qs('#cmdForumPostTag')?.value)metadata.forumTags=[qs('#cmdForumPostTag').value];if((!content&&!attachments.length&&!CHAT.pendingPoll)||!CHAT.open)return;const old=input.value;input.value='';qs('#channelSend').disabled=true;
    try{
      let out;
      if(CHAT.mode==='native'||CHAT.mode==='combined')out=await api('/api/native/messages',{method:'POST',body:JSON.stringify({guildId:CHAT.guildId,channelId:CHAT.channelId,content,replyTo:CHAT.replyTo||undefined,attachments,metadata})});
      else{
        if(attachments.length||CHAT.pendingPoll)throw new Error('Pour un salon externe lié, les pièces jointes passent encore par le service lié. Utilise un salon CMD Sphere pour les envoyer directement ici.');
        out=await api('/api/dashboard/action',{method:'POST',body:JSON.stringify({action:'send_message',guildId:CHAT.guildId,bot:CHAT.bot,channelId:CHAT.channelId,content,replyTo:CHAT.replyTo||undefined})});
      }
      if(out.xpReward?.leveledUp)toast('🎁 Niveau '+out.xpReward.level+' atteint ! Ton coffre t’attend dans la boutique CMD Sphere');if(out.bot)CHAT.bot=out.bot;CHAT.replyTo=null;CHAT.pendingAttachments=[];CHAT.pendingPoll=null;renderComposePreview();updateReplyBar();closeComposeSheets();toast(CHAT.mode==='native'||CHAT.mode==='combined'?'Message envoyé avec ton compte CMD Sphere':'Message envoyé via '+(out.botName||'CMD'));if(out.xpReward?.leveledUp)toast('🏆 Niveau '+out.xpReward.level+' ! Coffre à ouvrir dans Boutique CMD Sphere');await refreshDiscordMessages()
    }catch(e){input.value=old;toast(e.message,false)}finally{qs('#channelSend').disabled=false;input.focus()}
  }
  async function submit(e,action){e.preventDefault();if(!confirm('Appliquer cette modification au serveur externe via le bot autorisé ?'))return;const f=new FormData(e.currentTarget),body={action,guildId:S.guild.id,bot:S.bot};for(const [k,v] of f)body[k]=v;if(action==='create_role'){body.hoist=e.currentTarget.hoist.checked;body.mentionable=e.currentTarget.mentionable.checked}try{await api('/api/dashboard/action',{method:'POST',body:JSON.stringify(body)});toast('Modification appliquée sur Discord');e.currentTarget.reset();await loadStructure()}catch(x){toast(x.message,false)}}
  function setCount(el,n){
    if(!el)return;let b=el.querySelector('.rail-count');n=Number(n||0);
    if(!n){b?.remove();return}
    if(!b){b=document.createElement('i');b.className='rail-count';el.appendChild(b)}
    b.textContent=String(Math.min(99,n));
  }
  async function refreshUnread(){
    const d=await api('/api/unread-summary');
    setCount(qs('#railMessages'),Number(d.dm||0)+Number(d.friendRequests||0));
    const dc=qs('#dockNotifCount'),n=Number(d.total||0);if(dc){dc.textContent=String(Math.min(99,n));dc.classList.toggle('on',n>0)}
    window.__unreadSummary=d;return d;
  }
  function closeDockPopups(){qs('#miniProfileCard')?.classList.remove('on');qs('#dockNotifPop')?.classList.remove('on')}
  let dockPresenceMode='online';
  const presenceLabels={online:'En ligne',idle:'Inactif',dnd:'Ne pas déranger',invisible:'Invisible'};
  const presenceColors={online:'#23a55a',idle:'#f0b132',dnd:'#ed4245',invisible:'#949ba4'};
  function paintDockPresence(profile){
    const mode=presenceLabels[profile?.presenceMode]?profile.presenceMode:'online';
    const caption=qs('#dockProfileMain small'),dot=qs('#dockPresenceDot');
    if(caption){caption.textContent='● '+presenceLabels[mode]+(profile?.status?' · '+profile.status:'');caption.style.color=presenceColors[mode]}
    if(dot){dot.style.backgroundColor=presenceColors[mode];dot.title=presenceLabels[mode];dot.setAttribute('aria-label',presenceLabels[mode])}
  }
  async function openDockPresence(){
    qs('#miniProfileCard')?.classList.remove('on');
    const sh=qs('#dockPresenceSheet');sh.classList.add('on');
    try{
      const d=await api('/api/profile'),p=d.profile||{};
      dockPresenceMode=p.presenceMode||'online';
      qs('#dockCustomStatus').value=p.status||'';
      const exp=p.statusExpiresAt?new Date(p.statusExpiresAt).getTime()-Date.now():0;
      qs('#dockStatusExpiry').value=exp>0?(exp<4000000?'hour':exp<90000000?'day':'week'):'never';
      updateDockPresenceButtons();
    }catch(e){toast('Statut : '+e.message,false)}
  }
  function updateDockPresenceButtons(){
    document.querySelectorAll('[data-presence-mode]').forEach(b=>{const yes=b.dataset.presenceMode===dockPresenceMode;b.classList.toggle('selected',yes);b.querySelector('span').textContent=yes?'🔘':'◯'});
  }
  async function saveDockPresence(){
    const b=qs('#dockPresenceSave');b.disabled=true;
    try{
      const d=await api('/api/profile/presence',{method:'POST',body:JSON.stringify({mode:dockPresenceMode,customStatus:qs('#dockCustomStatus').value,expires:qs('#dockStatusExpiry').value})});
      const p=d.profile||{};paintDockPresence(p);
      qs('#dockPresenceSheet').classList.remove('on');toast('Statut enregistré');
    }catch(e){toast(e.message,false)}finally{b.disabled=false}
  }
  function bindDockProfilePress(){
    for(const el of [qs('#dockProfileAvatar'),qs('#dockProfileMain')].filter(Boolean)){
      let timer=null,held=false,suppress=0,startX=0,startY=0;
      const cancel=()=>{if(timer!==null)clearTimeout(timer);timer=null};
      const start=(x,y)=>{held=false;startX=x;startY=y;cancel();timer=setTimeout(()=>{timer=null;held=true;suppress=Date.now()+1200;openDockPresence().catch(e=>toast(e.message,false))},550)};
      el.setAttribute('role','button');
      el.setAttribute('tabindex','0');
      el.setAttribute('aria-label','Ouvrir mon profil. Appui long : changer mon statut');
      el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;start(e.clientX,e.clientY)});
      el.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-startX,e.clientY-startY)>12)cancel()});
      el.addEventListener('pointerup',cancel);
      el.addEventListener('pointercancel',cancel);
      el.addEventListener('pointerleave',cancel);
      el.addEventListener('contextmenu',e=>{e.preventDefault();cancel();if(!held){held=true;suppress=Date.now()+1200;openDockPresence().catch(x=>toast(x.message,false))}});
      el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(held||Date.now()<suppress)return;location.assign('/profile')},true);
      el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();location.assign('/profile')}});
    }
  }
  bindDockProfilePress();
  if(qs('#dockPresenceClose'))qs('#dockPresenceClose').onclick=()=>qs('#dockPresenceSheet').classList.remove('on');
  if(qs('#dockPresenceSheet'))qs('#dockPresenceSheet').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.classList.remove('on')});
  document.querySelectorAll('[data-presence-mode]').forEach(b=>b.onclick=()=>{dockPresenceMode=b.dataset.presenceMode;updateDockPresenceButtons()});
  if(qs('#dockPresenceSave'))qs('#dockPresenceSave').onclick=saveDockPresence;
  api('/api/profile').then(d=>paintDockPresence(d.profile||{})).catch(()=>{});
  async function toggleMiniProfile(){
    const card=qs('#miniProfileCard');if(card.classList.contains('on')){card.classList.remove('on');return}
    qs('#dockNotifPop')?.classList.remove('on');card.classList.add('on');const body=qs('#miniProfileBody');body.innerHTML='<p class="muted">Chargement…</p>';
    try{
      const d=await api('/api/profile'),p=d.profile||{},guilds=window.__nativeGuilds||[];
      const fg=guilds.find(g=>String(g.id)===String(p.featuredTagGuildId||'')),tag=fg?.server_tag?'<span class="dashboard-mini-tag">'+esc(fg.server_tag_icon||'✦')+' '+esc(fg.server_tag)+'</span>':'';
      const deco=({crown:'👑',viking:'🪓',diamond:'★',radioactive:'☢️',dino:'🦖',skull:'💀',stars:'✨',colosseum:'🏛️',crystal:'💠',fire:'🔥',halo:'🌟',flowers:'🌸',neon:'⚡'})[p.avatarDecoration]||'';
      const validFrame=v=>/^[a-z0-9-]{1,60}$/.test(String(v||''))&&v!=='none';
      const miniFrame=validFrame(p.profileFrame)?'<span class="cmd-mini-art-frame" style="border-image-source:url(/cmd-art/frame/'+encodeURIComponent(p.profileFrame)+'.svg?v=20261016mini)"></span>':'';
      const miniRing=validFrame(p.avatarDecoration)?'<img class="cmd-mini-art-ring" alt="" src="/cmd-art/avatar/'+encodeURIComponent(p.avatarDecoration)+'.svg?v=20261016mini">':'';
      const avatar=p.avatar||'/app-icon.webp?v=5';
      body.innerHTML='<div class="cmd-mini-profile-wrap">'+miniFrame+'<div class="dashboard-profile-banner" style="background:linear-gradient(135deg,'+esc(p.accentColor||'#7c3aed')+',#24102f)"></div><div class="dashboard-profile-body"><div class="dashboard-profile-avatar-wrap"><img class="dashboard-profile-avatar" src="'+esc(avatar)+'" alt="">'+miniRing+'<span class="dashboard-profile-deco">'+(miniRing?'':deco)+'</span></div><h3>'+esc(p.displayName||p.username||'CMD')+'</h3>'+tag+'<p>'+esc(p.status||'En ligne')+'</p><p>'+esc(p.bio||'Profil CMD Sphere')+'</p><div class="dashboard-profile-links"><a href="/profile">Modifier le profil</a><a href="/shop">Boutique</a></div></div></div>';
    }catch(e){body.innerHTML='<p>'+esc(e.message)+'</p>'}
  }
  async function toggleDockNotifications(){
    const pop=qs('#dockNotifPop');if(pop.classList.contains('on')){pop.classList.remove('on');return}
    qs('#miniProfileCard')?.classList.remove('on');pop.classList.add('on');const body=qs('#dockNotifBody');body.innerHTML='<span class="muted">Chargement…</span>';
    try{const d=await refreshUnread();body.innerHTML='<b>Notifications</b><div class="dashboard-notif-line"><span>Messages privés</span><strong>'+Number(d.dm||0)+'</strong></div><div class="dashboard-notif-line"><span>Demandes d’amis</span><strong>'+Number(d.friendRequests||0)+'</strong></div><div class="dashboard-notif-line"><span>Serveurs CMD</span><strong>'+Number(d.nativeTotal||0)+'</strong></div>'}catch(e){body.textContent=e.message}
  }
  async function refreshEverything(){
    const b=qs('#refresh');if(b){b.disabled=true;b.textContent='↻ Actualisation…'}
    try{
      const previous={mode:S.nativeGuild?'native':'discord',guildId:String(S.nativeGuild?.id||S.guild?.id||''),channelId:CHAT.open?String(CHAT.channelId||''):''};
      await loadGuilds();
      if(previous.guildId){
        if(previous.mode==='native'&&String(S.nativeGuild?.id)===previous.guildId)await selectNative(S.nativeGuild);
        else if(previous.mode==='discord'&&String(S.guild?.id)===previous.guildId)await loadStructure();
      }
      if(qs('#webhookModal')?.classList.contains('on'))await openWebhookManager();
      toast('CMD Sphere actualisé');return true;
    }catch(e){toast(e.message,false);return false}
    finally{if(b){b.disabled=false;b.textContent='↻ Actualiser'}}
  }
  window.refreshEverything=refreshEverything;
  // Recharge les messages du salon ouvert sans fermer la discussion ni changer de serveur.
  window.cmdSphereRefreshCurrentChannel=async function(){
    if(!CHAT.open)return false;
    if(CHAT.loading)return false;
    await loadDiscordMessages(true,false);
    return true;
  };
  let mirrorPoll=null;
  function closeMirrorManager(){qs('#mirrorModal').classList.remove('on');clearInterval(mirrorPoll);mirrorPoll=null}
  async function mirrorRender(){
    const box=qs('#mirrorBody');let d;
    try{d=await api('/api/mirror/status')}catch(e){box.innerHTML='<h2>Sauvegarde des serveurs liés</h2><p>'+esc(e.message)+'</p>';return}
    const j=d.job||{},p=j.progress||{},sum=j.summary||{},m=d.mirror||{},running=['queued','running'].includes(j.status);
    const totalGuilds=Number(p.guildCount||sum.guilds||m.guilds||0),doneGuilds=Number(p.guildIndex||0);
    const percent=j.status==='complete'?100:(totalGuilds?Math.min(99,Math.round((doneGuilds/totalGuilds)*100)):0);
    const errors=(sum.errors||[]).slice(-12);
    box.innerHTML='<div class="mirror-hero"><h2>🛡 Sauvegarde des serveurs liés → CMD Sphere</h2><p>Conserve ton profil de connexion externe disponible, tes serveurs, catégories, salons, rôles, permissions, bots/intégrations, réglages visibles, webhooks sans leurs secrets et les messages accessibles aux bots CMD.</p></div>'+
      '<div class="mirror-stat-grid"><div class="mirror-stat"><b>'+Number(m.guilds||sum.fullGuilds||0)+'</b><small>serveurs copiés</small></div><div class="mirror-stat"><b>'+Number(m.messages||sum.messages||0)+'</b><small>messages sauvegardés</small></div><div class="mirror-stat"><b>'+Number(sum.bots||0)+'</b><small>bots retrouvés</small></div></div>'+
      '<div class="mirror-progress"><span style="width:'+percent+'%"></span></div><p><b>'+(running?'Synchronisation en cours':j.status==='complete'?'Sauvegarde terminée':j.status==='failed'?'Sauvegarde interrompue':'Aucune sauvegarde lancée')+'</b><br><span class="muted">'+esc(p.label||'Prêt à sauvegarder')+(p.guildName?' · '+esc(p.guildName):'')+(p.channelName?' · #'+esc(p.channelName):'')+'</span></p>'+
      '<p><button class="btn primary" id="mirrorStart">'+(running?'Continuer / vérifier':'Lancer la sauvegarde complète')+'</button> <button class="btn" id="mirrorCheck">↻ Actualiser l’état</button></p>'+
      '<p class="muted">La copie ne modifie pas le service lié. Les éléments qu’un bot CMD n’a pas le droit de voir sont signalés au lieu d’être inventés.</p>'+
      (errors.length?'<div class="mirror-log">'+errors.map(e=>esc((e.guildName||e.guildId||'Service lié')+(e.channelId?' / '+e.channelId:'')+' : '+e.error)).join('\n')+'</div>':'');
    qs('#mirrorStart').onclick=startMirror;qs('#mirrorCheck').onclick=mirrorRender;
    if(running&&!mirrorPoll)mirrorPoll=setInterval(mirrorRender,3500);
    if(!running&&mirrorPoll){clearInterval(mirrorPoll);mirrorPoll=null}
  }
  async function openMirrorManager(){qs('#mirrorModal').classList.add('on');await mirrorRender()}
  async function startMirror(){
    try{const d=await api('/api/mirror/start',{method:'POST',body:'{}'});toast(d.reused?'Sauvegarde déjà en cours':'Sauvegarde des serveurs liés lancée');await mirrorRender()}catch(e){toast(e.message,false)}
  }
  function closeServerSettings(){qs('#serverSettingsModal').classList.remove('on')}
  function settingGroup(title,rows){return '<div class="settings-section-title">'+esc(title)+'</div><div class="settings-group">'+rows.join('')+'</div>'}
  function settingRow(icon,label,detail,action=''){return '<button type="button" class="settings-row" '+(action?'data-action="'+esc(action)+'"':'')+'><span class="ico">'+icon+'</span><span class="grow"><b>'+esc(label)+'</b><small>'+esc(detail||'')+'</small></span><span class="chev">›</span></button>'}
  async function openServerSettings(){
    if(window.cmdSphereServerSettings&&typeof window.cmdSphereServerSettings.open==='function')return window.cmdSphereServerSettings.open('home');
    if(!S.guild&&!S.nativeGuild){toast('Choisis un serveur.',false);return}
    qs('#serverSettingsModal').classList.add('on');const box=qs('#serverSettingsBody');box.innerHTML='<h2>Paramètres du serveur</h2><p class="muted">Chargement…</p>';
    try{
      let data,mode;
      if(S.nativeGuild){mode='native';data=await api('/api/native/guild/'+encodeURIComponent(S.nativeGuild.id))}
      else{mode='discord';data={...S.structure,extras:await api('/api/dashboard/extras?guildId='+encodeURIComponent(S.guild.id)+'&bot='+encodeURIComponent(S.bot||''))}}
      const guild=mode==='native'?data.guild:(data.extras.guild||data),icon=guild.icon||S.guild?.icon||S.nativeGuild?.icon||'',memberCount=Number(guild.member_count||guild.memberCount||0),channels=data.channels||[],roles=data.roles||[],extras=data.extras||{};
      const rows1=[
        settingRow('ⓘ','Vue d’ensemble',(memberCount?memberCount+' membres · ':'')+(mode==='native'?'Serveur CMD Sphere autonome':'Serveur externe synchronisé'),'overview'),
        settingRow('☰','Salons',channels.length+' salon(s) et catégorie(s)','channels'),
        settingRow('🧩','Intégrations',mode==='discord'?((extras.integrations||[]).length+' intégration(s) · '+(extras.bots||[]).length+' bot(s)'):'Bots facultatifs sur CMD Sphere','integrations'),
        settingRow('🏷️','Tag du serveur',mode==='native'?(guild.server_tag?((guild.server_tag_icon||'✦')+' '+guild.server_tag):'Créer ton tag propriétaire'):'Disponible dans la copie CMD Sphere du serveur','tag')
      ];
      const rows2=[
        settingRow('🙂','Émojis',mode==='discord'?((extras.emojis||[]).length+' emoji(s) accessibles'):'Personnalisation CMD Sphere','emoji'),
        settingRow('🪄','Autocollants',mode==='discord'?((extras.stickers||[]).length+' autocollant(s) accessibles'):'Personnalisation CMD Sphere','stickers')
      ];
      const rows3=[
        settingRow('👥','Membres',memberCount?memberCount+' membre(s)':'Membres CMD Sphere','members'),
        settingRow('🛡️','Rôles',roles.length+' rôle(s)','roles'),
        settingRow('🔗','Invitations',mode==='native'?'Invitation CMD Sphere disponible':'Invitations externes','invites')
      ];
      const rows4=[
        settingRow('⚔️','Modération',mode==='discord'?'Permissions et AutoMod externes':'Permissions CMD Sphere','moderation'),
        settingRow('🤖','AutoMod',mode==='discord'?((extras.autoModeration||[]).length+' règle(s) détectée(s)'):'Règles CMD Sphere','automod'),
        settingRow('📋','Logs du serveur','Activité et synchronisation','logs'),
        settingRow('🔒','Sécurité',mode==='discord'?('Niveau de vérification '+Number(extras.guild?.verificationLevel||0)):'Contrôles CMD Sphere','security')
      ];
      const rows5=[settingRow('🏠','Paramètres de communauté','Identité et informations du serveur','community'),settingRow('📈','Analyses de serveur',(memberCount?memberCount+' membres':'Statistiques CMD Sphere'),'analytics')];
      const avatar=icon?'<img src="'+esc(icon)+'" alt="">':'🏠';
      box.innerHTML='<div class="server-settings-head"><div class="server-settings-icon">'+avatar+'</div><div><h2 style="margin:0">'+esc(guild.name||'Serveur')+'</h2><div class="muted">Paramètres du serveur · CMD Sphere</div></div></div>'+settingGroup('Paramètres',rows1)+settingGroup('Expression',rows2)+settingGroup('Personnes',rows3)+settingGroup('Modération',rows4)+settingGroup('Communauté',rows5);
      box.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{
        const a=b.dataset.action;
        if(a==='channels'||a==='roles'){closeServerSettings();toast(a==='channels'?'Les salons sont affichés dans la page du serveur.':'Les rôles sont affichés dans la page du serveur.')}
        else if(a==='integrations'){closeServerSettings();openBotsManager()}
        else if(a==='tag'){if(mode==='native')location.href='/profile?server='+encodeURIComponent(S.nativeGuild.id);else toast('Synchronise ce serveur dans CMD Sphere pour créer son tag propriétaire.',false)}
        else if(a==='emoji'||a==='stickers'){const list=a==='emoji'?(extras.emojis||[]):(extras.stickers||[]);toast(list.length?list.length+' élément(s) récupéré(s).':'Aucun élément accessible.')}
        else if(a==='invites'&&mode==='native'){navigator.clipboard?.writeText(data.inviteUrl||'');toast('Invitation CMD Sphere copiée')}
        else if(a==='automod'){toast(mode==='discord'?(extras.autoModeration||[]).length+' règle(s) AutoMod détectée(s).':'AutoMod CMD Sphere')}
        else if(a==='security'){toast('Sécurité du serveur ouverte dans CMD Sphere.')}
        else toast('Section '+b.querySelector('b').textContent+' disponible dans les paramètres CMD Sphere.');
      });
    }catch(e){box.innerHTML='<h2>Paramètres du serveur</h2><p>'+esc(e.message)+'</p>'}
  }
  function closeBotsManager(){qs('#botsModal').classList.remove('on')}
  async function openBotsManager(){
    qs('#botsModal').classList.add('on');const box=qs('#botsBody');const devShortcut='<div class="cmd-dev-bot-shortcut"><a class="btn primary" href="/developers">🧩 Ouvrir CMD Sphere Développeur</a> <a class="btn" href="/apps/directory">🤖 Applications CMD Sphere</a></div>';box.innerHTML='<h2>Bots du service lié</h2>'+devShortcut+'<p class="muted">Détection des bots et intégrations…</p>';
    try{
      const [known,data]=await Promise.all([api('/api/bot-invites'),api('/api/dashboard/bots')]);
      const knownHtml=(known.bots||[]).map(b=>'<div class="bot-card"><span class="bot-avatar">🤖</span><div class="bot-info"><b>'+esc(b.name)+'</b><small>Bot CMD officiel</small></div><div class="bot-actions"><a class="btn primary" target="_blank" rel="noopener" href="'+esc(b.url)+'">Réinviter</a></div></div>').join('');
      const guildHtml=(data.guilds||[]).map(g=>'<section class="bot-guild"><h3>'+esc(g.guildName)+'</h3><p class="muted">'+(g.bots||[]).length+' bot(s) détecté(s) · '+(g.integrations||[]).length+' intégration(s)</p><div class="bot-manager-grid">'+(g.bots||[]).map(b=>{const av=b.avatar&&/^https?:/i.test(b.avatar)?'<img src="'+esc(b.avatar)+'" alt="">':'🤖';return '<div class="bot-card"><span class="bot-avatar">'+av+'</span><div class="bot-info"><b>'+esc(b.username||b.name||b.id)+'</b><small>ID '+esc(b.id)+'</small></div><div class="bot-actions"><a class="btn" target="_blank" rel="noopener" href="'+esc(b.inviteUrl)+'">Ajouter / Réinviter</a></div></div>'}).join('')+'</div></section>').join('');
      box.innerHTML='<h2>🤖 Bots</h2>'+devShortcut+'<p class="muted"><b>'+Number(data.totalBots||0)+'</b> bot(s) et <b>'+Number(data.totalIntegrations||0)+'</b> intégration(s) détectés. CMD Sphere accepte tous les bots compatibles : il peut les détecter, les afficher et générer leur lien OAuth à partir du Client ID. Les réglages internes d’un bot tiers restent chez ce bot s’il ne fournit pas d’API compatible.</p><div class="bot-section"><h3>Mes bots CMD</h3><div class="bot-manager-grid">'+(knownHtml||'<p class="muted">Liens en cours de disponibilité.</p>')+'</div></div><div class="bot-section"><h3>Ajouter n’importe quel bot Discord</h3><form id="genericBotForm" class="generic-bot-form"><input name="clientId" required inputmode="numeric" placeholder="Application / Client ID Discord"><input name="permissions" inputmode="numeric" value="0" placeholder="Permissions"><button class="btn primary">Créer le lien</button></form><p class="muted">Pour les bots publics, leur lien officiel reste préférable lorsqu’ils demandent des scopes ou permissions spécifiques.</p></div><div class="bot-section"><h3>Bots détectés sur tes serveurs</h3>'+guildHtml+'</div>';
      qs('#genericBotForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{const r=await api('/api/bots/invite-url',{method:'POST',body:JSON.stringify({clientId:f.get('clientId'),permissions:f.get('permissions')})});window.open(r.url,'_blank','noopener')}catch(x){toast(x.message,false)}};
      if((data.errors||[]).length)toast((data.errors||[]).length+' source(s) bot non lisible(s)',false);
    }catch(e){box.innerHTML='<h2>Bots du service lié</h2>'+devShortcut+'<p>'+esc(e.message)+'</p>'}
  }
  function closeWebhookManager(){qs('#webhookModal').classList.remove('on')}
  async function openWebhookManager(){
    qs('#webhookModal').classList.add('on');const box=qs('#webhookBody');box.innerHTML='<h2>Webhooks du service lié</h2><p class="muted">Récupération des webhooks accessibles sur tous tes serveurs…</p>';
    try{
      const d=await api('/api/dashboard/webhooks?all=1');
      const guilds=d.guilds||[];
      box.innerHTML='<h2>Webhooks du service lié</h2><p class="muted"><b>'+Number(d.total||0)+'</b> webhook(s) trouvés sur '+guilds.length+' serveur(s) · <b>'+Number(d.mine||0)+'</b> créé(s) par ton compte Discord. CMD Sphere interroge tous les bots CMD disponibles pour ne rien rater.</p><div class="webhook-toolbar"><input id="webhookSearch" placeholder="Rechercher un webhook, salon ou serveur…"><button class="btn" id="webhookMine">Mes webhooks</button><button class="btn" id="webhookRefresh">↻ Actualiser</button></div><div id="webhookList"></div>';
      const list=qs('#webhookList');
      let mineOnly=false;
      function draw(q=''){
        q=String(q||'').trim().toLowerCase();
        let html='';
        for(const g of guilds){
          const rows=(g.webhooks||[]).filter(w=>(!mineOnly||w.mine)&&(!q||[g.guildName,w.name,w.channelName,w.creator?.username,w.id].some(v=>String(v||'').toLowerCase().includes(q))));
          if(!rows.length)continue;
          const icon=g.guildIcon&&/^https?:/i.test(g.guildIcon)?'<img src="'+esc(g.guildIcon)+'" alt="">':'<span class="webhook-avatar">'+esc(String(g.guildName||'?').slice(0,1).toUpperCase())+'</span>';
          html+='<section class="webhook-guild"><div class="webhook-guild-head">'+icon+'<div class="grow"><b>'+esc(g.guildName||g.guildId)+'</b><small>'+esc(g.botName||g.bot||'CMD')+' · '+rows.length+' webhook(s)</small></div></div>';
          html+=rows.map(w=>{
            const avatar=w.avatar&&/^https?:/i.test(w.avatar)?'<img src="'+esc(w.avatar)+'" alt="">':'<span class="webhook-avatar">🪝</span>';
            const creator=w.creator?.username?'Créé par '+w.creator.username:'Créateur non fourni par le service lié';
            const channel=w.channelName?'# '+w.channelName:(w.channelId?'Salon '+w.channelId:'Salon inconnu');
            return '<div class="webhook-row">'+avatar+'<div class="webhook-main"><b>'+esc(w.name||'Webhook')+'</b><small>'+esc(channel)+' · '+esc(creator)+'</small><div class="webhook-id">ID '+esc(w.id)+'</div></div><span>›</span></div>';
          }).join('')+'</section>';
        }
        list.innerHTML=html||'<div class="webhook-empty">Aucun webhook trouvé.</div>';
      }
      draw();qs('#webhookSearch').oninput=e=>draw(e.target.value);qs('#webhookMine').onclick=()=>{mineOnly=!mineOnly;qs('#webhookMine').classList.toggle('primary',mineOnly);draw(qs('#webhookSearch').value)};qs('#webhookRefresh').onclick=async()=>{qs('#webhookRefresh').disabled=true;try{await openWebhookManager();toast('Webhooks actualisés')}finally{const b=qs('#webhookRefresh');if(b)b.disabled=false}};
      if((d.errors||[]).length)toast((d.errors||[]).length+' serveur(s) non lisibles pour les webhooks',false);
    }catch(e){box.innerHTML='<h2>Webhooks du service lié</h2><p>'+esc(e.message)+'</p>'}
  }

  const cmdServerTemplates=[['custom','🪄','Créer le mien'],['gaming','🎮','Gaming'],['school','📘','Club scolaire'],['study','📚','Groupe d’étude'],['friends','💗','Amis'],['art','🎨','Artistes et créateurs'],['community','🌍','Communauté locale']];
  let cmdWizard={step:1,template:'custom',audience:'friends',name:'',icon:'',saving:false};
  function cmdWizardStyles(){
   if(document.getElementById('cmdServerWizardCSS'))return;
   const css=document.createElement('style');css.id='cmdServerWizardCSS';
   css.textContent='body:has(#addModal.cmd-server-wizard.on) #cmd-sphere-tools{display:none!important}'+'#addModal.cmd-server-wizard{z-index:20050!important;padding:0!important;align-items:stretch!important;background:#19191f!important}'+
    '#addModal.cmd-server-wizard>.add-card{width:min(690px,100%)!important;max-height:100dvh!important;height:100dvh!important;border:0!important;border-radius:0!important;background:#19191f!important;overflow-y:auto!important;padding:calc(20px + env(safe-area-inset-top)) 22px calc(30px + env(safe-area-inset-bottom))!important}'+
    '#addModal.cmd-server-wizard>.add-card>div:first-child:not(#addBody){display:none!important}'+
    '#addModal .cmd-wizard-nav{display:flex;justify-content:space-between;align-items:center}'+
    '#addModal .cmd-wizard-nav button{background:transparent;border:0;color:#fff;font-size:29px;padding:12px;cursor:pointer}'+
    '#addModal .cmd-wizard-title{text-align:center;margin:43px 0 38px}'+
    '#addModal .cmd-wizard-title h2{font-size:clamp(28px,6vw,38px);line-height:1.2;margin:0 0 18px}'+
    '#addModal .cmd-wizard-title p{font-size:17px;line-height:1.5;color:#d1ccd7}'+
    '#addModal .cmd-wizard-list{background:#28272d;border-radius:17px;overflow:hidden}'+
    '#addModal .cmd-wizard-choice{width:100%;display:flex;align-items:center;gap:17px;min-height:72px;color:#fff;font:600 17px system-ui;text-align:left;padding:16px;background:#28272d;border:0;border-bottom:1px solid #ffffff14;cursor:pointer}'+
    '#addModal .cmd-wizard-choice:last-child{border:0}'+
    '#addModal .cmd-wizard-choice:hover,#addModal .cmd-wizard-choice:focus-visible{background:#41344b;outline:2px solid #827bfb;outline-offset:-2px}'+
    '#addModal .cmd-wizard-choice span{font-size:27px}'+
    '#addModal .cmd-wizard-hint{text-align:center;margin:28px 0;color:#aaa6b0}'+
    '#addModal .cmd-wizard-hint button{border:0;background:none;color:#93a0ff;font:inherit;cursor:pointer}'+
    '#addModal .cmd-wizard-file{display:flex;align-items:center;justify-content:center;flex-direction:column;border-radius:50%;width:140px;height:140px;border:3px dashed #9b95a7;margin:24px auto 30px;background:#24242d;font-size:37px;cursor:pointer;overflow:hidden}'+
    '#addModal .cmd-wizard-file img{height:100%;width:100%;object-fit:cover}'+
    '#addModal .cmd-wizard-name{display:grid;gap:8px;color:#ccc;font-weight:750}'+
    '#addModal .cmd-wizard-name input{min-height:62px;border:2px solid #7e71f0!important;border-radius:14px!important;padding:15px!important;font-size:17px!important}'+
    '#addModal .cmd-wizard-public{display:flex;align-items:center;gap:10px;margin:20px 0;color:#ccc;font-size:13px}'+
    '#addModal .cmd-wizard-public input{width:20px;height:20px;accent-color:#5865f2}'+
    '#addModal .cmd-wizard-submit{display:block;width:100%;min-height:60px;background:#5865f2;border:0;border-radius:14px;font-size:18px;color:#fff;font-weight:800}'+
    '#addModal .cmd-wizard-error{min-height:22px;color:#ffd1d4;font-size:14px}';
   document.head.append(css);
  }
  function cmdWizardStart(){
   cmdWizard={step:1,template:'custom',audience:'friends',name:'',icon:'',saving:false};
   cmdWizardStyles();qs('#addModal').classList.add('cmd-server-wizard');cmdWizardRender();
  }
  function cmdWizardRender(){
   const host=qs('#addBody'),step=cmdWizard.step;
   const nav='<nav class="cmd-wizard-nav"><button id="cmdWBack" aria-label="Retour" type="button">←</button><button id="cmdWClose" aria-label="Fermer" type="button">×</button></nav>';
   if(step===1)host.innerHTML=nav+'<header class="cmd-wizard-title"><h2>Crée ton serveur</h2><p>Ton serveur est l’endroit où tu retrouves tes amis.<br>Crée le tien et lance une discussion.</p></header>'+
    '<section class="cmd-wizard-list">'+cmdServerTemplates.map(t=>'<button type="button" class="cmd-wizard-choice" data-template="'+t[0]+'"><span>'+t[1]+'</span>'+t[2]+'</button>').join('')+'</section>'+
    '<p class="cmd-wizard-hint">Tu as déjà une invitation ? <button id="cmdWJoin">Rejoindre un serveur</button></p>';
   else if(step===2)host.innerHTML=nav+'<header class="cmd-wizard-title"><h2>Dis-nous en plus sur ton serveur</h2><p>Est-il destiné à quelques amis ou à une communauté plus importante ?</p></header>'+
    '<section class="cmd-wizard-list"><button type="button" class="cmd-wizard-choice" data-audience="community"><span>🌍</span>Pour un club ou une communauté</button>'+
    '<button type="button" class="cmd-wizard-choice" data-audience="friends"><span>🎮</span>Pour mes amis et moi</button></section>'+
    '<p class="cmd-wizard-hint">Tu ne sais pas ? <button id="cmdWSkip">Ignorer cette question</button></p>';
   else host.innerHTML=nav+'<header class="cmd-wizard-title"><h2>Crée ton serveur</h2><p>Ajoute son image et donne-lui un nom.</p></header>'+
    '<form id="cmdWForm"><label for="cmdWFile" class="cmd-wizard-file"><span id="cmdWCamera">📷</span><img id="cmdWPreview" alt="Aperçu de l’icône" hidden></label>'+
    '<input id="cmdWFile" type="file" accept="image/*,.heic,.heif" hidden>'+
    '<label class="cmd-wizard-name">Nom du serveur<input name="name" maxlength="100" required id="cmdWName" placeholder="Mon serveur CMD Sphere" value="'+esc(cmdWizard.name)+'"></label>'+
    '<label class="cmd-wizard-public"><input type="checkbox" name="isPublic"> Afficher ce serveur dans Découvrir (facultatif)</label>'+
    '<p class="cmd-wizard-hint">En créant ce serveur, tu acceptes les règles de CMD Sphere.</p><p id="cmdWError" class="cmd-wizard-error" role="alert"></p>'+
    '<button class="cmd-wizard-submit" id="cmdWSubmit" type="submit">Créer un serveur</button></form>';
   host.querySelector('#cmdWBack').onclick=()=>{if(step===1){qs('#addModal').classList.remove('cmd-server-wizard');renderAdd('menu')}else{cmdWizard.step=step-1;cmdWizardRender()}};
   host.querySelector('#cmdWClose').onclick=closeAdd;
   host.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{cmdWizard.template=b.dataset.template;cmdWizard.step=2;cmdWizardRender()});
   host.querySelectorAll('[data-audience]').forEach(b=>b.onclick=()=>{cmdWizard.audience=b.dataset.audience;cmdWizard.step=3;cmdWizardRender()});
   if(host.querySelector('#cmdWJoin'))host.querySelector('#cmdWJoin').onclick=()=>{qs('#addModal').classList.remove('cmd-server-wizard');renderAdd('join')};
   if(host.querySelector('#cmdWSkip'))host.querySelector('#cmdWSkip').onclick=()=>{cmdWizard.step=3;cmdWizardRender()};
   if(step===3){
    const image=host.querySelector('#cmdWPreview');
    if(cmdWizard.icon){image.src=cmdWizard.icon;image.hidden=false;host.querySelector('#cmdWCamera').hidden=true}
    host.querySelector('#cmdWName').oninput=e=>cmdWizard.name=e.target.value;
    host.querySelector('#cmdWFile').onchange=async e=>{
     const file=e.target.files?.[0];if(!file)return;
     const error=host.querySelector('#cmdWError'),button=host.querySelector('#cmdWSubmit');
     button.disabled=true;button.textContent='Préparation de la photo…';error.textContent='';
     try{
      if(typeof window.cmdPrepareServerIcon!=='function')throw Error('Le traitement des photos est indisponible. Actualise CMD Sphere puis réessaie.');
      cmdWizard.icon=await window.cmdPrepareServerIcon(file);
      image.src=cmdWizard.icon;image.hidden=false;host.querySelector('#cmdWCamera').hidden=true;
     }catch(err){cmdWizard.icon='';image.hidden=true;host.querySelector('#cmdWCamera').hidden=false;error.textContent=err.message||'Photo incompatible'}
     finally{button.disabled=false;button.textContent='Créer un serveur';e.target.value=''}
    };
    host.querySelector('#cmdWForm').onsubmit=cmdWizardSubmit;
   }
  }
  async function cmdWizardSubmit(e){
   e.preventDefault();if(cmdWizard.saving)return;
   const form=e.currentTarget,name=String(new FormData(form).get('name')||'').trim(),isPublic=form.elements.isPublic.checked;
   const error=qs('#cmdWError'),button=qs('#cmdWSubmit');
   if(!name){error.textContent='Le nom du serveur est obligatoire.';return}
   button.disabled=true;cmdWizard.saving=true;button.textContent='Création en cours…';
   try{
    const result=await api('/api/native/guilds',{method:'POST',body:JSON.stringify({name,isPublic,template:cmdWizard.template,audience:cmdWizard.audience})});
    const guild=result.guild;if(!guild?.id)throw Error('Identifiant du serveur manquant');
    if(cmdWizard.icon){try{await api('/api/native/server-identity',{method:'POST',body:JSON.stringify({guildId:guild.id,name,isPublic,iconDataUrl:cmdWizard.icon})})}catch(err){try{sessionStorage.setItem('cmdSphereIconError','Serveur créé, mais la photo n’a pas été enregistrée : '+err.message)}catch{}}}
    closeAdd();location.assign('/dashboard?openNative='+encodeURIComponent(guild.id));
   }catch(err){error.textContent='Création impossible : '+err.message;button.disabled=false;button.textContent='Réessayer';cmdWizard.saving=false}
  }
  function openAdd(view='menu'){qs('#addModal').classList.add('on');renderAdd(view)}
  function closeAdd(){qs('#addModal').classList.remove('on','cmd-server-wizard')}
  function renderAdd(view){if(view!=='create')qs('#addModal').classList.remove('cmd-server-wizard');const box=qs('#addBody');if(view==='menu'){box.innerHTML='<h2>Ajouter un serveur</h2><p class="muted">Comme sur une application communautaire classique.</p><div class="add-grid"><button class="btn add-choice" onclick="renderAdd(\'create\')"><b>＋ Créer un serveur</b><br><small>Nouvel espace CMD Sphere</small></button><button class="btn add-choice" onclick="renderAdd(\'join\')"><b>🔗 J’ai une invitation</b><br><small>Rejoindre par lien ou code</small></button><button class="btn add-choice" onclick="renderAdd(\'discover\')"><b>◎ Découvrir</b><br><small>Voir les serveurs publics</small></button><button class="btn add-choice" onclick="renderAdd(\'import\')"><b>⬇ Importer Discord</b><br><small>Copier salons, rôles et permissions</small></button></div>';return}if(view==='create'){cmdWizardStart();return}if(view==='join'){box.innerHTML='<h2>Rejoindre un serveur</h2><form id="joinNative"><p><input name="invite" required placeholder="Lien ou code d’invitation CMD Sphere"></p><p><button class="btn primary">Rejoindre</button> <button type="button" class="btn" onclick="renderAdd(\'menu\')">Retour</button></p></form>';qs('#joinNative').onsubmit=joinNative;return}if(view==='discover'){box.innerHTML='<h2>Découvrir</h2><div id="discoverNative"><p class="muted">Chargement…</p></div><p><button class="btn" onclick="renderAdd(\'menu\')">Retour</button></p>';loadDiscover();return}if(view==='import'){box.innerHTML='<h2>Importer depuis un service externe</h2><p class="muted">Tous les Discord dont tu es propriétaire sont importés. Avec un bot CMD : structure complète. Sans bot : nom + icône, structure à synchroniser plus tard.</p><p><a class="btn primary" href="/dashboard-login?link=1&next=/dashboard?sync=1">↻ Synchroniser mon compte Discord</a></p><button class="btn" onclick="importAll()">Relancer l’import depuis les données déjà synchronisées</button><div id="importList"></div><p><button class="btn" onclick="renderAdd(\'menu\')">Retour</button></p>';loadImports();return}}

  function joinNative(e){e.preventDefault();let v=String(new FormData(e.currentTarget).get('invite')||'').trim();try{if(v.includes('/invite/'))v=new URL(v).pathname.split('/').filter(Boolean).pop()}catch{}if(v)location.href='/invite/'+encodeURIComponent(v)}
  async function loadDiscover(){try{const d=await api('/api/native/discover');qs('#discoverNative').innerHTML=(d.guilds||[]).map(g=>'<div class="native-box"><strong>'+esc(g.name)+'</strong><small>'+Number(g.member_count||0)+' membre(s)</small><p><a class="btn primary" href="'+esc(g.inviteUrl)+'">Rejoindre</a></p></div>').join('')||'<p class="muted">Aucun serveur public.</p>'}catch(x){toast(x.message,false)}}
  async function loadImports(){try{const d=await api('/api/dashboard/guilds');qs('#importList').innerHTML=(d.guilds||[]).map(g=>'<div class="native-box"><strong>'+esc(g.name)+'</strong><small>'+(g.installed?'Bot CMD disponible':'Aucun bot CMD installé')+'</small>'+(g.installed?'<p><button class="btn" onclick="importOne(\''+esc(g.id)+'\')">Importer</button></p>':'')+'</div>').join('')}catch(x){toast(x.message,false)}}
  async function importOne(id){try{await api('/api/native/import',{method:'POST',body:JSON.stringify({sourceGuildId:id})});closeAdd();await loadGuilds();toast('Serveur externe importé dans CMD Sphere')}catch(x){toast(x.message,false)}}
  async function importAll(){try{const d=await api('/api/native/import-all',{method:'POST',body:'{}'});closeAdd();await loadGuilds();toast((d.imported||[]).length+' serveur(s) lié(s) importé(s)')}catch(x){toast(x.message,false)}}
  let discordSyncPolling=false;
  async function followDiscordSyncJob(showResult=true){
    if(discordSyncPolling)return;
    discordSyncPolling=true;
    const btn=qs('#syncDiscordBtn');
    try{
      for(let n=0;n<360;n++){
        const d=await api('/api/discord/sync-job');
        const job=d.job||{},p=job.progress||{},su=job.summary||{};
        const done=Number(p.index||0),total=Number(p.total||0);
        if(btn)btn.textContent='↻ Discord '+done+'/'+(total||'…')+' · '+String(p.name||'en cours').slice(0,35);
        if(job.status==='complete'||job.status==='failed'){
          await loadGuilds();
          const title=job.status==='complete'?'Synchronisation terminée':'Synchronisation interrompue';
          const msg=title+' : '+Number(p.full||0)+' avec salons, '+Number(p.shell||0)+' sans bot CMD, '+Number(p.failed||0)+' erreur(s).'+(su.mirrorJob?' Historique Discord : archivage démarré en arrière-plan.':'');
          toast(msg,job.status==='complete');
          const more=[su.error||'',...(su.failed||[]).slice(0,6).map(x=>x.name+' : '+x.error),...(su.warnings||[]).slice(0,5).map(x=>x.name+' : salons indisponibles')].filter(Boolean);
          if(showResult||job.status==='failed'||more.length)alert([msg,...more].join('\n'));
          return job;
        }
        if(job.status!=='queued'&&job.status!=='running')return job;
        await new Promise(resolve=>setTimeout(resolve,2500));
      }
      toast('Synchronisation longue : reprends le suivi depuis ce bouton.',false);
    }catch(e){toast('Suivi des serveurs liés : '+e.message,false)}
    finally{discordSyncPolling=false;if(btn){btn.disabled=false;btn.textContent='↻ Synchroniser mes serveurs liés'}}
  }
  async function syncMyDiscord(showAlert=false,reauthorize=false){
    const btn=qs('#syncDiscordBtn');
    if(reauthorize){
      if(btn){btn.disabled=true;btn.textContent='🔗 Connexion au service externe…'}
      location.href='/dashboard-login?link=1&next='+encodeURIComponent('/dashboard?sync=1');
      return;
    }
    if(btn){btn.disabled=true;btn.textContent='↻ Démarrage…'}
    try{
      const response=await fetch('/api/discord/sync',{method:'POST',headers:{'content-type':'application/json'},body:'{}',cache:'no-store'});
      const d=await response.json().catch(()=>({}));
      // A 409 means Discord linking is required; the generic API helper throws before it can be handled.
      if(d.needsLink){location.href='/dashboard-login?link=1&next='+encodeURIComponent('/dashboard?sync=1');return}
      if(!response.ok)throw new Error(d.error||('Erreur HTTP '+response.status));
      if(!d.job)throw new Error('Aucune tâche de synchronisation démarrée.');
      return await followDiscordSyncJob(showAlert);
    }catch(e){
      if(btn){btn.disabled=false;btn.textContent='↻ Synchroniser mes serveurs liés'}
      toast('Synchronisation impossible : '+e.message,false);
      if(showAlert)alert('Synchronisation des serveurs liés : '+e.message);
    }
  }
  async function copyInvite(v){try{await navigator.clipboard.writeText(v);toast('Invitation copiée')}catch{prompt('Copie le lien',v)}}
  if(qs('#channelPlus'))qs('#channelPlus').onclick=()=>{qs('#channelToolSheet').classList.toggle('on');qs('#channelEmojiSheet').classList.remove('on')};
if(qs('#channelEmoji'))qs('#channelEmoji').onclick=()=>{qs('#channelEmojiSheet').classList.toggle('on');qs('#channelToolSheet').classList.remove('on');openEmojiTab('emoji')};
if(qs('#channelMic'))qs('#channelMic').onclick=toggleVoiceRecording;
if(qs('#toolPhotos'))qs('#toolPhotos').onclick=()=>qs('#channelPhotoInput').click();
if(qs('#toolFiles'))qs('#toolFiles').onclick=()=>qs('#channelFileInput').click();
if(qs('#toolPoll'))qs('#toolPoll').onclick=createChannelPoll;
if(qs('#toolThread'))qs('#toolThread').onclick=()=>{qs('#channelInput').value=(qs('#channelInput').value||'')+'🧵 ';qs('#channelInput').focus();closeComposeSheets()};
if(qs('#toolApps'))qs('#toolApps').onclick=()=>{closeComposeSheets();openBotsManager()};
if(qs('#channelPhotoInput'))qs('#channelPhotoInput').onchange=e=>{addFiles(e.target.files);e.target.value=''};
if(qs('#channelFileInput'))qs('#channelFileInput').onchange=e=>{addFiles(e.target.files);e.target.value=''};
document.querySelectorAll('[data-emoji-tab]').forEach(b=>b.onclick=()=>openEmojiTab(b.dataset.emojiTab));
if(qs('#syncDiscordBtn'))qs('#syncDiscordBtn').onclick=()=>syncMyDiscord(true,false);if(qs('#refresh'))qs('#refresh').onclick=refreshEverything;if(qs('#dockMenuBtn'))qs('#dockMenuBtn').onclick=toggleMiniProfile;if(qs('#dockNotifBtn'))qs('#dockNotifBtn').onclick=toggleDockNotifications;if(qs('#serverSettingsBtn'))qs('#serverSettingsBtn').onclick=openServerSettings;if(qs('#serverSettingsClose'))qs('#serverSettingsClose').onclick=closeServerSettings;if(qs('#folderBtn'))qs('#folderBtn').onclick=()=>openFolderManager();if(qs('#folderClose'))qs('#folderClose').onclick=closeFolderManager;if(qs('#webhookBtn'))qs('#webhookBtn').onclick=openWebhookManager;if(qs('#webhookClose'))qs('#webhookClose').onclick=closeWebhookManager;if(qs('#botsBtn'))qs('#botsBtn').onclick=openBotsManager;if(qs('#botsClose'))qs('#botsClose').onclick=closeBotsManager;if(qs('#mirrorBtn'))qs('#mirrorBtn').onclick=openMirrorManager;if(qs('#mirrorClose'))qs('#mirrorClose').onclick=closeMirrorManager;if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});loadGuilds().catch(e=>toast(e.message,false));try{const message=sessionStorage.getItem('cmdSphereIconError');if(message){sessionStorage.removeItem('cmdSphereIconError');setTimeout(()=>toast(message,false),800)}}catch{};if(new URLSearchParams(location.search).get('createServer')==='1'){const params=new URLSearchParams(location.search);params.delete('createServer');history.replaceState({},'',location.pathname+(params.toString()?'?'+params.toString():'')+location.hash);setTimeout(()=>openAdd('create'),100)}if(new URLSearchParams(location.search).get('sync')==='1'){history.replaceState({},'', '/dashboard');setTimeout(()=>syncMyDiscord(true,false),350)}else{setTimeout(async()=>{try{const d=await api('/api/discord/sync-job');if(['queued','running'].includes(d.job?.status))followDiscordSyncJob(false)}catch{}},800)}setInterval(()=>refreshUnread().catch(()=>{}),10000);
  `;
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#12051f"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/app-icon.webp?v=5"><title>CMD Sphere</title><style>'+style+'</style>'+cmdVisualPolish+'</head><body><div class="sphere-app"><aside class="server-rail"><a class="rail-home" href="/dashboard" title="CMD Sphere"><img src="/app-icon.webp?v=5" alt="CMD Sphere"></a><a class="rail-messages" id="railMessages" href="/messages" title="Messages privés">💬</a><div class="rail-sep"></div><a class="rail-server rail-top" href="https://cmd-top-serveur-production.up.railway.app" target="_blank" rel="noopener" title="CMD Top Serveur · Voter">🏆</a><div class="rail-sep"></div><a class="rail-developers" id="railDevelopers" href="/developers" title="CMD Sphere Développeur · Créer mes bots" aria-label="CMD Sphere Développeur">'+cmdDeveloperRailIcon+'</a><div id="railGuilds" style="display:contents">'+nativeRailHtml+'</div><a class="rail-plus" id="railPlus" href="/servers/add" title="Créer ou rejoindre">＋</a></aside><div class="wrap"><div class="top"><div class="brand"><img src="/app-icon.webp?v=5" class="logo-img" alt="CMD Sphere"><div><h1 style="margin:0">CMD Sphere</h1><div class="muted">Communautés · Salons · Rôles · Invitations · Votes</div></div></div><div><span class="muted">'+user+'</span> <a class="btn cmd-developer-entry" href="/developers" title="Créer des bots et applications CMD Sphere">'+cmdDeveloperInlineIcon+' CMD Sphere Développeur</a> <button class="btn" type="button" id="syncDiscordBtn">↻ Synchroniser mes serveurs liés</button> <a class="btn" href="/dashboard-login?link=1&next=/dashboard?sync=1" id="relinkDiscordBtn" title="Reconnecter Discord pour mettre à jour tes autorisations">🔗 Reconnecter Discord</a> <button class="btn" id="folderBtn">📁 Dossiers</button> <a class="btn" href="/messages">💬 Messages</a> <button class="btn" id="webhookBtn">🪝 Webhooks</button> <button class="btn" id="botsBtn">🤖 Bots</button> <button class="btn" id="mirrorBtn">🛡 Sauvegarde des serveurs liés</button> <a class="btn" href="/shop">🛍️ Boutique</a> <a class="btn" href="/diamonds"><span style="color:#00dfff">★</span> Quêtes et étoiles</a> <a href="/diamonds/account" title="Mon compte Étoiles" style="display:inline-flex;align-items:center;gap:6px;border:1px solid #a78bfa66;border-radius:12px;padding:9px 12px;background:#261631;color:#fff;text-decoration:none;font-weight:900"><span style="color:#00dfff;text-shadow:0 0 9px #00dfff">★</span> <span id="cmdDiamondBalance">…</span></a><script>(async()=>{const el=document.getElementById("cmdDiamondBalance");if(!el)return;try{const r=await fetch("/api/diamonds/status",{cache:"no-store"});if(!r.ok)return;const d=await r.json();el.textContent=d.owner?"∞":Number(d.balance||0).toLocaleString("fr-FR")}catch{el.textContent="—"}})();</script> <a class="btn" href="/profile">Mon profil</a> <a class="btn" href="/dashboard-logout">Déconnexion</a></div></div><div class="grid"><aside class="card"><h2>Mes Sphere</h2><div id="guilds" class="list">'+nativeListHtml+'</div></aside><main class="card"><div class="top"><div><h2 id="gtitle" style="margin:0">CMD Sphere</h2><div id="gbots" class="muted"></div></div><div style="display:flex;gap:8px"><button id="serverSettingsBtn" class="btn" disabled>⚙️ Paramètres</button><button id="refresh" class="btn">↻ Actualiser</button></div></div><div id="workspace" class="empty"><div class="card" style="margin:22px auto 0;max-width:640px;text-align:left;background:linear-gradient(135deg,#24102f,#15101f)"><div class="top"><div><div class="muted">🏆 CMD TOP SERVEUR</div><h2 style="margin:5px 0">Vote pour tes serveurs préférés</h2><p class="muted" style="margin:0">Classement par votes · 24 h / mois / total · 1 vote toutes les 2 heures.</p></div><a class="btn primary" href="https://cmd-top-serveur-production.up.railway.app" target="_blank" rel="noopener">🗳️ VOTER</a></div></div></div></main></div></div><div class="user-dock"><img class="user-dock-avatar" id="dockProfileAvatar" src="'+userAvatar+'" alt="Mon profil" style="cursor:pointer"><span class="user-dock-presence-indicator" id="dockPresenceDot" title="En ligne"></span><div class="user-dock-main" id="dockProfileMain" style="cursor:pointer"><b>'+userDisplay+'</b><small>● En ligne · CMD Sphere</small></div><div class="user-dock-actions"><button id="dockNotifBtn" title="Notifications">🔔<span id="dockNotifCount" class="dock-count"></span></button><a href="/messages" title="Messages">💬</a><a href="/profile" title="Paramètres">⚙️</a><button id="dockMenuBtn" title="Profil">•••</button></div></div><style>.cmd-mini-profile-wrap{position:relative;isolation:isolate}.cmd-mini-art-frame{position:absolute;inset:0;z-index:5;pointer-events:none;border:22px solid transparent;border-image-slice:29% 22% 29% 22%;border-image-width:22px;border-image-repeat:stretch}.cmd-mini-profile-wrap .dashboard-profile-body,.cmd-mini-profile-wrap .dashboard-profile-banner{position:relative;z-index:2}.cmd-mini-profile-wrap .dashboard-profile-avatar-wrap{position:relative;isolation:isolate}.cmd-mini-profile-wrap .cmd-mini-art-ring{position:absolute;inset:-15%;width:130%;height:130%;object-fit:contain;max-width:none;pointer-events:none;z-index:8}@media(max-width:600px){.cmd-mini-art-frame{border-width:15px;border-image-width:15px}}</style><div id="miniProfileCard" class="dashboard-profile-pop"><div id="miniProfileBody"><p class="muted" style="padding:14px">Profil…</p></div></div><div id="dockNotifPop" class="dashboard-notif-pop"><div id="dockNotifBody">Notifications…</div></div><div id="dockPresenceSheet" class="dock-presence-overlay"><div class="dock-presence-card"><div class="dock-presence-handle"></div><div class="dock-presence-head"><h3>Changer le statut en ligne</h3><button type="button" id="dockPresenceClose" title="Fermer">✕</button></div><div class="dock-presence-modes"><button type="button" data-presence-mode="online"><i style="background:#23a55a"></i> En ligne <span>◯</span></button><button type="button" data-presence-mode="idle"><i style="background:#f0b132"></i> Inactif <span>◯</span></button><button type="button" data-presence-mode="dnd"><i style="background:#ed4245"></i> Ne pas déranger <span>◯</span></button><button type="button" data-presence-mode="invisible"><i style="background:#949ba4"></i> Invisible <span>◯</span></button></div><label for="dockCustomStatus">Statut personnalisé</label><input id="dockCustomStatus" maxlength="180" placeholder="Que fais-tu en ce moment ?"><label for="dockStatusExpiry">Effacer le statut</label><select id="dockStatusExpiry"><option value="never">Ne pas supprimer</option><option value="hour">Après 1 heure</option><option value="day">Après 1 jour</option><option value="week">Après 1 semaine</option></select><button id="dockPresenceSave" type="button">Enregistrer</button><a href="/profile" class="dock-presence-link">Modifier le profil complet ↗</a></div></div></div><div id="serverSettingsModal" class="add-modal"><div class="add-card" style="width:min(760px,100%)"><div style="display:flex;justify-content:flex-end"><button class="btn" id="serverSettingsClose">✕</button></div><div id="serverSettingsBody"></div></div></div><section id="channelOverlay" class="channel-overlay"><header class="channel-head"><button class="channel-back" type="button" onclick="closeDiscordChannel()">‹</button><div class="channel-head-main"><b id="channelTitle"># salon</b><small id="channelSubtitle">Discord</small></div><div class="channel-actions"><button class="btn" type="button" onclick="refreshDiscordMessages()">↻</button><button class="btn" type="button" onclick="loadDiscordMessages(false,true)">Tout</button></div></header><div id="channelMessages" class="channel-messages"></div><div class="channel-compose-wrap"><div id="replyBar" class="reply-bar"><span id="replyText"></span><button type="button" onclick="CHAT.replyTo=null;updateReplyBar()">×</button></div><div id="composePreview" class="compose-preview"></div><form class="channel-composer" onsubmit="sendDiscordMessage(event)"><button id="channelPlus" type="button" title="Ajouter">＋</button><textarea id="channelInput" placeholder="Envoyer un message…" disabled></textarea><button id="channelEmoji" type="button" title="Emoji">🙂</button><button id="channelMic" type="button" title="Message vocal">🎙️</button><button id="channelSend" disabled>Envoyer</button></form><input id="channelPhotoInput" type="file" accept="image/*" multiple hidden><input id="channelFileInput" type="file" accept=".pdf,.txt,image/*,audio/*" multiple hidden><div id="channelToolSheet" class="compose-sheet"><div class="compose-sheet-grid"><button class="compose-tool" id="toolPhotos"><b>📷</b><span>Photos</span></button><button class="compose-tool" id="toolPoll"><b>📊</b><span>Sondage</span></button><button class="compose-tool" id="toolThread"><b>🧵</b><span>Fil</span></button><button class="compose-tool" id="toolApps"><b>🧩</b><span>Applications</span></button><button class="compose-tool" id="toolFiles"><b>📎</b><span>Fichiers</span></button></div></div><div id="channelEmojiSheet" class="emoji-sheet"><div class="emoji-tabs"><button type="button" data-emoji-tab="emoji">Émoji</button><button type="button" data-emoji-tab="gif">GIF</button><button type="button" data-emoji-tab="sticker">Autocollants</button></div><div id="emojiContent"></div></div><div class="send-note">Photos, fichiers, sondages, emoji et vocal sont disponibles directement dans les salons CMD Sphere.</div></div></section><div id="botsModal" class="add-modal"><div class="add-card" style="width:min(900px,100%)"><div style="display:flex;justify-content:flex-end"><button class="btn" id="botsClose">✕</button></div><div id="botsBody"><p class="muted">Chargement…</p></div></div></div><div id="mirrorModal" class="add-modal"><div class="add-card" style="width:min(760px,100%)"><div style="display:flex;justify-content:flex-end"><button class="btn" id="mirrorClose">✕</button></div><div id="mirrorBody"><p class="muted">Chargement…</p></div></div></div><div id="webhookModal" class="add-modal"><div class="add-card" style="width:min(820px,100%)"><div style="display:flex;justify-content:flex-end"><button class="btn" id="webhookClose">✕</button></div><div id="webhookBody"><p class="muted">Chargement…</p></div></div></div><div id="folderModal" class="add-modal"><div class="add-card"><div style="display:flex;justify-content:flex-end"><button class="btn" id="folderClose">✕</button></div><div id="folderBody"></div></div></div><div id="addModal" class="add-modal"><div class="add-card"><div style="display:flex;justify-content:flex-end"><button class="btn" id="addClose">✕</button></div><div id="addBody"></div></div></div><div id="status" class="status"></div><script>window.CMD_CHAT_USER_ID='+JSON.stringify(String(auth?.user?.id||'')).replace(/</g,'\\u003c')+'</script><script>'+script+'</script></body></html>';
}

function bearerAuth(req){
  const raw=String(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
  if(!raw)return null;
  try{
    const data=verifySigned(raw);
    if(data.typ!=="access"||data.aud!==resource||!data.user?.id||!Array.isArray(data.guildIds)||!Array.isArray(data.scope))return null;
    return data;
  }catch{return null}
}
function requireScope(auth,scope){
  if(!auth?.scope?.includes(scope))throw new Error("Autorisation manquante: "+scope);
}
function requireGuild(auth,guildId){
  if(!auth.guildIds.includes(String(guildId)))throw new Error("Ce serveur lié n'est pas autorisé pour ce compte.");
}

async function initNativeDb(){
  if(!pool)throw new Error("DATABASE_URL manquant");
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_guilds(
    id UUID PRIMARY KEY,
    owner_user_id TEXT NOT NULL,
    source_discord_id TEXT,
    name TEXT NOT NULL,
    icon TEXT,
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    invite_code TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(owner_user_id,source_discord_id)
  )`);
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS server_description TEXT");
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS default_notifications TEXT NOT NULL DEFAULT 'mentions'");
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS show_boost_bar BOOLEAN NOT NULL DEFAULT TRUE");
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS founder_auto_boost BOOLEAN NOT NULL DEFAULT FALSE");
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS server_banner TEXT");
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS welcome_message BOOLEAN NOT NULL DEFAULT TRUE");
  await initCmdDiscovery(pool);
  await initCmdNativeAudit(pool);
  await initCmdNativeAutoMod(pool);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_members(
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    membership_role TEXT NOT NULL DEFAULT 'member',
    profile_display_name TEXT,
    profile_avatar_data_url TEXT,
    profile_bio TEXT,
    profile_status TEXT,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(guild_id,user_id)
  )`);
  await initCmdNativeRaidProtection(pool);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_channels(
    id UUID PRIMARY KEY,
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    source_channel_id TEXT,
    source_parent_id TEXT,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    topic TEXT,
    position INT NOT NULL DEFAULT 0,
    permission_overwrites JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(guild_id,source_channel_id)
  )`);
  await initCmdNativeVoiceConfig(pool);
  await initCmdNativeAfk(pool);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_roles(
    id UUID PRIMARY KEY,
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    source_role_id TEXT,
    name TEXT NOT NULL,
    color TEXT,
    permissions JSONB NOT NULL DEFAULT '{}'::jsonb,
    position INT NOT NULL DEFAULT 0,
    hoist BOOLEAN NOT NULL DEFAULT FALSE,
    mentionable BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(guild_id,source_role_id)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_member_roles(
    guild_id UUID NOT NULL,
    user_id TEXT NOT NULL,
    role_id UUID NOT NULL REFERENCES cmd_native_roles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(guild_id,user_id,role_id),
    FOREIGN KEY(guild_id,user_id) REFERENCES cmd_native_members(guild_id,user_id) ON DELETE CASCADE
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_native_member_roles_role_idx ON cmd_native_member_roles(guild_id,role_id)');
  await initCmdOnboarding(pool);
  await initCmdNativeRules(pool);
  await initNativeAnnouncementFollows(pool);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_channel_messages(
    id UUID PRIMARY KEY,
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    channel_id UUID NOT NULL REFERENCES cmd_native_channels(id) ON DELETE CASCADE,
    sender_user_id TEXT NOT NULL,
    body TEXT NOT NULL,
    reply_to UUID REFERENCES cmd_native_channel_messages(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    edited_at TIMESTAMPTZ
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_native_channel_messages_channel_created_idx ON cmd_native_channel_messages(channel_id,created_at DESC)');
  await pool.query("ALTER TABLE cmd_native_channel_messages ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::jsonb");
  await pool.query("ALTER TABLE cmd_native_channel_messages ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb");  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_global_profiles(
    user_id TEXT PRIMARY KEY,
    display_name TEXT,
    avatar_data_url TEXT,
    banner_data_url TEXT,
    bio TEXT,
    status TEXT,
    accent_color TEXT,
    theme TEXT NOT NULL DEFAULT 'purple',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_accounts(
    id UUID PRIMARY KEY,
    username TEXT NOT NULL,
    username_key TEXT NOT NULL UNIQUE,
    display_name TEXT,
    password_salt TEXT,
    password_hash TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_account_identities(
    account_id UUID NOT NULL REFERENCES cmd_accounts(id) ON DELETE CASCADE,
    provider TEXT NOT NULL,
    provider_user_id TEXT NOT NULL,
    profile JSONB NOT NULL DEFAULT '{}'::jsonb,
    guilds JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(provider,provider_user_id),
    UNIQUE(account_id,provider)
  )`);
  await pool.query('ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_banner_data_url TEXT');
  await pool.query('ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_accent_color TEXT');
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_theme TEXT NOT NULL DEFAULT 'purple'");
  await pool.query('ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_pronouns TEXT');
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_name_style TEXT NOT NULL DEFAULT 'prism'");
  await pool.query('ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_role_id TEXT');
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_badges JSONB NOT NULL DEFAULT '[]'::jsonb");
  await pool.query('ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS server_tag TEXT');
  await pool.query('ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS server_tag_icon TEXT');
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS server_tag_style TEXT NOT NULL DEFAULT 'prism'");
  await pool.query("ALTER TABLE cmd_native_roles ADD COLUMN IF NOT EXISTS visual_style TEXT NOT NULL DEFAULT 'solid'");
  await pool.query('ALTER TABLE cmd_native_roles ADD COLUMN IF NOT EXISTS gradient_start TEXT');
  await pool.query('ALTER TABLE cmd_native_roles ADD COLUMN IF NOT EXISTS gradient_end TEXT');
  await pool.query('ALTER TABLE cmd_native_roles ADD COLUMN IF NOT EXISTS role_icon TEXT');
  await pool.query('ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS pronouns TEXT');
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS name_style TEXT NOT NULL DEFAULT 'prism'");
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS badges JSONB NOT NULL DEFAULT '[]'::jsonb");
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS avatar_decoration TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS profile_effect TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS profile_frame TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS nameplate_style TEXT NOT NULL DEFAULT 'none'");
  await pool.query('ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS featured_tag_guild_id TEXT');
  await pool.query("ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS presence_mode TEXT NOT NULL DEFAULT 'online'");
  await pool.query('ALTER TABLE cmd_global_profiles ADD COLUMN IF NOT EXISTS status_expires_at TIMESTAMPTZ');
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS avatar_decoration TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_effect TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS profile_frame TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_native_members ADD COLUMN IF NOT EXISTS nameplate_style TEXT NOT NULL DEFAULT 'none'");
  await pool.query("ALTER TABLE cmd_native_guilds ADD COLUMN IF NOT EXISTS badge_pack TEXT NOT NULL DEFAULT 'star'");
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_premium_subscriptions(
    user_id TEXT PRIMARY KEY,
    provider TEXT NOT NULL DEFAULT 'paypal',
    provider_subscription_id TEXT UNIQUE,
    plan_id TEXT,
    status TEXT NOT NULL DEFAULT 'inactive',
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('ALTER TABLE cmd_premium_subscriptions ADD COLUMN IF NOT EXISTS current_period_end TIMESTAMPTZ');
  await pool.query('ALTER TABLE cmd_premium_subscriptions ADD COLUMN IF NOT EXISTS payment_reference TEXT');
  await pool.query('ALTER TABLE cmd_premium_subscriptions ADD COLUMN IF NOT EXISTS payment_note TEXT');

  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_server_boosts(
    id UUID PRIMARY KEY,
    user_id TEXT NOT NULL,
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_server_boosts_user_idx ON cmd_server_boosts(user_id,active)');
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_server_boosts_guild_idx ON cmd_server_boosts(guild_id,active)');
  await pool.query("CREATE TABLE IF NOT EXISTS cmd_server_boost_perks(guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,perk TEXT NOT NULL CHECK(perk IN('tag','roleStyles')),active BOOLEAN NOT NULL DEFAULT TRUE,updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(guild_id,perk))");
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_founder_app_tickets(
    token_hash TEXT PRIMARY KEY,
    app TEXT NOT NULL,
    discord_id TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    consumed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_founder_app_tickets_expires_idx ON cmd_founder_app_tickets(expires_at)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_payment_config(
    config_key TEXT PRIMARY KEY,
    config_value TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_discord_sync_jobs(
    id UUID PRIMARY KEY,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'queued',
    progress JSONB NOT NULL DEFAULT '{}'::jsonb,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_discord_sync_jobs_user_idx ON cmd_discord_sync_jobs(user_id,started_at DESC)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_premium_codes(
    id UUID PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    months INT NOT NULL CHECK(months BETWEEN 1 AND 3),
    max_uses INT NOT NULL DEFAULT 1 CHECK(max_uses >= 1),
    uses INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_premium_code_redemptions(
    code_id UUID NOT NULL REFERENCES cmd_premium_codes(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    redeemed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(code_id,user_id)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_premium_codes_active_idx ON cmd_premium_codes(active,created_at DESC)');

  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_user_preferences(
    user_id TEXT PRIMARY KEY,
    allow_dms BOOLEAN NOT NULL DEFAULT TRUE,
    allow_message_requests BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_dm_threads(
    id UUID PRIMARY KEY,
    user_low TEXT NOT NULL,
    user_high TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_low,user_high)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_dm_messages(
    id UUID PRIMARY KEY,
    thread_id UUID NOT NULL REFERENCES cmd_dm_threads(id) ON DELETE CASCADE,
    sender_user_id TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    read_at TIMESTAMPTZ
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_dm_messages_thread_created_idx ON cmd_dm_messages(thread_id,created_at)');

  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_group_dms(
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    owner_user_id TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_group_dm_members(
    group_id UUID NOT NULL REFERENCES cmd_group_dms(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(group_id,user_id)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_group_dm_messages(
    id UUID PRIMARY KEY,
    group_id UUID NOT NULL REFERENCES cmd_group_dms(id) ON DELETE CASCADE,
    sender_user_id TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_group_dm_messages_idx ON cmd_group_dm_messages(group_id,created_at)');
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_group_dm_members_user_idx ON cmd_group_dm_members(user_id)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_call_presence(
    room_key TEXT NOT NULL,
    peer_id UUID NOT NULL,
    user_id TEXT NOT NULL,
    display_name TEXT NOT NULL,
    video_on BOOLEAN NOT NULL DEFAULT FALSE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(room_key,peer_id)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_call_presence_seen_idx ON cmd_call_presence(last_seen)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_call_signals(
    id BIGSERIAL PRIMARY KEY,
    room_key TEXT NOT NULL,
    from_peer UUID NOT NULL,
    to_peer UUID NOT NULL,
    signal_type TEXT NOT NULL CHECK(signal_type IN ('offer','answer','ice')),
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_call_signals_to_idx ON cmd_call_signals(room_key,to_peer,id)');

  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_friend_requests(
    id UUID PRIMARY KEY,
    requester_user_id TEXT NOT NULL,
    target_user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(requester_user_id,target_user_id)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_friend_requests_target_status_idx ON cmd_friend_requests(target_user_id,status,created_at DESC)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_friendships(
    user_low TEXT NOT NULL,
    user_high TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_low,user_high)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_channel_reads(
    user_id TEXT NOT NULL,
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    channel_id UUID NOT NULL REFERENCES cmd_native_channels(id) ON DELETE CASCADE,
    last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,channel_id)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_native_channel_reads_user_guild_idx ON cmd_native_channel_reads(user_id,guild_id)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_events(
    id UUID PRIMARY KEY, guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    creator_user_id TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
    starts_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
  await pool.query("CREATE INDEX IF NOT EXISTS cmd_native_events_guild_idx ON cmd_native_events(guild_id,starts_at)");
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_native_notification_prefs(
    guild_id UUID NOT NULL REFERENCES cmd_native_guilds(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL, mode TEXT NOT NULL DEFAULT 'mentions',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(guild_id,user_id))`);

  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_shop_installs(
    user_id TEXT NOT NULL,
    item_type TEXT NOT NULL,
    item_key TEXT NOT NULL,
    installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,item_type,item_key)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_shop_unlocks(
    user_id TEXT NOT NULL,
    item_type TEXT NOT NULL,
    item_key TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'diamonds',
    unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,item_type,item_key)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_diamond_favorites(
    user_id TEXT NOT NULL,
    item_type TEXT NOT NULL,
    item_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,item_type,item_key)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_diamond_wallets(
    user_id TEXT PRIMARY KEY,
    balance BIGINT NOT NULL DEFAULT 0 CHECK(balance >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_diamond_ledger(
    id UUID PRIMARY KEY,
    user_id TEXT NOT NULL,
    amount BIGINT NOT NULL,
    reason TEXT NOT NULL,
    ref_type TEXT,
    ref_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_diamond_ledger_user_idx ON cmd_diamond_ledger(user_id,created_at DESC)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_reward_offers(
    id UUID PRIMARY KEY,
    kind TEXT NOT NULL CHECK(kind IN ('video','game')),
    title TEXT NOT NULL,
    description TEXT,
    reward_diamonds INT NOT NULL CHECK(reward_diamonds > 0),
    min_seconds INT NOT NULL CHECK(min_seconds >= 10),
    launch_url TEXT,
    provider TEXT NOT NULL DEFAULT 'cmd',
    repeatable BOOLEAN NOT NULL DEFAULT TRUE,
    cooldown_seconds INT NOT NULL DEFAULT 0,
    max_claims_per_user INT,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_reward_sessions(
    id UUID PRIMARY KEY,
    offer_id UUID NOT NULL REFERENCES cmd_reward_offers(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'started',
    watched_seconds INT NOT NULL DEFAULT 0,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    claimed_at TIMESTAMPTZ
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_reward_sessions_user_offer_idx ON cmd_reward_sessions(user_id,offer_id,started_at DESC)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_reward_human_challenges(
    id UUID PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES cmd_reward_sessions(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    challenge_text TEXT NOT NULL,
    answer_hash TEXT NOT NULL,
    attempts INT NOT NULL DEFAULT 0,
    solved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_reward_human_challenges_session_idx ON cmd_reward_human_challenges(session_id,user_id,created_at DESC)');


  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_server_folders(
    id UUID PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#5865F2',
    position INT NOT NULL DEFAULT 0,
    collapsed BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_server_folders_user_pos_idx ON cmd_server_folders(user_id,position)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_server_folder_items(
    folder_id UUID NOT NULL REFERENCES cmd_server_folders(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    server_key TEXT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    PRIMARY KEY(folder_id,server_key),
    UNIQUE(user_id,server_key)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_server_folder_items_user_idx ON cmd_server_folder_items(user_id,position)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_server_layout(
    user_id TEXT NOT NULL,
    item_key TEXT NOT NULL,
    position INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,item_key)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_server_layout_user_pos_idx ON cmd_server_layout(user_id,position)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_discord_mirror_jobs(
    id UUID PRIMARY KEY,
    user_id TEXT NOT NULL,
    auth_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'queued',
    progress JSONB NOT NULL DEFAULT '{}'::jsonb,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    error TEXT,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_discord_mirror_jobs_user_idx ON cmd_discord_mirror_jobs(user_id,started_at DESC)');
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_discord_mirror_profile(
    user_id TEXT PRIMARY KEY,
    discord_user_id TEXT,
    profile JSONB NOT NULL DEFAULT '{}'::jsonb,
    guilds JSONB NOT NULL DEFAULT '[]'::jsonb,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_discord_mirror_guilds(
    user_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    bot TEXT,
    snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,guild_id)
  )`);
  await pool.query(`CREATE TABLE IF NOT EXISTS cmd_discord_mirror_messages(
    user_id TEXT NOT NULL,
    guild_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    message_id TEXT NOT NULL,
    message_timestamp TIMESTAMPTZ,
    data JSONB NOT NULL DEFAULT '{}'::jsonb,
    synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY(user_id,message_id)
  )`);
  await pool.query('CREATE INDEX IF NOT EXISTS cmd_discord_mirror_messages_channel_idx ON cmd_discord_mirror_messages(user_id,guild_id,channel_id,message_timestamp)');
  await initConnections(pool);

}
function authGuildMeta(auth,id){
  return (Array.isArray(auth.guilds)?auth.guilds:[]).find(g=>String(g.id)===String(id))||{id:String(id),name:String(id),icon:null};
}
function safeText(v,max=100){return String(v??"").trim().slice(0,max)}
function normalizeUsername(v){
  const raw=String(v||"").trim();
  if(!/^[A-Za-z0-9._-]{3,32}$/.test(raw))throw new Error("Identifiant : 3 à 32 caractères, lettres, chiffres, point, tiret ou underscore.");
  return {username:raw,key:raw.toLowerCase()};
}
function passwordParts(password,saltHex){
  const p=String(password||"");
  if(p.length<6||p.length>128)throw new Error("Le mot de passe doit contenir entre 6 et 128 caractères.");
  const salt=saltHex?Buffer.from(saltHex,"hex"):crypto.randomBytes(16);
  const hash=crypto.scryptSync(p,salt,64);
  return {salt:salt.toString("hex"),hash:hash.toString("hex")};
}
function passwordMatches(password,saltHex,hashHex){
  try{
    const got=passwordParts(password,saltHex).hash;
    const a=Buffer.from(got,"hex"),b=Buffer.from(String(hashHex||""),"hex");
    return a.length===b.length&&crypto.timingSafeEqual(a,b);
  }catch{return false}
}
function sessionPayload(authData){
  return signPayload({typ:"dashboard_session",exp:Date.now()+10*365*24*3600*1000,user:authData.user,guildIds:authData.guildIds||[],guilds:authData.guilds||[]});
}
async function accountById(id){
  const r=await pool.query('SELECT * FROM cmd_accounts WHERE id=$1 LIMIT 1',[String(id)]);
  return r.rows[0]||null;
}
async function discordIdentityForAccount(accountId){
  const r=await pool.query("SELECT * FROM cmd_account_identities WHERE account_id=$1 AND provider='discord' LIMIT 1",[String(accountId)]);
  return r.rows[0]||null;
}
function authFromAccount(account,identity){
  const profile=identity?.profile&&typeof identity.profile==="object"?identity.profile:{};
  const guilds=Array.isArray(identity?.guilds)?identity.guilds:[];
  return {
    user:{
      id:String(account.id),
      name:String(account.username||profile.name||"CMD"),
      displayName:String(account.display_name||profile.displayName||account.username||"CMD"),
      avatar:profile.avatar||null,
      banner:profile.banner||null,
      accentColor:profile.accentColor??null,
      discordId:identity?.provider_user_id?String(identity.provider_user_id):null,
      avatarDecorationData:profile.avatarDecorationData||null,
      collectibles:profile.collectibles||null,
      primaryGuild:profile.primaryGuild||null
    },
    guildIds:[...new Set(guilds.map(g=>String(g.id||"")).filter(id=>/^\d{15,22}$/.test(id)))],
    guilds:guilds.map(g=>({id:String(g.id||""),name:String(g.name||g.id||"Discord").slice(0,100),icon:g.icon?String(g.icon).slice(0,300):null,owner:Boolean(g.owner),permissions:String(g.permissions||"0")})).filter(g=>/^\d{15,22}$/.test(g.id)).slice(0,100)
  };
}
async function migrateLegacyDiscordUser(discordId,accountId){
  const oldId=String(discordId),newId=String(accountId);
  if(oldId===newId)return;
  await pool.query(`INSERT INTO cmd_native_members(guild_id,user_id,membership_role,profile_display_name,profile_avatar_data_url,profile_banner_data_url,profile_bio,profile_status,profile_accent_color,profile_theme,joined_at)
    SELECT guild_id,$2,membership_role,profile_display_name,profile_avatar_data_url,profile_banner_data_url,profile_bio,profile_status,profile_accent_color,profile_theme,joined_at
    FROM cmd_native_members WHERE user_id=$1 ON CONFLICT(guild_id,user_id) DO NOTHING`,[oldId,newId]);
  await pool.query('DELETE FROM cmd_native_members WHERE user_id=$1',[oldId]);
  await pool.query(`INSERT INTO cmd_global_profiles(user_id,display_name,avatar_data_url,banner_data_url,bio,status,accent_color,theme,updated_at)
    SELECT $2,display_name,avatar_data_url,banner_data_url,bio,status,accent_color,theme,updated_at FROM cmd_global_profiles WHERE user_id=$1
    ON CONFLICT(user_id) DO NOTHING`,[oldId,newId]);
  await pool.query('DELETE FROM cmd_global_profiles WHERE user_id=$1',[oldId]);
  try{await pool.query('UPDATE cmd_native_guilds SET owner_user_id=$2 WHERE owner_user_id=$1',[oldId,newId])}catch{}
}
async function resolveDiscordAccount(identity,linkAccountId=null){
  const did=String(identity.user.id);
  const found=await pool.query("SELECT account_id FROM cmd_account_identities WHERE provider='discord' AND provider_user_id=$1 LIMIT 1",[did]);
  let accountId=found.rows[0]?.account_id||null;
  if(linkAccountId){
    if(accountId&&String(accountId)!==String(linkAccountId))throw new Error("Ce compte Discord est déjà lié à un autre compte CMD Sphere.");
    accountId=String(linkAccountId);
  }
  if(!accountId){
    accountId=crypto.randomUUID();
    const base=("discord_"+did.slice(-8)).toLowerCase();
    let username=base,key=base,n=0;
    while(true){
      const exists=await pool.query('SELECT 1 FROM cmd_accounts WHERE username_key=$1 LIMIT 1',[key]);
      if(!exists.rows[0])break;
      n++;username=base+"_"+n;key=username;
    }
    await pool.query('INSERT INTO cmd_accounts(id,username,username_key,display_name) VALUES($1,$2,$3,$4)',[accountId,username,key,safeText(identity.user.displayName||identity.user.name,80)]);
  }
  const account=await accountById(accountId);
  if(!account)throw new Error("Compte CMD Sphere introuvable.");
  const profile={
    name:identity.user.name,
    displayName:identity.user.displayName,
    avatar:identity.user.avatar,
    banner:identity.user.banner,
    accentColor:identity.user.accentColor,
    avatarDecorationData:identity.user.avatarDecorationData||null,
    collectibles:identity.user.collectibles||null,
    primaryGuild:identity.user.primaryGuild||null
  };
  await pool.query(`INSERT INTO cmd_account_identities(account_id,provider,provider_user_id,profile,guilds)
    VALUES($1,'discord',$2,$3::jsonb,$4::jsonb)
    ON CONFLICT(provider,provider_user_id) DO UPDATE SET account_id=EXCLUDED.account_id,profile=EXCLUDED.profile,guilds=EXCLUDED.guilds,updated_at=NOW()`,
    [String(accountId),did,JSON.stringify(profile),JSON.stringify(identity.guilds||[])]);
  await migrateLegacyDiscordUser(did,accountId);
  const authData=authFromAccount(account,{provider_user_id:did,profile,guilds:identity.guilds||[]});
  // La synchronisation est lancée explicitement par le tableau de bord après la liaison OAuth.
  return authData;
}
async function createNativeAccount(input){
  const {username,key}=normalizeUsername(input.username);
  const displayName=safeText(input.displayName||username,80)||username;
  const pw=passwordParts(input.password);
  const id=crypto.randomUUID();
  try{
    await pool.query('INSERT INTO cmd_accounts(id,username,username_key,display_name,password_salt,password_hash,email,email_verified) VALUES($1,$2,$3,$4,$5,$6,$7,FALSE)',[id,username,key,displayName,pw.salt,pw.hash,input.email?normalizeEmail(input.email):null]);
  }catch(e){
    if(String(e.code)==="23505")throw new Error("Cet identifiant est déjà utilisé.");
    throw e;
  }
  return authFromAccount(await accountById(id),null);
}
async function loginNativeAccount(input){
  const {key}=normalizeUsername(input.username);
  const r=await pool.query('SELECT * FROM cmd_accounts WHERE username_key=$1 LIMIT 1',[key]);
  const account=r.rows[0];
  if(!account||!account.password_hash||!passwordMatches(input.password,account.password_salt,account.password_hash))throw new Error("Identifiant ou mot de passe incorrect.");
  if(account.email&&!account.email_verified)throw new Error("Adresse e-mail non vérifiée. Consulte tes e-mails ou demande un nouveau lien.");
  const identity=await discordIdentityForAccount(account.id);
  return authFromAccount(account,identity);
}

function safeImageData(v,maxChars,label){
  v=String(v||"");
  if(!v)return null;
  if(!/^data:image\/(png|jpeg|webp|gif);base64,/i.test(v))throw new Error("Format d'image non pris en charge.");
  if(v.length>maxChars)throw new Error(label+" trop lourde après compression.");
  return v;
}
function safeAvatar(v){return safeImageData(v,2800000,"Avatar")}
function safeBanner(v){return safeImageData(v,7000000,"Bannière")}
const FREE_BADGES={
  dayz:{icon:"☣️",label:"DAYZ"},ark:{icon:"🦖",label:"ARK"},gaming:{icon:"🎮",label:"Gaming"},
  creator:{icon:"🎨",label:"Créateur"},helper:{icon:"🛟",label:"Helper"},event:{icon:"🎉",label:"Événement"},
  pve:{icon:"🛡️",label:"PVE"},pvp:{icon:"⚔️",label:"PVP"},viking:{icon:"🪓",label:"Viking"},star:{icon:"★",label:"Star"}
};
function normalizeBadges(v){
  const arr=Array.isArray(v)?v:String(v||"").split(",");
  return [...new Set(arr.map(x=>String(x||"").trim()).filter(x=>FREE_BADGES[x]))].slice(0,10);
}
function normalizeDecoration(v){v=String(v||"none");return ["none","crown","viking","diamond","radioactive","dino","skull","stars","colosseum","crystal","fire","halo","flowers","neon"].includes(v)||Boolean(CMD_ART_AVATARS[v])?v:"none"}
function normalizeEffect(v){v=String(v||"none");return ["none","stars","pulse","aurora","sparkle","zombie","ghostship","purplelightning","moonmist","shadow","apocalypse"].includes(v)?v:"none"}
function normalizeFrame(v){v=String(v||"none");return ["none","amethyst","cyanfire","pinkfire","solar","floral","royal","sunflower","pearls","darkvine","moonstars","frost","leopard","flame"].includes(v)||Boolean(CMD_ART_FRAMES[v])?v:"none"}
function normalizeNameplate(v){v=String(v||"none");return ["none","urban","nebula","emerald","moon","heart","leopard","cosmic","flowers","midnight","halloween","aurora"].includes(v)?v:"none"}
function decorationEmoji(v){return ({crown:"👑",viking:"🪓",diamond:"★",radioactive:"☢️",dino:"🦖",skull:"💀",stars:"✨",colosseum:"🏛️",crystal:"💠",fire:"🔥",halo:"🌟",flowers:"🌸",neon:"⚡"})[v]||""}
const NAMEPLATES={none:{label:"Aucune",icon:"⊘"},urban:{label:"Paysage urbain",icon:"🌆"},nebula:{label:"Nébuleuse",icon:"🌌"},emerald:{label:"Émeraude",icon:"💚"},moon:{label:"Clair de lune",icon:"🌙"},heart:{label:"Cœur noir",icon:"🖤"},leopard:{label:"Léopard",icon:"🐆"},cosmic:{label:"Cristaux cosmiques",icon:"✨"},flowers:{label:"Fleurs",icon:"🌼"},midnight:{label:"Minuit",icon:"🌃"},halloween:{label:"Halloween",icon:"🎃"},aurora:{label:"Aurore",icon:"🌈"}};
const PROFILE_FRAMES={none:{label:"Aucun",icon:"⊘"},amethyst:{label:"Cristaux (améthyste)",icon:"💜"},cyanfire:{label:"Flammes cyan",icon:"🩵"},pinkfire:{label:"Flammes roses",icon:"🩷"},solar:{label:"Solaire",icon:"☀️"},floral:{label:"Fleurs",icon:"🌸"},royal:{label:"Royal",icon:"👑"},sunflower:{label:"Tournesols",icon:"🌻"},pearls:{label:"Perles",icon:"🫧"},darkvine:{label:"Lianes sombres",icon:"🌿"},moonstars:{label:"Lune & étoiles",icon:"🌙"},frost:{label:"Givre",icon:"❄️"},leopard:{label:"Léopard",icon:"🐆"},flame:{label:"Flammes",icon:"🔥"},...CMD_ART_FRAMES};
const PROFILE_EFFECTS={none:{label:"Aucun",icon:"⊘"},zombie:{label:"Apocalypse des zombies",icon:"🧟"},ghostship:{label:"Navire fantôme",icon:"🏴‍☠️"},purplelightning:{label:"Foudre violette",icon:"⚡"},moonmist:{label:"Brume lunaire",icon:"🌙"},shadow:{label:"Ombres",icon:"🌑"},apocalypse:{label:"Apocalypse",icon:"☣️"},stars:{label:"Étoiles",icon:"✨"},pulse:{label:"Pulsation",icon:"💫"},aurora:{label:"Aurore",icon:"🌈"},sparkle:{label:"Étincelle",icon:"★"}};
function badgeHtml(id,label,icon,klass=""){return '<span class="profileBadge '+klass+'" title="'+escHtml(label)+'">'+icon+'<b>'+escHtml(label)+'</b></span>'}
async function getGlobalProfile(auth){
  const r=await pool.query('SELECT * FROM cmd_global_profiles WHERE user_id=$1 LIMIT 1',[String(auth.user.id)]);
  const saved=r.rows[0]||{};
  return {
    userId:String(auth.user.id),
    username:String(auth.user.name||"Discord"),
    displayName:saved.display_name||auth.user.displayName||auth.user.name||"Discord",
    avatar:saved.avatar_data_url||auth.user.avatar||null,
    banner:saved.banner_data_url||auth.user.banner||null,
    bio:saved.bio||"",
    status:saved.status_expires_at&&new Date(saved.status_expires_at).getTime()<Date.now()?"":(saved.status||""),
    presenceMode:["online","idle","dnd","invisible"].includes(saved.presence_mode)?saved.presence_mode:"online",
    statusExpiresAt:saved.status_expires_at||null,
    accentColor:saved.accent_color||((auth.user.accentColor!=null)?("#"+Number(auth.user.accentColor).toString(16).padStart(6,"0")):"#9b4dff"),
    theme:saved.theme||"purple",
    pronouns:saved.pronouns||"",
    nameStyle:saved.name_style||"prism",
    badges:normalizeBadges(saved.badges||[]),
    avatarDecoration:normalizeDecoration(saved.avatar_decoration),
    profileEffect:normalizeEffect(saved.profile_effect),
    profileFrame:normalizeFrame(saved.profile_frame),
    nameplateStyle:normalizeNameplate(saved.nameplate_style),
    featuredTagGuildId:String(saved.featured_tag_guild_id||"")
  };
}
async function updateProfilePresence(auth,input){
  const mode=String(input.mode||"online");
  if(!["online","idle","dnd","invisible"].includes(mode))throw new Error("Statut de présence non reconnu.");
  const status=String(input.customStatus??"").trim().slice(0,180);
  const expiry=String(input.expires||"never"),allowed={hour:3600000,day:86400000,week:604800000,never:0};
  if(!Object.prototype.hasOwnProperty.call(allowed,expiry))throw new Error("Durée non reconnue.");
  const until=status&&allowed[expiry]?new Date(Date.now()+allowed[expiry]):null;
  await pool.query("INSERT INTO cmd_global_profiles(user_id,presence_mode,status,status_expires_at) VALUES($1,$2,$3,$4) ON CONFLICT(user_id) DO UPDATE SET presence_mode=$2,status=$3,status_expires_at=$4,updated_at=NOW()",[String(auth.user.id),mode,status,until]);
  return getGlobalProfile(auth);
}
async function removeProfileMedia(auth,input){
  const what=String(input.what||"");if(!["avatar","banner"].includes(what))throw new Error("Image inconnue.");
  const col=what==="avatar"?"avatar_data_url":"banner_data_url";
  const guildId=String(input.guildId||"");
  if(guildId){
    await requireNativeMember(auth,guildId);
    const field=what==="avatar"?"profile_avatar_data_url":"profile_banner_data_url";
    await pool.query("UPDATE cmd_native_members SET "+field+"=NULL WHERE guild_id=$1 AND user_id=$2",[guildId,String(auth.user.id)]);
  }else{
    await pool.query("INSERT INTO cmd_global_profiles(user_id) VALUES($1) ON CONFLICT(user_id) DO NOTHING",[String(auth.user.id)]);
    await pool.query("UPDATE cmd_global_profiles SET "+col+"=NULL,updated_at=NOW() WHERE user_id=$1",[String(auth.user.id)]);
  }
  return {ok:true};
}
async function updateGlobalProfile(auth,input){
  const previous=await getGlobalProfile(auth);
  const displayName=safeText(input.displayName||previous.displayName||auth.user.displayName||auth.user.name,80);
  const bio=safeText(input.bio??previous.bio,500),status=safeText(input.status??previous.status,80),pronouns=safeText(input.pronouns??previous.pronouns,60);
  const avatar=input.avatarDataUrl?safeAvatar(input.avatarDataUrl):(input.avatarUrl?safeText(input.avatarUrl,500):null);
  const banner=input.bannerDataUrl?safeBanner(input.bannerDataUrl):(input.bannerUrl?safeText(input.bannerUrl,500):null);
  const accentColor=/^#[0-9A-Fa-f]{6}$/.test(String(input.accentColor??previous.accentColor))?String(input.accentColor??previous.accentColor):"#9b4dff";
  const theme=["purple","midnight","dark","blue"].includes(String(input.theme??previous.theme))?String(input.theme??previous.theme):"purple";
  const nameStyle=["plain","journal","prism","glow","gradient","neon","cartoon","pop","gelatine"].includes(String(input.nameStyle??previous.nameStyle))?String(input.nameStyle??previous.nameStyle):"prism";
  const badges=normalizeBadges(input.badges??previous.badges),avatarDecoration=normalizeDecoration(input.avatarDecoration??previous.avatarDecoration),profileEffect=normalizeEffect(input.profileEffect??previous.profileEffect),profileFrame=normalizeFrame(input.profileFrame??previous.profileFrame),nameplateStyle=normalizeNameplate(input.nameplateStyle??previous.nameplateStyle);
  if(CMD_ART_FRAMES[profileFrame]||CMD_ART_AVATARS[avatarDecoration]){const premium=await getPremiumState(auth),unlocks=premium.active?null:await getDiamondUnlocks(auth);if(!premium.active&&((CMD_ART_FRAMES[profileFrame]&&!unlocks.has("frame:"+profileFrame))||(CMD_ART_AVATARS[avatarDecoration]&&!unlocks.has("decoration:"+avatarDecoration))))throw new Error("Cette décoration nécessite Premium ou un achat avec des diamants.");}
  const featuredTagGuildId=safeText(input.featuredTagGuildId??previous.featuredTagGuildId,80)||null;
  await pool.query(`INSERT INTO cmd_global_profiles(user_id,display_name,avatar_data_url,banner_data_url,bio,status,accent_color,theme,pronouns,name_style,badges,avatar_decoration,profile_effect,profile_frame,nameplate_style,featured_tag_guild_id)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16)
    ON CONFLICT(user_id) DO UPDATE SET display_name=EXCLUDED.display_name,avatar_data_url=COALESCE(EXCLUDED.avatar_data_url,cmd_global_profiles.avatar_data_url),banner_data_url=COALESCE(EXCLUDED.banner_data_url,cmd_global_profiles.banner_data_url),bio=EXCLUDED.bio,status=EXCLUDED.status,status_expires_at=CASE WHEN EXCLUDED.status IS DISTINCT FROM cmd_global_profiles.status THEN NULL ELSE cmd_global_profiles.status_expires_at END,accent_color=EXCLUDED.accent_color,theme=EXCLUDED.theme,pronouns=EXCLUDED.pronouns,name_style=EXCLUDED.name_style,badges=EXCLUDED.badges,avatar_decoration=EXCLUDED.avatar_decoration,profile_effect=EXCLUDED.profile_effect,profile_frame=EXCLUDED.profile_frame,nameplate_style=EXCLUDED.nameplate_style,featured_tag_guild_id=EXCLUDED.featured_tag_guild_id,updated_at=NOW()`,
    [String(auth.user.id),displayName,avatar,banner,bio,status,accentColor,theme,pronouns,nameStyle,JSON.stringify(badges),avatarDecoration,profileEffect,profileFrame,nameplateStyle,featuredTagGuildId]);
  return getGlobalProfile(auth);
}
function escHtml(v){return String(v??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]))}

async function getProfileExperience(auth,selectedGuildId){
  const guilds=await listNativeGuilds(auth);
  let selected=null,detail=null;
  if(selectedGuildId){
    selected=guilds.find(g=>String(g.id)===String(selectedGuildId))||null;
  }
  if(selected){
    detail=await nativeGuildDetail(auth,selected.id);
    const roleId=String(detail.member?.profile_role_id||"");
    detail.displayRole=(detail.roles||[]).find(r=>String(r.id)===roleId||String(r.source_role_id||"")===roleId)||null;
  }
  return {guilds,selected,detail};
}
function automaticBadges(auth,profile,d){
  const out=[{id:"cmd",icon:"🔷",label:"CMD Sphere"}];
  if(auth.user?.discordId)out.push({id:"linked",icon:"✅",label:"Discord lié"});
  if(profile.avatar&&profile.bio)out.push({id:"complete",icon:"🌟",label:"Profil complet"});
  const role=String(d?.member?.membership_role||"");
  if(role==="owner")out.push({id:"owner",icon:"👑",label:"Propriétaire"});
  else if(role==="admin")out.push({id:"admin",icon:"🛡️",label:"Administrateur"});
  if(d?.guild?.server_tag)out.push({id:"tag",icon:String(d.guild.server_tag_icon||"✦"),label:String(d.guild.server_tag)});
  return out;
}

function profilePage(auth,profile,experience={guilds:[],selected:null,detail:null}){
  const guilds=experience.guilds||[],d=experience.detail||null,g=d?.guild||null,m=d?.member||null;
  const selectedId=g?String(g.id):"",serverMode=Boolean(g);
  const accent=escHtml((serverMode&&m?.profile_accent_color)||profile.accentColor||"#5865f2");
  const avatar=escHtml((serverMode&&m?.profile_avatar_data_url)||profile.avatar||"/app-icon.webp?v=5");
  const banner=(serverMode&&m?.profile_banner_data_url)||profile.banner||"";
  const displayName=escHtml((serverMode&&m?.profile_display_name)||profile.displayName||profile.username||"CMD");
  const handle=escHtml(profile.username||"");
  const bio=escHtml((serverMode&&m?.profile_bio)||profile.bio||"");
  const status=escHtml((serverMode&&m?.profile_status)||profile.status||"");
  const pronouns=escHtml((serverMode&&m?.profile_pronouns)||profile.pronouns||"");
  const nameStyle=escHtml((serverMode&&m?.profile_name_style)||profile.nameStyle||"prism");
  const selectedBadges=normalizeBadges(serverMode?m?.profile_badges:profile.badges);
  const decoration=normalizeDecoration(serverMode?m?.avatar_decoration:profile.avatarDecoration);
  const effect=normalizeEffect(serverMode?m?.profile_effect:profile.profileEffect);
  const frame=normalizeFrame(serverMode?m?.profile_frame:profile.profileFrame);
  const nameplate=normalizeNameplate(serverMode?m?.nameplate_style:profile.nameplateStyle);
  const deco=decorationEmoji(decoration);
  const presenceMode=["online","idle","dnd","invisible"].includes(String(profile.presenceMode||""))?String(profile.presenceMode):"online";
  const presenceLabel={online:"En ligne",idle:"Inactif",dnd:"Ne pas déranger",invisible:"Invisible"}[presenceMode];
  const featuredGuild=serverMode?g:(guilds.find(x=>String(x.id)===String(profile.featuredTagGuildId||""))||null);
  const tag=featuredGuild?escHtml(featuredGuild.server_tag||""):"",tagIcon=featuredGuild?escHtml(featuredGuild.server_tag_icon||"✦"):"",tagStyle=featuredGuild?String(featuredGuild.server_tag_style||"prism"):"plain";
  const role=d?.displayRole||null,roleName=role?escHtml(role.name):"";
  const roleBase=role&&/^#?[0-9A-Fa-f]{6}$/.test(String(role.color||""))?(String(role.color).startsWith("#")?String(role.color):"#"+String(role.color)):"#8b5cf6";
  const roleStart=role&&/^#[0-9A-Fa-f]{6}$/.test(String(role.gradient_start||""))?String(role.gradient_start):roleBase;
  const roleEnd=role&&/^#[0-9A-Fa-f]{6}$/.test(String(role.gradient_end||""))?String(role.gradient_end):"#ec4899";
  const roleStyle=String(role?.visual_style||"solid"),roleIcon=escHtml(role?.role_icon||"");
  const bg=banner?("background-image:linear-gradient(180deg,rgba(18,18,22,.04),rgba(35,16,45,.25)),url('"+escHtml(banner)+"')"):"background:linear-gradient(135deg,#382044,#6a2b78 55%,#25142c)";
  const guildOptions=guilds.map(x=>'<option value="'+escHtml(x.id)+'" '+(String(x.id)===selectedId?'selected':'')+'>'+escHtml(x.name)+'</option>').join("");
  const roleOptions=(d?.roles||[]).map(r=>'<option value="'+escHtml(r.id)+'" '+(String(m?.profile_role_id||"")===String(r.id)||String(m?.profile_role_id||"")===String(r.source_role_id||"")?'selected':'')+'>'+escHtml(r.name)+'</option>').join("");
  const styleRoleOptions=(d?.roles||[]).map(r=>'<option value="'+escHtml(r.id)+'">'+escHtml(r.name)+'</option>').join("");
  const autoBadges=automaticBadges(auth,profile,d);
  const badgeBar=autoBadges.map(b=>badgeHtml(b.id,b.label,b.icon,"auto")).join("")+selectedBadges.map(id=>{const b=FREE_BADGES[id];return badgeHtml(id,b.label,b.icon,"free")}).join("");
  const badgeChoices=Object.entries(FREE_BADGES).map(([id,b])=>'<label class="badgeChoice"><input type="checkbox" data-badge value="'+id+'" '+(selectedBadges.includes(id)?"checked":"")+'><span>'+b.icon+' '+escHtml(b.label)+'</span></label>').join("");
  const connections=profile.socialLinks||{},connHtml=profileConnectionsHtml(connections);
  const isAdmin=serverMode&&["owner","admin"].includes(String(m?.membership_role||""));
  const isOwner=serverMode&&String(m?.membership_role||"")==="owner";
  const tagGuildRows=guilds.map(x=>'<button type="button" class="pickRow tagPick '+(String(profile.featuredTagGuildId||"")===String(x.id)?"selected":"")+'" data-value="'+escHtml(x.id)+'"><span class="roundIcon">'+escHtml((x.icon?"◎":"◉"))+'</span><span class="pickMain"><b>'+escHtml(x.name)+'</b><small>'+(x.server_tag?escHtml((x.server_tag_icon||"✦")+" "+x.server_tag):"Aucun tag configuré")+'</small></span><span class="radio"></span></button>').join("");
  const nameplateTiles=Object.entries(NAMEPLATES).filter(([id])=>id==="none"||id===nameplate||realisticShopItem({type:"nameplate",key:id})).map(([id,o])=>'<button type="button" class="visualTile nameplateTile '+(nameplate===id?"selected":"")+'" data-value="'+id+'"><span class="tileArt nameplate-'+id+'"'+(realisticArtworkPath("nameplate",id)?' style="background-image:url('+realisticArtworkPath("nameplate",id)+');background-size:cover;background-position:center"':'')+'>'+ (id==="none"?o.icon:'')+'</span><b>'+escHtml(o.label)+'</b><em>GRATUIT</em></button>').join("");
  const frameTiles=Object.entries(PROFILE_FRAMES).filter(([id])=>id==="none"||id===frame||realisticShopItem({type:"frame",key:id})).map(([id,o])=>'<button type="button" class="visualTile frameTile '+(frame===id?"selected":"")+'" data-value="'+id+'"><span class="frameThumb frame-'+id+'">'+(id==="none"?'<span class="cmd-empty-art">⊘</span>':'<img class="cmd-frame-thumb" loading="lazy" src="/cmd-art/frame/'+id+'.svg?v=20261016photo1" alt="'+escHtml(o.label)+'"><i aria-hidden="true"></i>')+'</span><b>'+escHtml(o.label)+'</b><em>'+(CMD_ART_FRAMES[id]?"★ PREMIUM":"GRATUIT")+'</em></button>').join("");
  const effectTiles=Object.entries(PROFILE_EFFECTS).filter(([id])=>id==="none"||id===effect||realisticShopItem({type:"effect",key:id})).map(([id,o])=>'<button type="button" class="visualTile effectTile '+(effect===id?"selected":"")+'" data-value="'+id+'"><span class="tileArt effectThumb effect-'+id+' cmd-effect-preview" data-active="'+(effect===id)+'">'+(id==="none"?'<span class="cmd-empty-art">⊘</span>':'<img loading="lazy" decoding="async" src="/cmd-art/effect/'+id+'.svg?v=20261016photo1" alt="'+escHtml(o.label)+'">')+'</span><b>'+escHtml(o.label)+'</b><em>GRATUIT</em></button>').join("");
  const decoChoices=[["none","Aucune","⊘"],["colosseum","Avatar de colisée","🏛️"],["crystal","Cristaux","💠"],["fire","Flammes","🔥"],["halo","Halo","🌟"],["flowers","Fleurs","🌸"],["neon","Néon","⚡"],["viking","Viking","🪓"],["skull","Crâne","💀"],["radioactive","Radioactif","☢️"]].concat(Object.entries(CMD_ART_AVATARS).map(([id,v])=>[id,v.label,v.icon])).filter(([id])=>id==="none"||id===decoration||realisticShopItem({type:"decoration",key:id})).map(([id,l,ic])=>'<button type="button" class="visualTile decoTile '+(decoration===id?"selected":"")+'" data-value="'+id+'"><span class="avatarThumb deco-'+id+'">'+(id==="none"?'<span class="cmd-empty-art">⊘</span>':'<img class="cmd-avatar-thumb" loading="lazy" src="/cmd-art/avatar/'+id+'.svg?v=20261016photo1" alt="'+escHtml(l)+'">')+'</span><b>'+escHtml(l)+'</b><em>'+(CMD_ART_AVATARS[id]?"★ PREMIUM":"GRATUIT")+'</em></button>').join("");
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1e1f22"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/app-icon.webp?v=5"><title>Profil · CMD Sphere</title><script defer src="/cmd-shop-motion.js?v=20261016photo1"></script><link rel="stylesheet" href="/cmd-premium-art.css?v=20261016photo1"><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#111214;color:#f2f3f5;font-family:Inter,system-ui,-apple-system,Segoe UI,Arial}.page{max-width:760px;margin:auto;min-height:100vh;background:#1e1f22}.topbar{position:sticky;top:0;z-index:6;background:#1e1f22f5;border-bottom:1px solid #ffffff10;backdrop-filter:blur(16px)}.titleRow{height:72px;display:flex;align-items:center;padding:14px 22px;gap:14px}.closeX{font-size:34px;color:#fff;text-decoration:none;line-height:1}.title{font-size:25px;font-weight:900}.tabs{display:grid;grid-template-columns:1fr 1fr;padding:0 22px}.tab{display:block;text-align:center;padding:14px 8px;color:#b5bac1;text-decoration:none;font-weight:850;border-bottom:3px solid transparent}.tab.active{color:#c7cbff;border-color:#7383ff}.serverPick{padding:16px 22px;border-bottom:1px solid #ffffff0d;background:#232428}.serverPick select{width:100%;border:1px solid #ffffff16;background:#1c1d20;color:#fff;border-radius:12px;padding:13px;font:inherit;font-weight:750}.hero{position:relative;background:#2b2d31;overflow:hidden;border-radius:0}.hero.effect-zombie:after{content:"☣️  🧟  ☣️";position:absolute;inset:auto 20px 120px auto;font-size:34px;filter:drop-shadow(0 0 15px #7cff00);animation:floatFx 2.5s ease-in-out infinite}.hero.effect-ghostship:after{content:"🏴‍☠️";position:absolute;right:30px;top:80px;font-size:72px;filter:drop-shadow(0 0 18px #00ff99)}.hero.effect-purplelightning:after{content:"⚡";position:absolute;right:20px;top:88px;font-size:86px;color:#a855f7;filter:drop-shadow(0 0 20px #a855f7)}.hero.effect-moonmist:after{content:"🌙";position:absolute;right:25px;top:75px;font-size:70px;filter:drop-shadow(0 0 18px #d8b4fe)}.hero.effect-shadow:after{content:"🌑";position:absolute;right:26px;top:84px;font-size:72px}.hero.effect-apocalypse:after{content:"☣";position:absolute;right:25px;top:82px;font-size:80px;color:#84cc16;text-shadow:0 0 25px #84cc16}.hero.effect-stars:after{content:"✦  ·  ✧  ·  ✦";position:absolute;right:22px;top:88px;font-size:31px;opacity:.65;animation:floatFx 3s ease-in-out infinite}.hero.effect-pulse{animation:pulseFx 3s ease-in-out infinite}.hero.effect-aurora:after{content:"";position:absolute;inset:0;background:linear-gradient(120deg,#00e5ff22,#9b5cff2b,#ff4db822);background-size:200% 200%;animation:auroraFx 5s linear infinite;pointer-events:none}.hero.effect-sparkle:after{content:"✨";position:absolute;right:26px;top:105px;font-size:48px;filter:drop-shadow(0 0 10px #fff);animation:floatFx 2.2s ease-in-out infinite}@keyframes floatFx{50%{transform:translateY(-10px) rotate(6deg)}}@keyframes pulseFx{50%{filter:brightness(1.18)}}@keyframes auroraFx{50%{background-position:100% 50%}}.banner{height:245px;background-size:cover!important;background-position:center!important}.avatarWrap{height:82px;position:relative;background:'+accent+'}.avatar{position:absolute;left:28px;top:-70px;width:142px;height:142px;border-radius:50%;border:8px solid '+accent+';object-fit:cover;background:#111}.avatarDeco{position:absolute;left:121px;top:-69px;font-size:42px;filter:drop-shadow(0 4px 8px #0009);z-index:5;pointer-events:none}.avatarRing{position:absolute;left:20px;top:-78px;width:158px;height:158px;border-radius:50%;z-index:4;pointer-events:none;border:5px solid transparent;box-shadow:0 0 0 2px #ffffff0d}.avatarRing.deco-none{display:none}.avatarRing.deco-crystal{border-color:#67e8f9 #c084fc #818cf8 #22d3ee;box-shadow:0 0 18px #a855f7,0 0 34px #22d3ee55}.avatarRing.deco-fire{border-color:#fb7185 #f97316 #facc15 #ef4444;box-shadow:0 0 20px #f97316aa}.avatarRing.deco-halo{border-color:#fde68a;box-shadow:0 0 11px #fff7,0 0 24px #facc15aa}.avatarRing.deco-flowers{border-style:dashed;border-color:#f9a8d4 #fda4af #c4b5fd #f9a8d4;box-shadow:0 0 15px #f472b688}.avatarRing.deco-neon{border-color:#22d3ee #d946ef #22d3ee #d946ef;box-shadow:0 0 22px #d946efaa}.avatarRing.deco-viking{border-color:#a16207 #eab308 #92400e #f59e0b;box-shadow:0 0 10px #f59e0b88}.avatarRing.deco-skull{border-color:#d1d5db #4b5563 #d1d5db #4b5563;box-shadow:0 0 15px #fff5}.avatarRing.deco-radioactive{border-color:#a3e635 #22c55e #a3e635 #22c55e;box-shadow:0 0 20px #84cc16aa}.avatarRing.deco-colosseum{border-color:#d6b36a #8b6b34 #d6b36a #8b6b34;box-shadow:0 0 14px #d6b36a88}.statusDot{position:absolute;left:132px;top:35px;width:31px;height:31px;border-radius:50%;background:#23a55a;border:7px solid '+accent+'}.body{padding:18px 28px 28px;background:linear-gradient(180deg,'+accent+' 0,#30113b 48%,#201026 100%)}.profileFrame{position:absolute;inset:8px;border:5px solid transparent;border-radius:26px;pointer-events:none;z-index:3}.frame-amethyst{border-color:#c084fc;box-shadow:0 0 20px #a855f7,inset 0 0 18px #a855f755}.frame-cyanfire{border-color:#22d3ee;box-shadow:0 0 18px #06b6d4}.frame-pinkfire{border-color:#fb7185;box-shadow:0 0 18px #f43f5e}.frame-solar{border-color:#f59e0b;box-shadow:0 0 16px #fbbf24}.frame-floral{border-color:#f9a8d4;border-style:dotted}.frame-royal{border-color:#818cf8;box-shadow:inset 0 0 0 2px #fbbf24}.frame-sunflower{border-color:#facc15;border-style:dashed}.frame-pearls{border-color:#e9d5ff;box-shadow:0 0 14px #fff}.frame-darkvine{border-color:#355e3b;border-style:double}.frame-moonstars{border-color:#6366f1;box-shadow:0 0 15px #818cf8}.frame-frost{border-color:#bae6fd;box-shadow:0 0 16px #e0f2fe}.frame-leopard{border-color:#f59e0b;border-style:dotted}.frame-flame{border-color:#f97316;box-shadow:0 0 20px #ef4444}.nameLine{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.display{font-size:29px;font-weight:950;letter-spacing:-.02em}.name-prism{background:linear-gradient(90deg,#c7d2fe,#8b5cf6,#f472b6,#c7d2fe);background-size:250% auto;-webkit-background-clip:text;background-clip:text;color:transparent;animation:nameFlow 4s linear infinite}.name-journal{font-family:Georgia,serif;letter-spacing:.02em;text-shadow:0 2px 0 #0008}.name-glow{text-shadow:0 0 9px #fff7,0 0 18px '+accent+'}@keyframes nameFlow{to{background-position:250% center}}.tag,.roleTag{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;background:#ffffff18;font-weight:850}.tag-prism{background:linear-gradient(90deg,#5865f2,#a855f7,#ec4899,#5865f2);background-size:220% auto;animation:nameFlow 4s linear infinite;box-shadow:inset 0 0 0 1px #ffffff24}.tag-glow{background:#4c1d95;box-shadow:0 0 14px #a855f7aa,inset 0 0 0 1px #ffffff22}.roleTag.role-gradient,.roleTag.role-prism{background:linear-gradient(90deg,'+roleStart+','+roleEnd+')}.roleTag.role-glow{box-shadow:0 0 14px '+roleBase+'88,inset 3px 0 '+roleBase+'}.handle{margin-top:7px;color:#e5dfea}.badges{display:flex;gap:7px;flex-wrap:wrap;margin-top:13px}.profileBadge{display:inline-flex;align-items:center;gap:5px;padding:6px 8px;border-radius:9px;background:#17181b99;border:1px solid #ffffff14;font-size:13px}.profileBadge b{font-size:12px}.profileBadge.auto{border-color:#a5b4fc55}.profileBadge.free{border-color:#f0abfc44}.nameplate{margin-top:13px;border-radius:12px;padding:10px 13px;font-weight:850;position:relative;overflow:hidden;border:1px solid #ffffff18}.nameplate-none{display:none}.nameplate-urban{background:linear-gradient(90deg,#26104c,#8b1a98,#2b0b60)}.nameplate-nebula{background:radial-gradient(circle at 25% 40%,#a855f7,#312e81 45%,#09090b)}.nameplate-emerald{background:linear-gradient(120deg,#064e3b,#10b981,#052e16)}.nameplate-moon{background:linear-gradient(120deg,#0f172a,#1d4ed8,#111827)}.nameplate-heart{background:linear-gradient(120deg,#111,#3f3f46)}.nameplate-leopard{background:repeating-linear-gradient(45deg,#c87516 0 9px,#111 9px 15px)}.nameplate-cosmic{background:linear-gradient(90deg,#7c3aed,#ec4899,#2563eb)}.nameplate-flowers{background:linear-gradient(90deg,#14532d,#fde68a,#166534)}.nameplate-midnight{background:linear-gradient(90deg,#020617,#312e81,#0f172a)}.nameplate-halloween{background:linear-gradient(90deg,#451a03,#f97316,#1c1917)}.nameplate-aurora{background:linear-gradient(90deg,#14b8a6,#8b5cf6,#ec4899)}.section{margin:20px 22px}.card{background:#2b2d31;border-radius:18px;padding:18px;border:1px solid #ffffff0c}.card h3{margin:0 0 14px}.bio{white-space:pre-wrap;line-height:1.5}.roles{display:flex;gap:7px;flex-wrap:wrap}.roleChip{padding:6px 9px;border-radius:999px;background:#1e1f22;border:1px solid #ffffff1f}.editBtn{width:100%;border:0;border-radius:12px;padding:14px 16px;background:#5865f2;color:#fff;font-size:17px;font-weight:900}.perks{display:grid;grid-template-columns:1fr 1fr;gap:9px}.perk{background:#1e1f22;border:1px solid #ffffff0c;border-radius:13px;padding:13px}.perk b,.perk small{display:block}.perk small{color:#b5bac1;margin-top:4px}.freeFlag{display:inline-flex;margin-top:8px;color:#86efac;font-size:12px;font-weight:900}.modal,.picker{display:none;position:fixed;inset:0;background:#000b;z-index:30;align-items:flex-end;justify-content:center}.modal.on,.picker.on{display:flex}.sheet,.pickerSheet{width:min(760px,100%);max-height:92vh;overflow:auto;background:#232428;border-radius:24px 24px 0 0;padding:22px}.grab{width:48px;height:5px;background:#ffffff24;border-radius:9px;margin:-8px auto 20px}.sheet h2,.pickerSheet h2{text-align:center;margin:0 0 18px;font-size:27px}.sheet h3{margin:22px 0 8px}.sheet label{display:grid;gap:7px;margin:14px 0;font-weight:800}.sheet input,.sheet textarea,.sheet select{width:100%;background:#1e1f22;border:1px solid #ffffff18;color:#fff;border-radius:11px;padding:13px;font:inherit}.sheet textarea{min-height:95px}.row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.badgeGrid,.visualGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.badgeChoice{margin:0!important;display:block!important}.badgeChoice input{display:none}.badgeChoice span{display:block;padding:11px;border:1px solid #ffffff14;border-radius:11px;background:#1e1f22}.badgeChoice input:checked+span{border-color:#818cf8;background:#4f46e522}.save{width:100%;border:0;border-radius:12px;background:#5865f2;color:#fff;padding:15px;font-weight:900;font-size:17px}.cancel{width:100%;border:0;background:transparent;color:#ddd;padding:13px;font-weight:800}.serverAdmin{margin-top:14px;padding-top:14px;border-top:1px solid #ffffff12}.adminBtn{width:100%;border:1px solid #ffffff18;background:#1e1f22;color:#fff;border-radius:11px;padding:12px;font-weight:850}.pickButton{width:100%;display:flex;align-items:center;gap:12px;border:1px solid #ffffff18;background:#1e1f22;color:#fff;border-radius:12px;padding:12px;text-align:left}.pickButton .previewIcon{width:52px;height:52px;border-radius:10px;display:grid;place-items:center;background:#ffffff0c;font-size:26px}.pickButton strong,.pickButton small{display:block}.pickButton small{color:#b5bac1;margin-top:3px}.chev{margin-left:auto;font-size:28px;color:#b5bac1}.pickerHead{position:sticky;top:-22px;background:#232428;padding:10px 0 15px;z-index:3}.pickRow{width:100%;border:0;border-bottom:1px solid #ffffff10;background:transparent;color:#fff;padding:14px 8px;display:flex;align-items:center;gap:12px;text-align:left}.roundIcon{width:46px;height:46px;border-radius:14px;background:#ffffff0c;display:grid;place-items:center}.pickMain{flex:1;min-width:0}.pickMain b,.pickMain small{display:block}.pickMain small{color:#b5bac1;margin-top:4px}.radio{width:28px;height:28px;border:3px solid #71717a;border-radius:50%}.pickRow.selected .radio{border-color:#818cf8;box-shadow:inset 0 0 0 6px #232428;background:#818cf8}.visualTile{border:2px solid #ffffff12;background:#1e1f22;color:#fff;border-radius:14px;padding:8px;min-height:150px;text-align:center}.visualTile.selected{border-color:#5865f2}.visualTile b,.visualTile em{display:block}.visualTile b{font-size:13px;margin-top:7px}.visualTile em{font-size:10px;color:#86efac;font-style:normal;font-weight:900;margin-top:4px}.tileArt,.frameThumb,.avatarThumb{height:88px;border-radius:10px;display:grid;place-items:center;font-size:38px;background:#2b2d31;overflow:hidden}.frameThumb{border:4px solid #666}.frameThumb i{width:44px;height:44px;border-radius:50%;background:#404249;position:absolute}.frameThumb{position:relative}.frameThumb{font-size:24px}.frameThumb.frame-amethyst{border-color:#c084fc;box-shadow:0 0 12px #a855f7}.frameThumb.frame-cyanfire{border-color:#22d3ee}.frameThumb.frame-pinkfire{border-color:#fb7185}.frameThumb.frame-solar{border-color:#f59e0b}.frameThumb.frame-floral{border-color:#f9a8d4;border-style:dotted}.frameThumb.frame-royal{border-color:#818cf8}.frameThumb.frame-sunflower{border-color:#facc15;border-style:dashed}.frameThumb.frame-pearls{border-color:#e9d5ff}.frameThumb.frame-darkvine{border-color:#355e3b;border-style:double}.frameThumb.frame-moonstars{border-color:#6366f1}.frameThumb.frame-frost{border-color:#bae6fd}.frameThumb.frame-leopard{border-color:#f59e0b;border-style:dotted}.frameThumb.frame-flame{border-color:#f97316}.pickerPreview{height:260px;border-radius:18px;background:linear-gradient(145deg,#321048,#140b20);margin-bottom:20px;display:grid;place-items:center;position:relative;overflow:hidden}.pickerPreview .mockCard{width:72%;height:170px;border-radius:18px;background:#361243;border:1px solid #ffffff18;position:relative}.pickerPreview .mockAvatar{position:absolute;left:18px;top:18px;width:72px;height:72px;border-radius:50%;background:#111;border:5px solid #7c3aed;display:grid;place-items:center;font-size:32px}.pickerPreview .mockName{position:absolute;left:105px;top:32px;font-weight:900}.pickerPreview .mockLine{position:absolute;left:105px;top:63px;width:45%;height:12px;border-radius:9px;background:#ffffff28}.pickerPreview .mockPlate{position:absolute;left:18px;right:18px;bottom:18px;height:42px;border-radius:10px}.connWrap{margin-top:12px}.muted{color:#b5bac1}.connections{overflow:hidden;border-radius:12px;background:#1e1f22}.conn{display:flex;gap:12px;padding:12px;border-bottom:1px solid #ffffff0b}.conn:last-child{border-bottom:0}.connIcon{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:#ffffff0b}.connMain{flex:1;min-width:0}.connMain b,.connMain span,.connMain a,.connMain small{display:block}.connMain a,.connMain span{color:#fff;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.connMain small{color:#aaa}@media(max-width:560px){.page{max-width:none}.titleRow{height:66px;padding:12px 16px}.tabs{padding:0 10px}.serverPick{padding:14px 16px}.banner{height:210px}.avatar{left:22px;width:126px;height:126px;top:-62px}.avatarDeco{left:108px;top:-60px}.avatarRing{left:14px;top:-70px;width:142px;height:142px}.statusDot{left:116px;top:34px}.body{padding:16px 22px 25px}.section{margin:16px}.display{font-size:25px}.row2{grid-template-columns:1fr}.badgeGrid,.visualGrid{grid-template-columns:repeat(2,1fr)}.sheet,.pickerSheet{padding:18px 18px calc(22px + env(safe-area-inset-bottom))}}.profileMediaTrigger{cursor:pointer}.banner.profileMediaTrigger{width:100%;display:block;border:0;position:relative;color:#fff;text-align:right;background-size:cover!important;background-position:center!important}.bannerEdit{position:absolute;right:15px;bottom:12px;background:#16131ccc;color:#fff;padding:9px 13px;border-radius:12px;font-size:13px;font-weight:850;backdrop-filter:blur(6px)}.avatarEditTap{position:absolute;left:28px;top:-70px;width:142px;height:142px;border:0;background:transparent;border-radius:50%;cursor:pointer;z-index:7}.avatarEditTap:after{content:"✎";position:absolute;bottom:1px;right:0;border-radius:50%;width:36px;height:36px;display:grid;place-items:center;background:#4f46e5;color:white;box-shadow:0 3px 11px #0008;font-size:20px}.mediaPickButton{width:100%;padding:17px 12px;color:#f3f4f6;font:inherit;text-align:left;background:#303038;border:0;border-bottom:1px solid #ffffff11;cursor:pointer}.mediaPickButton:first-of-type{border-radius:15px 15px 0 0}.mediaPickButton.danger{color:#fb8187}.mediaPickButton:last-of-type{border-radius:0 0 15px 15px;border-bottom:0}.mediaPickButton small{display:block;margin-top:5px;color:#aeb4c0;font-size:12px}.profileEditHint{font-size:13px;color:#b5bac1;margin:8px 0 3px}@media(max-width:560px){.avatarEditTap{left:22px;top:-62px;width:126px;height:126px}}</style></head><body><main class="page"><header class="topbar"><div class="titleRow"><a class="closeX" href="/dashboard">×</a><div class="title">Profil</div><button type="button" id="cmdProfileMore" aria-label="Options du profil" aria-expanded="false" style="border:1px solid #a78bfa77;background:#261631;color:white;border-radius:12px;padding:9px 14px;font-size:22px;cursor:pointer">⋯</button><div id="cmdProfileMoreMenu" hidden style="position:absolute;right:12px;top:64px;z-index:1000;width:min(330px,calc(100vw - 28px));background:#292239;border:1px solid #a78bfa77;border-radius:18px;box-shadow:0 18px 55px #000b;padding:7px;display:none"><button type="button" data-cmd-profile-action="edit">Modifier mon profil</button><button type="button" data-cmd-profile-action="style">Style du pseudonyme</button><button type="button" data-cmd-profile-action="look">Boutique de décoration</button><button type="button" data-cmd-profile-action="name">Copier le nom d’utilisateur</button><button type="button" data-cmd-profile-action="id">Copier mon identifiant CMD Sphere</button><button type="button" data-cmd-profile-action="share">Partager mon profil</button></div><style>#cmdProfileMoreMenu button{display:block;width:100%;padding:14px 13px;border:0;border-bottom:1px solid #ffffff19;color:#f6f0ff;background:transparent;text-align:left;font:inherit;cursor:pointer}#cmdProfileMoreMenu button:last-child{border-bottom:0}#cmdProfileMoreMenu button:active,#cmdProfileMoreMenu button:hover{background:#7040aa55;border-radius:9px}</style><script>document.addEventListener("click",async e=>{const b=document.getElementById("cmdProfileMore"),m=document.getElementById("cmdProfileMoreMenu");if(!b||!m)return;if(e.target.closest("#cmdProfileMore")){const open=m.style.display!=="block";m.style.display=open?"block":"none";b.setAttribute("aria-expanded",String(open));return}const a=e.target.closest("[data-cmd-profile-action]");if(a&&m.contains(a)){m.style.display="none";b.setAttribute("aria-expanded","false");const action=a.dataset.cmdProfileAction;const cp=async v=>{try{await navigator.clipboard.writeText(v)}catch{const t=document.createElement("textarea");t.value=v;document.body.append(t);t.select();document.execCommand("copy");t.remove()}};if(action==="edit")document.getElementById("avatarTap")?.click();if(action==="style"){if(typeof window.cmdOpenProfileNameStyle==="function")window.cmdOpenProfileNameStyle();else document.getElementById("cmdProfileStyleOpen")?.click()}if(action==="look")location.href="/diamonds/shop";if(action==="name"){const n=document.querySelector(".nameLine .display")?.textContent?.trim();if(n)await cp(n)}if(action==="id"){try{const r=await fetch("/api/auth/me",{credentials:"same-origin"});const d=await r.json();const id=d.user?.id||d.id;if(id)await cp(String(id));else alert("Identifiant indisponible")}catch{alert("Identifiant indisponible")}}if(action==="share")await cp(location.origin+"/profile");return}if(!m.contains(e.target)){m.style.display="none";b.setAttribute("aria-expanded","false")}});</script><a href="/diamonds/account" title="Mon compte Diamants" style="display:inline-flex;align-items:center;gap:6px;border:1px solid #a78bfa66;border-radius:12px;padding:9px 12px;background:#261631;color:#fff;text-decoration:none;font-weight:900"><span aria-label="Étoiles cyan" style="color:#00dfff;text-shadow:0 0 8px #00dfff">★</span> <span id="cmdDiamondBalance">…</span></a><script>(async()=>{const el=document.getElementById("cmdDiamondBalance");if(!el)return;try{const r=await fetch("/api/diamonds/status",{cache:"no-store"});if(!r.ok)return;const d=await r.json();el.textContent=d.owner?"∞":Number(d.balance||0).toLocaleString("fr-FR")}catch{el.textContent="—"}})();</script></div><nav class="tabs"><a class="tab '+(!serverMode?'active':'')+'" href="/profile">Profil principal</a><a class="tab '+(serverMode?'active':'')+'" href="'+(guilds[0]?'/profile?server='+encodeURIComponent(selectedId||guilds[0].id):'/profile')+'">Profils par serveur</a></nav></header>'+
  (guilds.length?'<div class="serverPick"><select id="serverSelect"><option value="">Profil principal</option>'+guildOptions+'</select></div>':'')+
  '<section class="hero effect-'+effect+'">'+(effect!=="none"?'<img class="cmd-profile-effect-art" src="/cmd-art/effect/'+effect+'.svg?v=20261016photo1" alt="">':'')+'<div class="profileFrame frame-'+frame+'"'+(frame!=="none"?' style="--cmd-profile-frame-image:url(/cmd-art/frame/'+frame+'.svg?v=20261016perimeter)"':'')+'></div>'+(frame!=="none"?'<img class="cmd-profile-art-frame" src="/cmd-art/frame/'+frame+'.svg?v=20261016photo1" alt="">':"")+'<button type="button" id="bannerTap" class="banner profileMediaTrigger" style="'+bg+'" aria-label="Modifier la bannière"><span class="bannerEdit">✎ Modifier la bannière</span></button><div class="avatarWrap"><span class="avatarRing deco-'+decoration+'"></span>'+(decoration!=="none"?'<img class="cmd-profile-art-avatar" src="/cmd-art/avatar/'+decoration+'.svg?v=20261016photo1" alt="">':"")+'<img class="avatar" src="'+avatar+'" alt=""><button type="button" class="avatarEditTap" id="avatarTap" aria-label="Modifier l’avatar"></button>'+(deco?'<span class="avatarDeco deco-'+decoration+'">'+deco+'</span>':'')+'<span class="statusDot" data-presence="'+presenceMode+'" role="img" aria-label="'+presenceLabel+'" title="'+presenceLabel+'" style="background:'+({online:'#23a55a',idle:'#f0b132',dnd:'#ed4245',invisible:'#949ba4'}[presenceMode]||'#23a55a')+'"></span></div><div class="body"><div class="nameLine"><div class="display name-'+nameStyle+'">'+displayName+'</div>'+(tag?'<span class="tag tag-'+escHtml(tagStyle)+'">'+tagIcon+' '+tag+'</span>':'')+(roleName?'<span class="roleTag role-'+roleStyle+'">'+(roleIcon?roleIcon+' ':'')+roleName+'</span>':'')+'</div><div class="handle">'+handle+(pronouns?' · '+pronouns:'')+'</div><div class="badges">'+badgeBar+'</div>'+(nameplate!=="none"?'<div class="nameplate nameplate-'+nameplate+'"'+(realisticArtworkPath("nameplate",nameplate)?' style="background-image:linear-gradient(#0004,#0004),url('+realisticArtworkPath("nameplate",nameplate)+');background-size:cover;background-position:center"':'')+'>'+displayName+(tag?' · '+tagIcon+' '+tag:'')+'</div>':'')+'<div class="meta">'+(status?'<span class="mini">● '+status+'</span>':'')+(serverMode?'<span class="mini">🏠 '+escHtml(g.name)+'</span>':'')+'</div></div></section>'+
  '<section class="section"><button class="editBtn" id="editBtn">✎ Modifier ce profil</button></section>'+
  '<section class="section"><div class="card"><h3>À propos de moi</h3><div class="bio">'+(bio||'<span class="muted">Aucune bio.</span>')+'</div></div></section>'+
  (serverMode?'<section class="section"><div class="card"><h3>Rôles du serveur</h3><div class="roles">'+((d?.roles||[]).slice(0,18).map(r=>'<span class="roleChip">'+(r.role_icon?escHtml(r.role_icon)+' ':'')+escHtml(r.name)+'</span>').join("")||'<span class="muted">Aucun rôle.</span>')+'</div></div></section>':'')+
  '</main><div class="modal" id="modal"><form class="sheet" id="profileForm" data-user-id="'+escHtml(profile.userId)+'"><div class="grab"></div><h2>'+(serverMode?'Profil par serveur':'Profil principal')+'</h2><input type="hidden" name="guildId" value="'+selectedId+'"><input type="hidden" name="avatarDecoration" value="'+decoration+'"><input type="hidden" name="profileEffect" value="'+effect+'"><input type="hidden" name="profileFrame" value="'+frame+'"><input type="hidden" name="nameplateStyle" value="'+nameplate+'"><input type="hidden" name="featuredTagGuildId" value="'+escHtml(profile.featuredTagGuildId||"")+'"><label>'+(serverMode?'Pseudo de serveur':'Nom affiché')+'<input name="displayName" maxlength="80" value="'+displayName+'"></label><label>Pronoms<input name="pronouns" maxlength="60" value="'+pronouns+'" placeholder="Ex. il/lui, elle, iel"></label><label>Bio<textarea name="bio" maxlength="500">'+bio+'</textarea></label><label>Statut<input name="status" maxlength="80" value="'+status+'"></label><label>Style du nom<select name="nameStyle"><option value="prism" '+(nameStyle==="prism"?"selected":"")+'> Prisme animé</option><option value="journal" '+(nameStyle==="journal"?"selected":"")+'> Journal</option><option value="plain" '+(nameStyle==="plain"?"selected":"")+'> Uni</option><option value="glow" '+(nameStyle==="glow"?"selected":"")+'> Lueur</option><option value="gradient" '+(nameStyle==="gradient"?"selected":"")+'> Dégradé</option><option value="neon" '+(nameStyle==="neon"?"selected":"")+'> Néon</option><option value="cartoon" '+(nameStyle==="cartoon"?"selected":"")+'> Cartoon</option><option value="pop" '+(nameStyle==="pop"?"selected":"")+'> Pop</option><option value="gelatine" '+(nameStyle==="gelatine"?"selected":"")+'> Gélatine</option></select><button type="button" id="cmdProfileStyleOpen" style="margin-top:10px;padding:12px;border-radius:12px;background:#5141bc;color:white;border:1px solid #a78bfa;cursor:pointer">✨ Modifier le style du pseudonyme</button></label>'+
  (serverMode?'<label>Rôle attribué par le propriétaire<input readonly disabled value="'+(roleName||'Aucun rôle attribué')+'"></label>':'')+
  '<h3>Badges gratuits</h3><div class="badgeGrid">'+badgeChoices+'</div>'+
  (!serverMode?'<h3>Tag de serveur</h3><button type="button" class="pickButton" data-open="tagPicker"><span class="previewIcon">'+(tagIcon||"🏷️")+'</span><span><strong>'+(tag?tag:"Aucun")+'</strong><small>Choisir parmi tes serveurs</small></span><span class="chev">›</span></button>':'')+
  '<h3>Décoration d’avatar</h3><button type="button" class="pickButton" data-open="decoPicker"><span class="previewIcon">'+(deco||"⊘")+'</span><span><strong>'+escHtml(decoration==="none"?"Aucune":decoration)+'</strong><small>Gratuites et Premium</small></span><span class="chev">›</span></button>'+
  '<h3>Effet de profil</h3><button type="button" class="pickButton" data-open="effectPicker"><span class="previewIcon">'+(PROFILE_EFFECTS[effect]?.icon||"⊘")+'</span><span><strong>'+escHtml(PROFILE_EFFECTS[effect]?.label||"Aucun")+'</strong><small>Tous gratuits</small></span><span class="chev">›</span></button>'+
  '<h3>Cadre de profil</h3><button type="button" class="pickButton" data-open="framePicker"><span class="previewIcon">'+(PROFILE_FRAMES[frame]?.icon||"⊘")+'</span><span><strong>'+escHtml(PROFILE_FRAMES[frame]?.label||"Aucun")+'</strong><small>Gratuits et Premium</small></span><span class="chev">›</span></button>'+
  '<h3>Plaque nominative</h3><button type="button" class="pickButton" data-open="nameplatePicker"><span class="previewIcon">'+(NAMEPLATES[nameplate]?.icon||"⊘")+'</span><span><strong>'+escHtml(NAMEPLATES[nameplate]?.label||"Aucune")+'</strong><small>Toutes gratuites</small></span><span class="chev">›</span></button>'+
  '<div class="row2"><label>Avatar<input id="avatarFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><label>Bannière<input id="bannerFile" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label></div><label>Couleur du profil<input name="accentColor" type="color" value="'+accent+'"></label>'+
  (isOwner?'<div class="serverAdmin"><h3>🏷️ Tag du serveur — propriétaire</h3><p class="muted">Crée le tag officiel de ton serveur. Les membres peuvent ensuite l’afficher sur leur profil CMD Sphere.</p><div class="row2"><label>Pack<select name="badgePack"><option value="star" '+(g.badge_pack==="star"?"selected":"")+'>★ Star</option><option value="viking" '+(g.badge_pack==="viking"?"selected":"")+'>🪓 Viking</option><option value="heart" '+(g.badge_pack==="heart"?"selected":"")+'>💗 Heart</option><option value="goat" '+(g.badge_pack==="goat"?"selected":"")+'>🐐 GOAT</option><option value="radioactive" '+(g.badge_pack==="radioactive"?"selected":"")+'>☢️ Radioactif</option></select></label><label>Tag<input name="serverTag" maxlength="12" value="'+escHtml(g.server_tag||"")+'" placeholder="CMD"></label></div><div class="row2"><label>Icône personnalisée<input name="serverTagIcon" maxlength="8" value="'+escHtml(g.server_tag_icon||"✦")+'"></label><label>Style<select name="serverTagStyle"><option value="plain" '+(g.server_tag_style==="plain"?"selected":"")+'>Classique</option><option value="prism" '+(g.server_tag_style==="prism"?"selected":"")+'>Prisme</option><option value="glow" '+(g.server_tag_style==="glow"?"selected":"")+'>Lueur</option></select></label></div></div>':'')+
  (isAdmin?'<div class="serverAdmin"><h3>Styles de rôles améliorés — gratuits</h3><label>Rôle à styliser<select id="styleRoleId">'+styleRoleOptions+'</select></label><div class="row2"><label>Style<select id="roleVisualStyle"><option value="solid">Classique</option><option value="gradient">Dégradé</option><option value="glow">Lueur</option><option value="prism">Prisme</option></select></label><label>Icône<input id="roleIcon" maxlength="8" placeholder="✨"></label><label>Couleur 1<input id="roleGradientStart" type="color" value="#8b5cf6"></label><label>Couleur 2<input id="roleGradientEnd" type="color" value="#ec4899"></label></div><button class="adminBtn" type="button" id="saveRoleStyle">Appliquer le style au rôle</button></div>':'')+
  '<button class="save">Enregistrer</button><button type="button" class="cancel" id="cancelBtn">Annuler</button></form></div>'+
  (!serverMode?'<div class="picker" id="tagPicker"><div class="pickerSheet"><div class="grab"></div><div class="pickerHead"><h2>Change le tag de serveur</h2></div><button type="button" class="pickRow tagPick '+(!profile.featuredTagGuildId?"selected":"")+'" data-value=""><span class="roundIcon">⊘</span><span class="pickMain"><b>Aucun</b><small>Ne pas afficher de tag</small></span><span class="radio"></span></button>'+tagGuildRows+'<button class="cancel closePicker" type="button">Fermer</button></div></div>':'')+
  '<div class="picker" id="decoPicker"><div class="pickerSheet"><div class="grab"></div><div class="pickerHead"><h2>Changer la décoration d’avatar</h2></div><div class="pickerPreview"><div class="mockCard"><div class="mockAvatar">'+(deco||"🙂")+'</div><div class="mockName">'+displayName+'</div><div class="mockLine"></div></div></div><div class="visualGrid">'+decoChoices+'</div><button class="cancel closePicker" type="button">Fermer</button></div></div>'+
  '<div class="picker" id="effectPicker"><div class="pickerSheet"><div class="grab"></div><div class="pickerHead"><h2>Changer d’effet de profil</h2></div><div class="pickerPreview effect-'+effect+'">'+(effect==="none"?'<img class="cmd-effect-live-image" alt="" hidden>':'<img class="cmd-effect-live-image" alt="" src="/cmd-art/effect/'+effect+'.svg?v=20261016photo1">')+'<div class="mockCard"><div class="mockAvatar">🙂</div><div class="mockName">'+displayName+'</div><div class="mockLine"></div></div></div><div class="visualGrid">'+effectTiles+'</div><button class="cancel closePicker" type="button">Fermer</button></div></div>'+
  '<div class="picker" id="framePicker"><div class="pickerSheet"><div class="grab"></div><div class="pickerHead"><h2>Changer de cadre de profil</h2></div><div class="pickerPreview"><div class="mockCard frame-'+frame+'"><div class="mockAvatar">🙂</div><div class="mockName">'+displayName+'</div><div class="mockLine"></div></div></div><div class="visualGrid">'+frameTiles+'</div><button class="cancel closePicker" type="button">Fermer</button></div></div>'+
  '<div class="picker" id="nameplatePicker"><div class="pickerSheet"><div class="grab"></div><div class="pickerHead"><h2>Changer la plaque nominative</h2></div><div class="pickerPreview"><div class="mockCard"><div class="mockAvatar">🙂</div><div class="mockName">'+displayName+'</div><div class="mockLine"></div><div class="mockPlate nameplate-'+nameplate+'"></div></div></div><div class="visualGrid">'+nameplateTiles+'</div><button class="cancel closePicker" type="button">Fermer</button></div></div>'+
  '<div class="picker" id="mediaPicker"><div class="pickerSheet"><div class="grab"></div><div class="pickerHead"><h2 id="mediaPickerTitle">Personnaliser</h2></div><button class="mediaPickButton" id="mediaChoosePhoto" type="button">📷 Importer une image<small>PNG, JPG, WebP, GIF</small></button><button class="mediaPickButton" id="mediaChooseGif" type="button">🎞️ Choisir un GIF animé<small>Utiliser un fichier GIF depuis ton appareil</small></button><button class="mediaPickButton" id="mediaChooseDeco" type="button">✨ Changer la décoration<small>Cadres et décorations de la boutique CMD Sphere</small></button><a class="mediaPickButton" href="/mon-univers" style="display:block;text-decoration:none;color:inherit">🧍 Mon univers<small>Avatar, compagnon, scène et image personnelle</small></a><button class="mediaPickButton danger" id="mediaDelete" type="button">🗑️ Supprimer l’image</button><button class="cancel closePicker" type="button">Fermer</button></div></div>'+
  '<script>const modal=document.getElementById("modal"),form=document.getElementById("profileForm");const openPicker=id=>{document.getElementById(id)?.classList.add("on");if(id==="effectPicker")updateEffectDemo(form.elements.profileEffect?.value||"none")},closePickers=()=>document.querySelectorAll(".picker.on").forEach(x=>x.classList.remove("on"));function updateEffectDemo(id){const container=document.querySelector("#effectPicker .pickerPreview"),img=container?.querySelector(".cmd-effect-live-image");if(!container||!img)return;container.className="pickerPreview effect-"+id;img.hidden=id==="none";if(!img.hidden)img.src="/cmd-art/effect/"+encodeURIComponent(id)+".svg?v=20261016photo1"}document.getElementById("editBtn").onclick=()=>modal.classList.add("on");document.getElementById("cancelBtn").onclick=()=>modal.classList.remove("on");document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>openPicker(b.dataset.open));document.querySelectorAll(".closePicker").forEach(b=>b.onclick=closePickers);document.querySelectorAll(".picker").forEach(p=>p.addEventListener("click",e=>{if(e.target===p)closePickers()}));document.getElementById("serverSelect")?.addEventListener("change",e=>{location.href=e.target.value?"/profile?server="+encodeURIComponent(e.target.value):"/profile"});'+
  'let selectedMedia="avatar";function openMediaMenu(what){selectedMedia=what;document.getElementById("mediaPickerTitle").textContent=what==="avatar"?"Avatar":"Bannière de profil";document.getElementById("mediaChooseDeco").style.display=what==="avatar"?"block":"none";openPicker("mediaPicker")}function chooseMediaFile(gifOnly){const id=selectedMedia==="avatar"?"avatarFile":"bannerFile",file=document.getElementById(id);if(!file)return;file.accept=gifOnly?"image/gif":"image/png,image/jpeg,image/webp,image/gif";closePickers();modal.classList.add("on");file.click()}document.getElementById("avatarTap").onclick=()=>openMediaMenu("avatar");document.getElementById("bannerTap").onclick=()=>openMediaMenu("banner");document.getElementById("mediaChoosePhoto").onclick=()=>chooseMediaFile(false);document.getElementById("mediaChooseGif").onclick=()=>chooseMediaFile(true);document.getElementById("mediaChooseDeco").onclick=()=>{closePickers();modal.classList.add("on");openPicker("decoPicker")};document.getElementById("mediaDelete").onclick=async()=>{if(!confirm("Supprimer cette image de ton profil CMD Sphere ?"))return;const payload={what:selectedMedia,guildId:'+JSON.stringify(selectedId)+'};try{const r=await fetch("/api/profile/media/remove",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Suppression impossible");location.reload()}catch(e){alert(e.message)}};'+
  'function pick(cls,inputName){document.querySelectorAll(cls).forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(cls).forEach(x=>x.classList.remove("selected"));b.classList.add("selected");const field=form.elements[inputName];if(!field)return;field.value=b.dataset.value;field.dispatchEvent(new Event("input",{bubbles:true}));field.dispatchEvent(new Event("change",{bubbles:true}));if(cls===".effectTile")updateEffectDemo(b.dataset.value);else closePickers()}))}pick(".decoTile","avatarDecoration");pick(".effectTile","profileEffect");pick(".frameTile","profileFrame");pick(".nameplateTile","nameplateStyle");pick(".tagPick","featuredTagGuildId");'+
  'async function imgData(id,kind){const file=document.getElementById(id)?.files?.[0];if(!file)return null;if(file.type==="image/gif"){const max=kind==="banner"?7000000:2800000;return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>{const v=String(r.result||"");v.length>max?reject(new Error("GIF trop volumineux pour une image de profil, utilise un GIF plus petit.")):resolve(v)};r.onerror=()=>reject(new Error("GIF illisible"));r.readAsDataURL(file)})}const im=await new Promise((r,j)=>{const u=URL.createObjectURL(file),x=new Image;x.onload=()=>{URL.revokeObjectURL(u);r(x)};x.onerror=()=>{URL.revokeObjectURL(u);j(new Error("Image invalide"))};x.src=u});const cap=kind==="banner"?3840:2048;let w=im.naturalWidth,h=im.naturalHeight;if(Math.max(w,h)>cap){const k=cap/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k)}const c=document.createElement("canvas");c.width=w;c.height=h;const ctx=c.getContext("2d");ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(im,0,0,w,h);let q=.94,out=c.toDataURL("image/webp",q),target=kind==="banner"?2200000:1000000;while(out.length>target&&q>.45){q-=.08;out=c.toDataURL("image/webp",q)}return out}'+
  'document.getElementById("saveRoleStyle")?.addEventListener("click",async()=>{try{const body={guildId:'+JSON.stringify(selectedId)+',roleId:document.getElementById("styleRoleId").value,visualStyle:document.getElementById("roleVisualStyle").value,roleIcon:document.getElementById("roleIcon").value,gradientStart:document.getElementById("roleGradientStart").value,gradientEnd:document.getElementById("roleGradientEnd").value};const r=await fetch("/api/native/role-style",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Erreur");alert("Style du rôle enregistré gratuitement.");location.reload()}catch(x){alert(x.message)}});'+
  'document.getElementById("cmdProfileStyleOpen")?.addEventListener("click",()=>{const select=form.querySelector("[name=nameStyle]");if(!select)return;let modal=document.getElementById("cmdProfileStyleModal");if(!modal){modal=document.createElement("div");modal.id="cmdProfileStyleModal";modal.style.cssText="position:fixed;inset:0;z-index:99999;background:#000c;display:flex;align-items:flex-end;justify-content:center";modal.innerHTML="<section style=\\\"background:#26242f;color:white;padding:22px;border-radius:24px 24px 0 0;width:min(100%,540px);box-sizing:border-box;display:grid;gap:16px\\\"><h2 style=\\\"margin:0\\\">Changer le style du pseudonyme</h2><div id=\\\"cmdStylePreview\\\" style=\\\"font-size:24px;text-align:center;padding:20px;background:#171321;border-radius:12px\\\"></div><label>Police et effet<select id=\\\"cmdStyleChoice\\\" style=\\\"width:100%;padding:14px;background:#373143;color:white;border-radius:12px\\\"></select></label><button type=\\\"button\\\" id=\\\"cmdStyleRandom\\\" style=\\\"padding:13px\\\">🎲 Surprends-moi</button><button type=\\\"button\\\" id=\\\"cmdStyleConfirm\\\" style=\\\"padding:13px;background:#6656ef;color:white;border-radius:12px\\\">Appliquer au profil</button><button type=\\\"button\\\" id=\\\"cmdStyleCancel\\\" style=\\\"padding:13px\\\">Annuler</button></section>";document.body.append(modal)}else modal.style.display="flex";const choice=modal.querySelector("#cmdStyleChoice");choice.innerHTML=select.innerHTML;choice.value=select.value;const preview=modal.querySelector("#cmdStylePreview");const update=()=>{const style=choice.value;preview.textContent=form.querySelector("[name=displayName]")?.value||"Aperçu du pseudonyme";preview.style.cssText="font-size:24px;text-align:center;padding:20px;background:#171321;border-radius:12px;transition:all .25s;overflow-wrap:anywhere";preview.style.fontFamily=style==="journal"?"Georgia,serif":style==="cartoon"?"Trebuchet MS,cursive":style==="gelatine"?"Comic Sans MS,cursive":"system-ui,sans-serif";preview.style.fontWeight=["neon","cartoon","pop","gelatine"].includes(style)?"900":"700";preview.style.letterSpacing=style==="journal"?"2px":style==="neon"?"3px":"normal";preview.style.color=style==="glow"?"#e9d5ff":style==="neon"?"#6ee7ff":style==="pop"?"#ffe66d":style==="cartoon"?"#f9a8d4":style==="gelatine"?"#86efac":"#fff";preview.style.textShadow=style==="glow"?"0 0 8px #a855f7,0 0 22px #a855f7":style==="neon"?"0 0 8px #06b6d4,0 0 20px #0891b2":style==="pop"?"3px 3px 0 #e11d48":style==="cartoon"?"3px 3px 0 #7c3aed":style==="gelatine"?"2px 3px 0 #14532d":"none";if(["prism","gradient"].includes(style)){preview.style.background=style==="prism"?"linear-gradient(105deg,#7c3aed,#2563eb,#db2777)":"linear-gradient(105deg,#db2777,#f59e0b,#7c3aed)";preview.style.backgroundClip="text";preview.style.webkitBackgroundClip="text";preview.style.color="transparent"}if(style==="journal"){preview.style.background="#f5e9d4";preview.style.color="#2c241c";preview.style.border="1px solid #bda47a"}};choice.onchange=update;modal.querySelector("#cmdStyleRandom").onclick=()=>{choice.selectedIndex=Math.floor(Math.random()*choice.options.length);update()};modal.querySelector("#cmdStyleConfirm").onclick=()=>{select.value=choice.value;select.dispatchEvent(new Event("change",{bubbles:true}));modal.style.display="none"};modal.querySelector("#cmdStyleCancel").onclick=()=>modal.style.display="none";modal.onclick=e=>{if(e.target===modal)modal.style.display="none"};modal.onkeydown=e=>{if(e.key==="Escape"){modal.style.display="none";e.preventDefault()}};modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");modal.setAttribute("aria-label","Style du pseudonyme");update();choice.focus()});'+
  'form.onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(form));b.badges=Array.from(form.querySelectorAll("[data-badge]:checked")).map(x=>x.value);try{b.avatarDataUrl=await imgData("avatarFile","avatar");b.bannerDataUrl=await imgData("bannerFile","banner");const server='+JSON.stringify(serverMode)+';let r=await fetch(server?"/api/native/profile":"/api/profile",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(b)}),d=await r.json();if(!r.ok)throw new Error(d.error||"Erreur");if(server&&(b.serverTag!==undefined||b.serverTagIcon!==undefined)){r=await fetch("/api/native/server-style",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:b.guildId,serverTag:b.serverTag,serverTagIcon:b.serverTagIcon,serverTagStyle:b.serverTagStyle,badgePack:b.badgePack})});d=await r.json();if(!r.ok)throw new Error(d.error||"Erreur tag")}window.cmdProfileDraftClear?.();location.reload()}catch(x){alert(x.message)}};if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});</script></body></html>';
}
function shopCatalog(){
  return [
    ...Object.entries(PROFILE_FRAMES).filter(([k])=>k!=="none").map(([key,v])=>({type:"frame",key,label:v.label,icon:v.icon,group:"Cadres de profil"})),
    ...Object.entries(PROFILE_EFFECTS).filter(([k])=>k!=="none").map(([key,v])=>({type:"effect",key,label:v.label,icon:v.icon,group:"Effets de profil"})),
    ...Object.entries(NAMEPLATES).filter(([k])=>k!=="none").map(([key,v])=>({type:"nameplate",key,label:v.label,icon:v.icon,group:"Plaques nominatives"})),
    ...[["colosseum","Avatar de colisée","🏛️"],["crystal","Cristaux","💠"],["fire","Flammes","🔥"],["halo","Halo","🌟"],["flowers","Fleurs","🌸"],["neon","Néon","⚡"],["viking","Viking","🪓"],["skull","Crâne","💀"],["radioactive","Radioactif","☢️"]].map(([key,label,icon])=>({type:"decoration",key,label,icon,group:"Décorations d’avatar"})),
    ...Object.entries(CMD_ART_AVATARS).map(([key,v])=>({type:"decoration",key,label:v.label,icon:v.icon,group:"Décorations d’avatar"})),
    ...Object.entries(FREE_BADGES).map(([key,v])=>({type:"badge",key,label:v.label,icon:v.icon,group:"Badges"}))
  ].filter(realisticShopItem);
}

async function installedShopItems(auth){
  const r=await pool.query("SELECT item_type,item_key FROM cmd_shop_installs WHERE user_id=$1 ORDER BY installed_at DESC",[String(auth.user.id)]);
  return new Set(r.rows.map(x=>x.item_type+":"+x.item_key));
}

async function installShopItem(auth,input){
  const type=String(input.type||""),key=String(input.key||"");
  const item=shopCatalog().find(x=>x.type===type&&x.key===key);
  if(!item)throw new Error("Élément de boutique inconnu.");
  if(premiumItem(item)){const [premium,unlocks]=await Promise.all([getPremiumState(auth),getDiamondUnlocks(auth)]);if(!premium.active&&!unlocks.has(type+":"+key))throw new Error("Cet élément est Premium ou doit être débloqué avec des diamants.");}
  const p=await getGlobalProfile(auth);
  const patch={displayName:p.displayName,bio:p.bio,status:p.status,pronouns:p.pronouns,accentColor:p.accentColor,theme:p.theme,nameStyle:p.nameStyle,badges:p.badges,avatarDecoration:p.avatarDecoration,profileEffect:p.profileEffect,profileFrame:p.profileFrame,nameplateStyle:p.nameplateStyle,featuredTagGuildId:p.featuredTagGuildId};
  if(type==="frame")patch.profileFrame=key;
  else if(type==="effect")patch.profileEffect=key;
  else if(type==="nameplate")patch.nameplateStyle=key;
  else if(type==="decoration")patch.avatarDecoration=key;
  else if(type==="badge")patch.badges=[...new Set([...(p.badges||[]),key])];
  await updateGlobalProfile(auth,patch);
  await pool.query("INSERT INTO cmd_shop_installs(user_id,item_type,item_key) VALUES($1,$2,$3) ON CONFLICT(user_id,item_type,item_key) DO UPDATE SET installed_at=NOW()",[String(auth.user.id),type,key]);
  return {ok:true,item};
}

function shopPreviewHtml(item){
  const key=escHtml(item.key),icon=escHtml(item.icon),label=escHtml(item.label);
  if(item.type==="frame")return '<div class="art cmd-gem-art"><div class="cmd-gem-mock"><span class="cmd-gem-avatar"></span><i></i><i></i></div><img class="cmd-premium-art" loading="lazy" src="/cmd-art/frame/'+key+'.svg?v=20261016photo1" alt="'+label+'"></div>';
  if(item.type==="effect")return '<div class="art cmd-effect-preview"><img loading="lazy" src="/cmd-art/effect/'+key+'.svg?v=20261016photo1" alt="'+label+'"></div>';
  if(item.type==="nameplate")return '<div class="art cmd-photo-nameplate"><img loading="lazy" src="'+realisticArtworkPath("nameplate",item.key)+'" alt=""><span class="shop-nameplate shop-nameplate-'+key+'">Ton pseudonyme</span></div>';
  if(item.type==="decoration")return '<div class="art cmd-gem-art cmd-avatar-art"><div class="cmd-gem-mock"><span class="cmd-gem-avatar"></span></div><img class="cmd-premium-art" loading="lazy" src="/cmd-art/avatar/'+key+'.svg?v=20261016photo1" alt="'+label+'"></div>';
  return '<div class="art cmd-photo-badge"><img loading="lazy" src="'+realisticArtworkPath("badge",item.key)+'" alt=""><b>'+label+'</b></div>';
}

const PAYPAL_ME_URL="https://www.paypal.me/ZnationCmdofficiel";
const PREMIUM_PLANS={
  monthly:{id:"monthly_5",label:"Premium mensuel",price:5,days:31},
  annual:{id:"annual_50",label:"Premium annuel",price:50,days:365}
};
function verifiedCmdFounderDiscordIds(){
  return new Set(["1397096854159622285",...String(process.env.CMD_FOUNDER_DISCORD_IDS||"").split(",").map(x=>x.trim())].filter(x=>/^\d{15,22}$/.test(x)));
}
function isCmdOwner(auth){
  const ownerId=String(process.env.CMD_OWNER_USER_ID||"").trim();
  const ownerName=String(process.env.CMD_OWNER_USERNAME||"cmd").trim().toLowerCase();
  const discordId=String(auth?.user?.discordId||"").trim();
  return Boolean((discordId&&verifiedCmdFounderDiscordIds().has(discordId))||(ownerId&&String(auth?.user?.id||"")===ownerId)||(ownerName&&String(auth?.user?.name||"").trim().toLowerCase()===ownerName));
}
const CMDPAD_PRIV_ORIGIN="https://cmdpad-private-production.up.railway.app";
async function issueFounderAppTicket(auth,app){
  const discordId=String(auth?.user?.discordId||"").trim();
  if(!isCmdOwner(auth)||!discordId||!verifiedCmdFounderDiscordIds().has(discordId))throw new Error("Connecte-toi avec un compte Discord fondateur autorisé pour accéder à cet outil.");
  if(app!=="cmdpad")throw new Error("Application non autorisée.");
  await pool.query("DELETE FROM cmd_founder_app_tickets WHERE expires_at<NOW()-INTERVAL '1 day'");
  const ticket=crypto.randomBytes(32).toString("base64url"),tokenHash=crypto.createHash("sha256").update(ticket).digest("hex");
  await pool.query("INSERT INTO cmd_founder_app_tickets(token_hash,app,discord_id,expires_at) VALUES($1,$2,$3,NOW()+INTERVAL '2 minutes')",[tokenHash,app,String(auth.user.discordId)]);
  return ticket;
}
async function redeemFounderAppTicket(input,app){
  const ticket=String(input.ticket||"");if(!/^[A-Za-z0-9_-]{40,80}$/.test(ticket))throw new Error("Connexion expirée ou invalide.");
  if(app!=="cmdpad")throw new Error("Application non autorisée.");
  const tokenHash=crypto.createHash("sha256").update(ticket).digest("hex");
  const r=await pool.query("UPDATE cmd_founder_app_tickets SET consumed_at=NOW() WHERE token_hash=$1 AND app=$2 AND consumed_at IS NULL AND expires_at>NOW() RETURNING discord_id",[tokenHash,app]);
  if(!r.rows[0])throw new Error("Ce lien de connexion a expiré ou déjà été utilisé.");
  return {ok:true,role:"founder"};
}
function premiumItem(item){
  if(!item)return false;
  if((item.type==="frame"&&CMD_ART_FRAMES[item.key])||(item.type==="decoration"&&CMD_ART_AVATARS[item.key]))return true;
  return (item.type==="frame"&&["royal","cyanfire","pinkfire"].includes(item.key))||
    (item.type==="effect"&&["aurora","purplelightning","apocalypse"].includes(item.key))||
    (item.type==="nameplate"&&["cosmic","aurora","midnight"].includes(item.key))||
    (item.type==="decoration"&&["crystal","neon","halo"].includes(item.key));
}
async function ensureFounderBoosts(auth){
  if(!auth||!isCmdOwner(auth))return false;
  // Virtual CMD Sphere boost; never represents an external Discord Nitro boost.
  await pool.query("UPDATE cmd_native_guilds SET founder_auto_boost=TRUE WHERE owner_user_id=$1 AND founder_auto_boost=FALSE",[String(auth.user.id)]);
  return true;
}
async function getPremiumState(auth){
  const owner=isCmdOwner(auth),uid=String(auth.user.id);
  if(owner)await ensureFounderBoosts(auth);
  const sub=await pool.query("SELECT * FROM cmd_premium_subscriptions WHERE user_id=$1 LIMIT 1",[uid]);
  const boosts=await pool.query("SELECT b.id::text,b.guild_id::text,g.name,g.icon,b.created_at FROM cmd_server_boosts b JOIN cmd_native_guilds g ON g.id=b.guild_id WHERE b.user_id=$1 AND b.active=TRUE ORDER BY b.created_at DESC",[uid]);
  const autoCount=owner?Number((await pool.query("SELECT COUNT(*)::int AS n FROM cmd_native_guilds WHERE owner_user_id=$1 AND founder_auto_boost=TRUE",[uid])).rows[0]?.n||0):0;
  const row=sub.rows[0]||null,until=row?.current_period_end?new Date(row.current_period_end):null;
  const active=owner||Boolean(row&&row.status==="active"&&until&&until.getTime()>Date.now());
  return {owner,active,status:owner?"lifetime":(row?.status||"inactive"),planId:owner?"owner_lifetime":(row?.plan_id||null),currentPeriodEnd:owner?null:(row?.current_period_end||null),paymentReference:row?.payment_reference||null,boostLimit:owner?null:(active?3:0),boostUsed:boosts.rows.length,founderAutoBoost:owner,autoBoostedServerCount:autoCount,boosts:boosts.rows.map(r=>({id:String(r.id),guildId:String(r.guild_id),guildName:r.name,icon:r.icon||null,createdAt:r.created_at}))};
}
async function claimManualPremium(auth,input){
  if(isCmdOwner(auth))return {ok:true,owner:true,state:await getPremiumState(auth)};
  const plan=PREMIUM_PLANS[String(input.plan||"")];if(!plan)throw new Error("Offre Premium invalide.");
  const ref=safeText(input.reference,180);if(!ref)throw new Error("Référence PayPal requise.");
  const note=safeText(input.note,500);
  await pool.query("INSERT INTO cmd_premium_subscriptions(user_id,provider,plan_id,status,payment_reference,payment_note,updated_at) VALUES($1,'paypal_manual',$2,'pending',$3,$4,NOW()) ON CONFLICT(user_id) DO UPDATE SET provider='paypal_manual',plan_id=EXCLUDED.plan_id,status='pending',payment_reference=EXCLUDED.payment_reference,payment_note=EXCLUDED.payment_note,updated_at=NOW()",[String(auth.user.id),plan.id,ref,note]);
  return {ok:true,pending:true,plan};
}
async function listPendingPremium(auth){
  if(!isCmdOwner(auth))return [];
  const r=await pool.query("SELECT s.user_id,s.plan_id,s.payment_reference,s.payment_note,s.updated_at,a.username,a.display_name FROM cmd_premium_subscriptions s LEFT JOIN cmd_accounts a ON a.id::text=s.user_id WHERE s.status='pending' ORDER BY s.updated_at ASC LIMIT 200");
  return r.rows.map(x=>({userId:String(x.user_id),username:x.username||"Utilisateur",displayName:x.display_name||x.username||"Utilisateur",planId:x.plan_id,reference:x.payment_reference,note:x.payment_note||"",updatedAt:x.updated_at}));
}
async function approveManualPremium(auth,input){
  if(!isCmdOwner(auth))throw new Error("Accès propriétaire requis.");
  const uid=String(input.userId||"");if(!uid)throw new Error("Utilisateur requis.");
  const r=await pool.query("SELECT plan_id,current_period_end FROM cmd_premium_subscriptions WHERE user_id=$1 AND status='pending' LIMIT 1",[uid]);
  const row=r.rows[0],plan=Object.values(PREMIUM_PLANS).find(p=>p.id===String(row?.plan_id||""));if(!plan)throw new Error("Demande Premium introuvable.");
  const base=row?.current_period_end&&new Date(row.current_period_end).getTime()>Date.now()?new Date(row.current_period_end).getTime():Date.now();
  const until=new Date(base+plan.days*86400000);
  await pool.query("UPDATE cmd_premium_subscriptions SET status='active',verified_at=NOW(),current_period_end=$2,updated_at=NOW() WHERE user_id=$1",[uid,until]);
  return {ok:true,userId:uid,currentPeriodEnd:until.toISOString(),plan};
}
async function rejectManualPremium(auth,input){
  if(!isCmdOwner(auth))throw new Error("Accès propriétaire requis.");
  const uid=String(input.userId||"");if(!uid)throw new Error("Utilisateur requis.");
  await pool.query("UPDATE cmd_premium_subscriptions SET status='rejected',updated_at=NOW() WHERE user_id=$1 AND status='pending'",[uid]);
  return {ok:true};
}
async function addServerBoost(auth,input){
  const guildId=String(input.guildId||"");await requireNativeMember(auth,guildId);
  const state=await getPremiumState(auth);if(!state.active)throw new Error("CMD Sphere Premium requis.");
  if(!state.owner&&state.boostUsed>=3)throw new Error("Tes 3 boosts Premium sont déjà utilisés.");
  const id=crypto.randomUUID();
  await pool.query("INSERT INTO cmd_server_boosts(id,user_id,guild_id,active) VALUES($1,$2,$3,TRUE)",[id,String(auth.user.id),guildId]);
  return {ok:true,id,state:await getPremiumState(auth)};
}
async function removeServerBoost(auth,input){
  const id=String(input.id||"");if(!id)throw new Error("Boost requis.");
  const r=await pool.query("UPDATE cmd_server_boosts SET active=FALSE WHERE id=$1 AND user_id=$2 AND active=TRUE RETURNING id",[id,String(auth.user.id)]);
  if(!r.rows[0])throw new Error("Boost introuvable.");
  return {ok:true,state:await getPremiumState(auth)};
}
function normalizeRewardCode(v){return String(v||"").trim().toUpperCase().replace(/[^A-Z0-9-]/g,"")}
async function generatePremiumCode(auth,input){
  if(!isCmdOwner(auth))throw new Error("Seul le propriétaire CMD peut générer des codes.");
  const months=Number(input.months);if(![1,2,3].includes(months))throw new Error("Durée : 1, 2 ou 3 mois.");
  const maxUses=Math.max(1,Math.min(10000,Number(input.maxUses)||1));
  const custom=normalizeRewardCode(input.code);
  let code=custom||("CMD-"+months+"M-"+crypto.randomBytes(5).toString("hex").toUpperCase());
  if(code.length<6||code.length>40)throw new Error("Code invalide.");
  const id=crypto.randomUUID(),expiresAt=input.expiresAt?new Date(input.expiresAt):null;
  if(expiresAt&&isNaN(expiresAt.getTime()))throw new Error("Date d'expiration invalide.");
  try{await pool.query("INSERT INTO cmd_premium_codes(id,code,months,max_uses,created_by,expires_at) VALUES($1,$2,$3,$4,$5,$6)",[id,code,months,maxUses,String(auth.user.id),expiresAt])}catch(e){if(String(e.code)==="23505")throw new Error("Ce code existe déjà.");throw e}
  return {ok:true,code,months,maxUses,expiresAt:expiresAt?expiresAt.toISOString():null};
}
async function listPremiumCodes(auth){
  if(!isCmdOwner(auth))return [];
  const r=await pool.query("SELECT id::text,code,months,max_uses,uses,active,created_at,expires_at FROM cmd_premium_codes ORDER BY created_at DESC LIMIT 300");
  return r.rows;
}
async function redeemPremiumCode(auth,input){
  const code=normalizeRewardCode(input.code);if(!code)throw new Error("Code requis.");
  const uid=String(auth.user.id);
  const client=await pool.connect();
  try{
    await client.query("BEGIN");
    const r=await client.query("SELECT * FROM cmd_premium_codes WHERE code=$1 FOR UPDATE",[code]);
    const row=r.rows[0];if(!row||!row.active)throw new Error("Code invalide ou désactivé.");
    if(row.expires_at&&new Date(row.expires_at).getTime()<Date.now())throw new Error("Ce code a expiré.");
    if(Number(row.uses)>=Number(row.max_uses))throw new Error("Ce code a déjà atteint sa limite d'utilisation.");
    const used=await client.query("SELECT 1 FROM cmd_premium_code_redemptions WHERE code_id=$1 AND user_id=$2",[row.id,uid]);
    if(used.rows[0])throw new Error("Tu as déjà utilisé ce code.");
    const sub=await client.query("SELECT current_period_end FROM cmd_premium_subscriptions WHERE user_id=$1 LIMIT 1",[uid]);
    const current=sub.rows[0]?.current_period_end?new Date(sub.rows[0].current_period_end).getTime():0;
    const base=Math.max(Date.now(),Number.isFinite(current)?current:0);
    const until=new Date(base+Number(row.months)*31*86400000);
    await client.query("INSERT INTO cmd_premium_subscriptions(user_id,provider,plan_id,status,verified_at,current_period_end,updated_at) VALUES($1,'reward_code',$2,'active',NOW(),$3,NOW()) ON CONFLICT(user_id) DO UPDATE SET provider='reward_code',plan_id=EXCLUDED.plan_id,status='active',verified_at=NOW(),current_period_end=EXCLUDED.current_period_end,updated_at=NOW()",[uid,"reward_"+row.months+"m",until]);
    await client.query("INSERT INTO cmd_premium_code_redemptions(code_id,user_id) VALUES($1,$2)",[row.id,uid]);
    await client.query("UPDATE cmd_premium_codes SET uses=uses+1 WHERE id=$1",[row.id]);
    await client.query("COMMIT");
    return {ok:true,months:Number(row.months),currentPeriodEnd:until.toISOString()};
  }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
}
async function disablePremiumCode(auth,input){
  if(!isCmdOwner(auth))throw new Error("Seul le propriétaire CMD peut gérer les codes.");
  const id=String(input.id||"");await pool.query("UPDATE cmd_premium_codes SET active=FALSE WHERE id=$1",[id]);return {ok:true};
}


const DIAMOND_PRICES={
  frame:3500,effect:3500,nameplate:3500,decoration:3500,badge:1400,
  premium_3d:1400,premium_1m:12000,pack_infinite:8900
};
function diamondPriceFor(item){return Number(DIAMOND_PRICES[item?.type]||3500)}
async function getDiamondFavorites(auth){
  const r=await pool.query("SELECT item_type,item_key FROM cmd_diamond_favorites WHERE user_id=$1 ORDER BY created_at DESC",[String(auth.user.id)]);
  return new Set(r.rows.map(x=>String(x.item_type)+":"+String(x.item_key)));
}
async function setDiamondFavorite(auth,input){
  const type=String(input.type||""),key=String(input.key||""),item=shopCatalog().find(x=>x.type===type&&x.key===key);
  if(!item)throw new Error("Objet inconnu.");
  const uid=String(auth.user.id),favorite=Boolean(input.favorite);
  if(favorite)await pool.query("INSERT INTO cmd_diamond_favorites(user_id,item_type,item_key) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",[uid,type,key]);
  else await pool.query("DELETE FROM cmd_diamond_favorites WHERE user_id=$1 AND item_type=$2 AND item_key=$3",[uid,type,key]);
  return {ok:true,favorite};
}
async function getDiamondUnlocks(auth){
  const r=await pool.query("SELECT item_type,item_key FROM cmd_shop_unlocks WHERE user_id=$1",[String(auth.user.id)]);
  return new Set(r.rows.map(x=>String(x.item_type)+":"+String(x.item_key)));
}
async function getDiamondState(auth){
  const uid=String(auth.user.id);
  await pool.query("INSERT INTO cmd_diamond_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING",[uid]);
  const [w,h]=await Promise.all([
    pool.query("SELECT balance FROM cmd_diamond_wallets WHERE user_id=$1",[uid]),
    pool.query("SELECT amount,reason,ref_type,ref_id,created_at FROM cmd_diamond_ledger WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50",[uid])
  ]);
  return {owner:isCmdOwner(auth),balance:isCmdOwner(auth)?null:Number(w.rows[0]?.balance||0),history:h.rows.map(r=>({amount:Number(r.amount||0),reason:r.reason,refType:r.ref_type,refId:r.ref_id,createdAt:r.created_at}))};
}
async function spendDiamonds(client,uid,amount,reason,refType,refId){
  await client.query("INSERT INTO cmd_diamond_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING",[uid]);
  const d=await client.query("UPDATE cmd_diamond_wallets SET balance=balance-$2,updated_at=NOW() WHERE user_id=$1 AND balance >= $2 RETURNING balance",[uid,amount]);
  if(!d.rows[0])throw new Error("Pas assez de diamants.");
  await client.query("INSERT INTO cmd_diamond_ledger(id,user_id,amount,reason,ref_type,ref_id) VALUES($1,$2,$3,$4,$5,$6)",[crypto.randomUUID(),uid,-amount,reason,refType,refId]);
  return Number(d.rows[0].balance||0);
}
async function buyDiamondCosmetic(auth,input){
  const type=String(input.type||""),key=String(input.key||""),item=shopCatalog().find(x=>x.type===type&&x.key===key);
  if(!item)throw new Error("Élément de boutique inconnu.");
  const uid=String(auth.user.id),price=diamondPriceFor(item);
  const unlocks=await getDiamondUnlocks(auth);
  if(!unlocks.has(type+":"+key)&&!isCmdOwner(auth)){
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      await spendDiamonds(client,uid,price,"Achat "+item.label,"shop_item",type+":"+key);
      await client.query("INSERT INTO cmd_shop_unlocks(user_id,item_type,item_key,source) VALUES($1,$2,$3,'diamonds') ON CONFLICT(user_id,item_type,item_key) DO NOTHING",[uid,type,key]);
      await client.query("COMMIT");
    }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
  }else if(isCmdOwner(auth)){
    await pool.query("INSERT INTO cmd_shop_unlocks(user_id,item_type,item_key,source) VALUES($1,$2,$3,'owner') ON CONFLICT(user_id,item_type,item_key) DO NOTHING",[uid,type,key]);
  }
  return installShopItem(auth,{type,key});
}
async function addPremiumDays(auth,days,provider,planId){
  if(isCmdOwner(auth))return {ok:true,owner:true,state:await getPremiumState(auth)};
  const uid=String(auth.user.id),r=await pool.query("SELECT current_period_end FROM cmd_premium_subscriptions WHERE user_id=$1 LIMIT 1",[uid]);
  const current=r.rows[0]?.current_period_end?new Date(r.rows[0].current_period_end).getTime():0;
  const base=Math.max(Date.now(),Number.isFinite(current)?current:0),until=new Date(base+Number(days)*86400000);
  await pool.query("INSERT INTO cmd_premium_subscriptions(user_id,provider,plan_id,status,verified_at,current_period_end,updated_at) VALUES($1,$2,$3,'active',NOW(),$4,NOW()) ON CONFLICT(user_id) DO UPDATE SET provider=EXCLUDED.provider,plan_id=EXCLUDED.plan_id,status='active',verified_at=NOW(),current_period_end=EXCLUDED.current_period_end,updated_at=NOW()",[uid,provider,planId,until]);
  return {ok:true,currentPeriodEnd:until.toISOString()};
}
async function buyPremiumWithDiamonds(auth,input){
  const option=String(input.option||"1m"),days=option==="3d"?3:31,price=option==="3d"?DIAMOND_PRICES.premium_3d:DIAMOND_PRICES.premium_1m;
  if(isCmdOwner(auth))return addPremiumDays(auth,days,"owner","owner_lifetime");
  const uid=String(auth.user.id),client=await pool.connect();
  try{
    await client.query("BEGIN");
    const balance=await spendDiamonds(client,uid,price,(option==="3d"?"3 jours":"1 mois")+" CMD Sphere Premium","premium",option);
    await client.query("COMMIT");
    const out=await addPremiumDays(auth,days,"diamonds","diamonds_"+option);
    return {...out,balance,price};
  }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
}
async function buyDiamondPack(auth){
  const pack=[["decoration","neon"],["effect","aurora"],["nameplate","cosmic"]];
  const uid=String(auth.user.id),price=DIAMOND_PRICES.pack_infinite;
  if(!isCmdOwner(auth)){
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      await spendDiamonds(client,uid,price,"Pack Tourbillon infini","shop_pack","infinite");
      for(const [type,key] of pack)await client.query("INSERT INTO cmd_shop_unlocks(user_id,item_type,item_key,source) VALUES($1,$2,$3,'diamonds') ON CONFLICT(user_id,item_type,item_key) DO NOTHING",[uid,type,key]);
      await client.query("COMMIT");
    }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
  }else{
    for(const [type,key] of pack)await pool.query("INSERT INTO cmd_shop_unlocks(user_id,item_type,item_key,source) VALUES($1,$2,$3,'owner') ON CONFLICT(user_id,item_type,item_key) DO NOTHING",[uid,type,key]);
  }
  return {ok:true,price,items:pack};
}
function rewardOfferUrl(v){
  const raw=String(v||"").trim();if(!raw)return null;
  try{const u=new URL(raw);if(u.protocol!=="https:"&&u.protocol!=="http:")throw new Error();return u.toString()}catch{throw new Error("Lien de mission invalide.")}
}
async function createRewardOffer(auth,input){
  if(!isCmdOwner(auth))throw new Error("Seul le propriétaire CMD peut créer des quêtes Diamants.");
  const kind=String(input.kind||"");if(kind!=="video"&&kind!=="game")throw new Error("Type invalide.");
  const title=safeText(input.title,120);if(!title)throw new Error("Titre requis.");
  const description=safeText(input.description,500);
  const reward=Math.max(1,Math.min(1000000,Number(input.rewardDiamonds)||0));
  const minSeconds=Math.max(10,Math.min(604800,Number(input.minSeconds)||10));
  const cooldown=Math.max(0,Math.min(2592000,Number(input.cooldownSeconds)||0));
  const maxClaims=input.maxClaimsPerUser==null||input.maxClaimsPerUser===""?null:Math.max(1,Math.min(10000,Number(input.maxClaimsPerUser)||1));
  const id=crypto.randomUUID();
  await pool.query("INSERT INTO cmd_reward_offers(id,kind,title,description,reward_diamonds,min_seconds,launch_url,provider,repeatable,cooldown_seconds,max_claims_per_user,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,'cmd',$8,$9,$10,$11)",[id,kind,title,description,reward,minSeconds,rewardOfferUrl(input.launchUrl),Boolean(input.repeatable),cooldown,maxClaims,String(auth.user.id)]);
  return {ok:true,id};
}
async function setRewardOfferActive(auth,input){
  if(!isCmdOwner(auth))throw new Error("Seul le propriétaire CMD peut gérer les quêtes Diamants.");
  await pool.query("UPDATE cmd_reward_offers SET active=$2,updated_at=NOW() WHERE id=$1",[String(input.id||""),Boolean(input.active)]);
  return {ok:true};
}
async function listRewardOffers(auth,includeInactive=false){
  const uid=String(auth.user.id),allowInactive=Boolean(includeInactive&&isCmdOwner(auth));
  const r=await pool.query("SELECT o.*,(SELECT COUNT(*)::int FROM cmd_reward_sessions s WHERE s.offer_id=o.id AND s.user_id=$1 AND s.status='claimed') AS my_claims,(SELECT MAX(s.claimed_at) FROM cmd_reward_sessions s WHERE s.offer_id=o.id AND s.user_id=$1 AND s.status='claimed') AS last_claimed_at FROM cmd_reward_offers o WHERE ($2::boolean=TRUE OR o.active=TRUE) ORDER BY o.active DESC,o.created_at DESC",[uid,allowInactive]);
  return r.rows.map(o=>{
    const last=o.last_claimed_at?new Date(o.last_claimed_at).getTime():0,remaining=Math.max(0,last+Number(o.cooldown_seconds||0)*1000-Date.now()),claims=Number(o.my_claims||0),max=o.max_claims_per_user==null?null:Number(o.max_claims_per_user);
    return {id:String(o.id),kind:o.kind,title:o.title,description:o.description||"",rewardDiamonds:Number(o.reward_diamonds),minSeconds:Number(o.min_seconds),launchUrl:o.launch_url||null,repeatable:Boolean(o.repeatable),cooldownSeconds:Number(o.cooldown_seconds||0),maxClaimsPerUser:max,active:Boolean(o.active),myClaims:claims,cooldownRemainingMs:remaining,available:Boolean(o.active)&&(Boolean(o.repeatable)||claims===0)&&(!max||claims<max)&&remaining<=0};
  });
}
async function startRewardSession(auth,input){
  const offerId=String(input.offerId||""),offer=(await listRewardOffers(auth)).find(x=>x.id===offerId);
  if(!offer||!offer.available)throw new Error("Cette quête n'est pas disponible.");
  const sid=crypto.randomUUID();
  await pool.query("INSERT INTO cmd_reward_sessions(id,offer_id,user_id,status,watched_seconds) VALUES($1,$2,$3,'started',0)",[sid,offerId,String(auth.user.id)]);
  return {ok:true,sessionId:sid,offer};
}
async function heartbeatRewardSession(auth,input){
  const sid=String(input.sessionId||""),uid=String(auth.user.id);
  const r=await pool.query("SELECT * FROM cmd_reward_sessions WHERE id=$1 AND user_id=$2 AND status='started' LIMIT 1",[sid,uid]);
  const row=r.rows[0];if(!row)throw new Error("Session introuvable.");
  const delta=Math.max(0,Math.min(15,Math.floor((Date.now()-new Date(row.last_heartbeat_at).getTime())/1000)));
  const u=await pool.query("UPDATE cmd_reward_sessions SET watched_seconds=watched_seconds+$2,last_heartbeat_at=NOW() WHERE id=$1 RETURNING watched_seconds",[sid,delta]);
  return {ok:true,seconds:Number(u.rows[0]?.watched_seconds||0)};
}

const TURNSTILE_SITE_KEY=String(process.env.CF_TURNSTILE_SITE_KEY||"").trim();
const TURNSTILE_SECRET=String(process.env.CF_TURNSTILE_SECRET||"").trim();
function rewardHumanMode(){
  if(TURNSTILE_SITE_KEY&&TURNSTILE_SECRET)return "turnstile";
  if(TURNSTILE_SITE_KEY||TURNSTILE_SECRET)return "unconfigured";
  return "challenge";
}
function rewardAnswerHash(id,answer){
  const secret=String(process.env.OAUTH_SIGNING_SECRET||process.env.CMD_MCP_SECRET||"cmd-local-human-challenge");
  return crypto.createHmac("sha256",secret).update(String(id)+":"+String(answer)).digest("hex");
}
async function rewardHumanChallenge(auth,input){
  const sid=String(input.sessionId||""),uid=String(auth.user.id),mode=rewardHumanMode();
  if(mode==="unconfigured")throw new Error("Vérification humaine en cours de configuration.");
  const r=await pool.query("SELECT id FROM cmd_reward_sessions WHERE id=$1 AND user_id=$2 AND status='started' LIMIT 1",[sid,uid]);
  if(!r.rows[0])throw new Error("Session de quête introuvable.");
  if(mode==="turnstile")return {ok:true,mode,siteKey:TURNSTILE_SITE_KEY};
  const prev=await pool.query("SELECT id,challenge_text,expires_at FROM cmd_reward_human_challenges WHERE session_id=$1 AND user_id=$2 AND solved_at IS NULL AND attempts < 3 AND expires_at>NOW() ORDER BY created_at DESC LIMIT 1",[sid,uid]);
  if(prev.rows[0])return {ok:true,mode,challengeId:String(prev.rows[0].id),question:prev.rows[0].challenge_text,expiresAt:prev.rows[0].expires_at};
  const a=crypto.randomInt(3,20),b=crypto.randomInt(3,20),id=crypto.randomUUID(),question="Combien font "+a+" + "+b+" ?";
  const expires=new Date(Date.now()+5*60*1000);
  await pool.query("INSERT INTO cmd_reward_human_challenges(id,session_id,user_id,challenge_text,answer_hash,expires_at) VALUES($1,$2,$3,$4,$5,$6)",[id,sid,uid,question,rewardAnswerHash(id,a+b),expires]);
  return {ok:true,mode,challengeId:id,question,expiresAt:expires.toISOString()};
}
async function verifyRewardHuman(auth,input){
  const mode=rewardHumanMode(),sid=String(input.sessionId||""),uid=String(auth.user.id);
  if(mode==="unconfigured")throw new Error("Vérification humaine indisponible : complète la configuration.");
  if(mode==="turnstile"){
    const token=String(input.turnstileToken||"");
    if(!token||token.length>3000)throw new Error("Valide le contrôle anti-robot pour récupérer tes diamants.");
    const body=new URLSearchParams({secret:TURNSTILE_SECRET,response:token,idempotency_key:crypto.randomUUID()});
    let result;
    try{
      const response=await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify",{method:"POST",body,signal:AbortSignal.timeout(9000)});
      if(!response.ok)throw new Error("Vérification externe indisponible.");
      result=await response.json();
    }catch{throw new Error("Impossible de vérifier que tu es humain. Réessaie.");}
    if(result?.success!==true)throw new Error("Vérification humaine échouée. Réessaie.");
    return true;
  }
  const cid=String(input.challengeId||"");
  if(!/^[0-9a-f-]{36}$/i.test(cid))throw new Error("Effectue la vérification humaine.");
  const answer=String(input.humanAnswer??"").trim();
  if(!/^\d{1,3}$/.test(answer))throw new Error("Entre le résultat de la vérification.");
  const wanted=rewardAnswerHash(cid,Number(answer));
  const r=await pool.query("UPDATE cmd_reward_human_challenges SET attempts=attempts+1,solved_at=CASE WHEN answer_hash=$4 THEN NOW() ELSE NULL END WHERE id=$1 AND session_id=$2 AND user_id=$3 AND solved_at IS NULL AND expires_at>NOW() AND attempts<3 RETURNING solved_at,attempts",[cid,sid,uid,wanted]);
  if(!r.rows[0])throw new Error("Défi expiré ou déjà utilisé. Recommence la vérification.");
  if(!r.rows[0].solved_at)throw new Error(r.rows[0].attempts>=3?"Trop de réponses incorrectes. Recommence.":"Réponse incorrecte, réessaie.");
  return true;
}
async function claimRewardSession(auth,input){
  await verifyRewardHuman(auth,input);
  const sid=String(input.sessionId||""),uid=String(auth.user.id),client=await pool.connect();
  try{
    await client.query("BEGIN");
    const r=await client.query("SELECT s.*,o.reward_diamonds,o.min_seconds,o.active,o.repeatable,o.cooldown_seconds,o.max_claims_per_user,o.title FROM cmd_reward_sessions s JOIN cmd_reward_offers o ON o.id=s.offer_id WHERE s.id=$1 AND s.user_id=$2 FOR UPDATE",[sid,uid]);
    const row=r.rows[0];if(!row||row.status!=="started")throw new Error("Quête introuvable.");
    if(!row.active)throw new Error("Quête désactivée.");
    if(Number(row.watched_seconds)<Number(row.min_seconds))throw new Error("La durée demandée n'est pas encore atteinte.");
    const stats=await client.query("SELECT COUNT(*)::int AS n,MAX(claimed_at) AS last FROM cmd_reward_sessions WHERE offer_id=$1 AND user_id=$2 AND status='claimed'",[row.offer_id,uid]);
    const claims=Number(stats.rows[0]?.n||0),last=stats.rows[0]?.last?new Date(stats.rows[0].last).getTime():0;
    if(!row.repeatable&&claims>0)throw new Error("Quête déjà utilisée.");
    if(row.max_claims_per_user!=null&&claims>=Number(row.max_claims_per_user))throw new Error("Limite atteinte.");
    if(last&&Date.now()<last+Number(row.cooldown_seconds||0)*1000)throw new Error("Quête encore en recharge.");
    const amount=Number(row.reward_diamonds);
    await client.query("INSERT INTO cmd_diamond_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING",[uid]);
    const w=await client.query("UPDATE cmd_diamond_wallets SET balance=balance+$2,updated_at=NOW() WHERE user_id=$1 RETURNING balance",[uid,amount]);
    await client.query("UPDATE cmd_reward_sessions SET status='claimed',claimed_at=NOW() WHERE id=$1",[sid]);
    await client.query("INSERT INTO cmd_diamond_ledger(id,user_id,amount,reason,ref_type,ref_id) VALUES($1,$2,$3,$4,'reward_offer',$5)",[crypto.randomUUID(),uid,amount,"Récompense : "+String(row.title||"Quête"),String(row.offer_id)]);
    await client.query("COMMIT");
    return {ok:true,diamonds:amount,balance:Number(w.rows[0]?.balance||0)};
  }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
}



function cmdSeasonInfo(){
 const start=Date.UTC(2026,9,16),length=30*86400000,now=Date.now(),index=Math.max(0,Math.floor((now-start)/length));
 const ends=new Date(start+(index+1)*length).toISOString(),season=index+1,day=Math.min(30,Math.max(1,Math.floor((now-(start+index*length))/86400000)+1));
 const eligible=shopCatalog().filter(x=>["frame","effect","decoration"].includes(x.type));
 const rewards=Array.from({length:30},(_,n)=>{const free=eligible[(index*13+n*7)%eligible.length],paid=eligible[(index*17+n*7+3)%eligible.length];return {day:n+1,free:{type:free.type,key:free.key,label:free.label,icon:free.icon},premium:{type:paid.type,key:paid.key,label:paid.label,icon:paid.icon}}});
 for(const entry of rewards){if(entry.day%3===0)entry.free={type:"stars",amount:20+entry.day*2,label:(20+entry.day*2)+" étoiles cyan",icon:"★"};if(entry.day%2===0)entry.premium={type:"stars",amount:100+entry.day*5,label:(100+entry.day*5)+" étoiles cyan",icon:"★"};}return {season,ends,day,rewards};
}
async function cmdSeasonVisit(auth,season){
 await pool.query("CREATE TABLE IF NOT EXISTS cmd_season_attendance(user_id TEXT NOT NULL,season INTEGER NOT NULL,visit_date DATE NOT NULL,visited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(user_id,season,visit_date))");
 const uid=String(auth.user.id);
 await pool.query("INSERT INTO cmd_season_attendance(user_id,season,visit_date) VALUES($1,$2,(NOW() AT TIME ZONE 'Europe/Paris')::date) ON CONFLICT DO NOTHING",[uid,season.season]);
 const v=await pool.query("SELECT COUNT(*)::int AS n FROM cmd_season_attendance WHERE user_id=$1 AND season=$2",[uid,season.season]);
 return Math.min(30,Number(v.rows[0]?.n||0));
}
async function cmdSeasonPurchaseStatus(auth,season){
 await pool.query("CREATE TABLE IF NOT EXISTS cmd_season_purchases(user_id TEXT NOT NULL,season INTEGER NOT NULL,price BIGINT NOT NULL,purchased_at TIMESTAMPTZ DEFAULT NOW(),PRIMARY KEY(user_id,season))");
 if(isCmdOwner(auth))return true;
 const result=await pool.query("SELECT 1 FROM cmd_season_purchases WHERE user_id=$1 AND season=$2",[String(auth.user.id),season.season]);
 return result.rowCount>0;
}
async function cmdBuySeasonPass(auth){
 const season=cmdSeasonInfo(),uid=String(auth.user.id),price=9000;
 if(isCmdOwner(auth))return {ok:true,alreadyOwned:true,season:season.season};
 await cmdSeasonPurchaseStatus(auth,season);
 const client=await pool.connect();
 try{
 await client.query("BEGIN");
 await client.query("INSERT INTO cmd_diamond_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING",[uid]);
 const wallet=await client.query("SELECT balance FROM cmd_diamond_wallets WHERE user_id=$1 FOR UPDATE",[uid]);
 const existing=await client.query("SELECT 1 FROM cmd_season_purchases WHERE user_id=$1 AND season=$2",[uid,season.season]);
 if(existing.rowCount){await client.query("COMMIT");return {ok:true,alreadyOwned:true,season:season.season,balance:Number(wallet.rows[0].balance)}}
 if(Number(wallet.rows[0].balance)<price){await client.query("ROLLBACK");throw Error("Solde insuffisant : 9 000 étoiles cyan nécessaires")}
 await client.query("UPDATE cmd_diamond_wallets SET balance=balance-$2,updated_at=NOW() WHERE user_id=$1",[uid,price]);
 await client.query("INSERT INTO cmd_season_purchases(user_id,season,price) VALUES($1,$2,$3)",[uid,season.season,price]);
 await client.query("INSERT INTO cmd_diamond_ledger(id,user_id,amount,reason,ref_type,ref_id) VALUES($1,$2,$3,$4,$5,$6)",[crypto.randomUUID(),uid,-price,"Achat passe de saison "+season.season,"season_pass",String(season.season)]);
 await client.query("COMMIT");return {ok:true,season:season.season,price,balance:Number(wallet.rows[0].balance)-price};
 }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
}
function cmdSeasonRewardArt(v){
 const type=String(v.type||""),key=String(v.key||"");
 if(type==="stars")return '<svg class="cmd-season-real-star" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><defs><radialGradient id="cmdSeasonStarCyan"><stop stop-color="#e2ffff"/><stop offset=".45" stop-color="#58f3ff"/><stop offset="1" stop-color="#04a6df"/></radialGradient></defs><path d="M24 3l5.9 13.2L44 18l-10.4 9.8L36.3 42 24 35.2 11.7 42l2.7-14.2L4 18l14.1-1.8z" fill="url(#cmdSeasonStarCyan)" stroke="#99faff" stroke-width="1.25"/></svg>';
 const group=type==="decoration"?"avatar":type;
 if(!["frame","avatar","effect"].includes(group)||!/^[a-z0-9-]{1,60}$/.test(key))return '<span class="cmd-season-art-fallback" aria-hidden="true">★</span>';
 const src="/cmd-art/"+group+"/"+key+".svg?v=20261016seasonphoto";
 return '<img class="cmd-season-art" loading="lazy" decoding="async" alt="" src="'+src+'" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span hidden class="cmd-season-art-fallback" aria-hidden="true">★</span>';
}
function cmdSeasonPassHtml(){
 const s=cmdSeasonInfo();
 return '<section class="cmd-level-panel" id="cmdLevelPanel"><div><b>🏆 Mon niveau <span id="cmdLevelNumber">1</span></b> <span id="cmdLevelXp">0 XP</span></div><div class="cmd-level-progress"><span id="cmdLevelFill"></span></div><div id="cmdLevelChests"></div></section><section class="cmd-season-pass" aria-label="Passe de saison"><div class="cmd-season-head"><div><span class="cmd-season-kicker">★ CMD SPHERE · SAISON '+s.season+'</span><h2>Passe de saison <span class="cmd-season-price">9 000 <span class="cmd-season-star">★</span></span></h2><button id="cmdBuySeasonPass" class="cmd-season-buy" type="button">Acheter le passe</button></div><span class="cmd-season-count" id="cmdSeasonCountdown" data-season="'+s.season+'">Jour '+s.day+'/30</span></div><div class="cmd-season-legend"><span>◆ GRATUIT</span><span>✦ PREMIUM</span><small>Fais glisser les paliers →</small></div><div class="cmd-season-track" role="list">'+s.rewards.map(x=>'<article class="cmd-season-day '+(x.day===s.day?"current":"")+'" role="listitem" aria-label="Jour '+x.day+'"><b class="cmd-season-level">'+x.day+'</b>'+[["free",x.free],["premium",x.premium]].map(([tier,v])=>'<div class="cmd-season-reward '+tier+'" title="'+escHtml(v.label)+'"><span class="cmd-season-icon '+(v.type==="stars"?"star":"")+'">'+cmdSeasonRewardArt(v)+'</span><strong>'+escHtml(v.type==="stars"?String(v.amount)+" ★":v.label)+'</strong><button data-season-day="'+x.day+'" data-season-tier="'+tier+'" type="button" '+(x.day>s.day?"disabled":"")+'>'+(x.day>s.day?"🔒":"Récupérer")+'</button></div>').join("")+'</article>').join("")+'</div></section>';
}
const CMD_SEASON_CSS='<style>.cmd-season-icon{display:flex;align-items:center;justify-content:center;width:46px;height:41px;overflow:hidden;position:relative}.cmd-season-art{display:block;width:100%;height:100%;object-fit:contain;filter:none;animation:none}.cmd-season-real-star{display:block;width:29px;height:29px;filter:drop-shadow(0 0 6px #00dfff)}.cmd-season-art-fallback{color:#5eefff;font-size:22px}.cmd-season-reward .cmd-season-art[hidden],.cmd-season-art-fallback[hidden]{display:none!important}@media(prefers-reduced-motion:no-preference){.cmd-season-reward.current .cmd-season-art{animation:cmdSeasonArtFloat 4s ease-in-out infinite}@keyframes cmdSeasonArtFloat{50%{transform:translateY(-2px)}}}.cmd-season-buy{padding:5px 10px;margin:3px 0 3px 8px;border-radius:8px;border:1px solid #00dfff;background:#1d1535;color:#6febff;font-size:11px;font-weight:850;cursor:pointer}.cmd-season-buy:disabled{opacity:.75;cursor:default}.cmd-level-panel{background:linear-gradient(120deg,#15152b,#101d2c);border:1px solid #27c8f388;padding:10px;border-radius:12px;margin:8px 0;color:#ebfaff;font-size:12px}.cmd-level-panel>div:first-child{display:flex;justify-content:space-between;gap:10px}.cmd-level-progress{height:7px;border-radius:8px;background:#334253;margin:9px 0;overflow:hidden}.cmd-level-progress span{display:block;background:linear-gradient(90deg,#00d7ff,#974efb);width:0;height:100%;transition:width .3s}.cmd-level-chest{background:linear-gradient(#502a80,#122b42);color:white;border:1px solid #33dfff;border-radius:10px;padding:9px 13px;margin:4px;font-size:13px;font-weight:800;cursor:pointer}.cmd-level-chest:before{content:"🎁 ";font-size:20px}.cmd-season-pass{margin:7px 0 12px;padding:9px 10px;border:1px solid #24d8f577;border-radius:13px;background:linear-gradient(130deg,#101d2b,#1a1028);color:#effbff}.cmd-season-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.cmd-season-head h2{font-size:16px;margin:2px 0}.cmd-season-kicker,.cmd-season-count{font-size:11px;color:#65e8ff;font-weight:900}.cmd-season-price{display:inline-flex;gap:4px;align-items:center;font-size:12px;margin-left:7px}.cmd-season-star,.cmd-season-icon.star{color:#00dfff!important;text-shadow:0 0 9px #00bfff;font-size:17px}.cmd-season-legend{display:flex;align-items:center;gap:12px;margin:7px 0 3px;font-size:10px;font-weight:900;color:#52ddef}.cmd-season-legend span:nth-child(2){color:#dcacff}.cmd-season-legend small{margin-left:auto;color:#95adba;font-size:10px}.cmd-season-track{display:flex;gap:3px;overflow-x:auto;padding:5px 1px 8px;scroll-snap-type:x proximity;scrollbar-color:#3adaf5 transparent}.cmd-season-day{flex:0 0 79px;scroll-snap-align:start;border:1px solid #416071;border-radius:7px 7px 3px 3px;background:#111b25;display:grid;grid-template-rows:25px 99px 99px;gap:2px;padding:3px}.cmd-season-day.current{border-color:#68edff;box-shadow:0 0 0 1px #00dfffaa}.cmd-season-level{font-size:13px;text-align:center;color:#e9faff;background:#23313b;border-radius:4px;padding:3px}.cmd-season-reward{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:3px;padding:4px 2px;border:1px solid #1e4652;background:linear-gradient(#25363e,#12212c);min-width:0}.cmd-season-reward.premium{border-color:#78538b;background:linear-gradient(#31213c,#20152e)}.cmd-season-icon{font-size:25px;line-height:1.1;filter:drop-shadow(0 0 3px #61dcff)}.cmd-season-icon:not(.star){color:inherit!important;text-shadow:none}.cmd-season-reward strong{font-size:9px;line-height:1.12;max-width:100%;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:20px}.cmd-season-reward button{font-size:9px;font-weight:850;background:#22d3f0;color:#08202a;border:0;border-radius:5px;padding:4px 3px;max-width:100%;cursor:pointer}.cmd-season-reward button:disabled{opacity:.5;cursor:default}@media(min-width:900px){.cmd-season-day{flex-basis:88px;grid-template-rows:25px 103px 103px}.cmd-season-icon{font-size:28px}}</style>';
const CMD_SEASON_JS='<script>(async()=>{try{const r=await fetch("/api/levels/me");if(!r.ok)return;const d=await r.json();document.getElementById("cmdLevelNumber").textContent=d.level;document.getElementById("cmdLevelXp").textContent=d.xpInLevel+" / "+d.xpForNext+" XP";document.getElementById("cmdLevelFill").style.width=Math.min(100,100*d.xpInLevel/d.xpForNext)+"%";const area=document.getElementById("cmdLevelChests");for(const lvl of d.pendingChests||[]){const b=document.createElement("button");b.className="cmd-level-chest";b.textContent="Coffre niveau "+lvl;b.onclick=async()=>{b.disabled=true;try{const r=await fetch("/api/levels/chest/open",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({level:lvl})});const q=await r.json();if(!r.ok)throw Error(q.error||"Coffre indisponible");b.textContent="★ +"+q.reward+" étoiles cyan !";b.style.color="#00dfff";setTimeout(()=>b.remove(),4500)}catch(e){alert(e.message);b.disabled=false}};area.appendChild(b)}}catch(e){}})();document.querySelectorAll("[data-season-day]").forEach(b=>b.addEventListener("click",async()=>{b.disabled=true;try{const r=await fetch("/api/season-pass/claim",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({day:Number(b.dataset.seasonDay),tier:b.dataset.seasonTier})});const d=await r.json();if(!r.ok)throw Error(d.error||"Récompense indisponible");b.textContent="Obtenu ✓"}catch(e){alert(e.message);b.disabled=false}}));(async()=>{try{const r=await fetch("/api/season-pass/status");if(!r.ok)return;const d=await r.json();const buy=document.getElementById("cmdBuySeasonPass");if(buy){buy.textContent=d.purchased?"Passe acheté ✓":"Acheter le passe · 9 000 ★";buy.disabled=!!d.purchased;buy.onclick=async()=>{if(!confirm("Acheter le passe Premium de cette saison pour 9 000 étoiles cyan ?"))return;buy.disabled=true;try{const r=await fetch("/api/season-pass/buy",{method:"POST",headers:{"content-type":"application/json"},body:"{}"});const j=await r.json();if(!r.ok)throw Error(j.error||"Achat indisponible");buy.textContent="Passe acheté ✓";document.querySelectorAll(".cmd-season-reward.premium button").forEach(x=>{if(x.textContent==="Premium requis")x.textContent="Récupérer"})}catch(e){alert(e.message);buy.disabled=false}}}for(const c of d.claimed||[]){const b=Array.from(document.querySelectorAll("[data-season-day][data-season-tier]")).find(x=>Number(x.dataset.seasonDay)===Number(c.day)&&x.dataset.seasonTier===c.tier);if(b){b.disabled=true;b.textContent="Obtenu ✓"}}document.querySelectorAll("[data-season-day]").forEach(b=>{const n=Number(b.dataset.seasonDay);if(n>d.day){b.disabled=true;b.textContent="🔒"}else if(!b.textContent.includes("Obtenu")){b.disabled=false;b.textContent="Récupérer"}});document.querySelectorAll(".cmd-season-day").forEach((el,i)=>el.classList.toggle("current",i+1===d.day));const el=document.getElementById("cmdSeasonCountdown");if(el)el.textContent=d.day+"/30 connexions · fin "+new Date(d.ends).toLocaleDateString("fr-FR")}catch{}})();setInterval(async()=>{try{const r=await fetch("/api/season-pass/status",{cache:"no-store"});if(!r.ok)return;const d=await r.json();const el=document.getElementById("cmdSeasonCountdown");if(el&&Number(el.dataset.season)!==Number(d.season))location.reload()}catch(e){}},60000);</script>';
function shopPage(auth,installed,premium={active:false,owner:false,boosts:[],boostUsed:0},guilds=[],pending=[],codes=[],unlocks=new Set()){
  const items=shopCatalog(),groups=[...new Set(items.map(x=>x.group))];
  const content=groups.map(group=>'<section class="cmd-shop-group" data-group="'+escHtml(group)+'"><h2>'+escHtml(group)+'</h2><div class="grid">'+items.filter(x=>x.group===group).map(x=>{
    const yes=installed.has(x.type+":"+x.key),pro=premiumItem(x),locked=pro&&!premium.active&&!unlocks.has(x.type+":"+x.key);
    return '<article class="item '+(pro?'premiumItem':'')+'" data-search="'+escHtml((x.label+' '+x.type+' '+x.group).toLowerCase())+'" data-tier="'+(pro?'premium':'free')+'">'+shopPreviewHtml(x)+'<div class="itemLine"><b>'+escHtml(x.label)+'</b>'+(pro?'<span class="proPill">PREMIUM</span>':'<span class="freePill">GRATUIT</span>')+'</div><small>'+(pro?'Collection CMD Sphere Premium':'Accessible gratuitement à tous')+'</small><button type="button" class="cmd-shop-preview-btn" aria-label="Aperçu de '+escHtml(x.label)+'">👁 Aperçu</button><button data-type="'+escHtml(x.type)+'" data-key="'+escHtml(x.key)+'" '+(locked?'disabled':'')+'>'+(locked?'Premium requis':(yes?'Réinstaller':'Installer'))+'</button></article>';
  }).join("")+'</div></section>').join("");

  const boostMap={};for(const b of premium.boosts||[]){(boostMap[String(b.guildId)]??=[]).push(b)}
  const boostCards=(guilds||[]).map(g=>{
    const mine=boostMap[String(g.id)]||[],total=Number(g.boost_count||0);
    const founderOwned=Boolean(premium.owner&&g.founder_auto_boost&&String(g.owner_user_id)===String(auth.user.id));
    return '<article class="boostCard"><div><b>'+escHtml(g.name||"Serveur")+'</b><small><span class="cyan">★</span> '+total+' boost'+(total>1?'s':'')+(founderOwned?' · 👑 Boost fondateur permanent':'')+'</small></div><div class="boostBtns">'+(founderOwned?'<span class="cyan" style="font-weight:900">★ AUTO À VIE</span>':'<button class="boostAdd" data-guild="'+escHtml(g.id)+'" '+(!premium.active?'disabled':'')+'>★ Booster</button>')+(mine.length?'<button class="boostRemove" data-id="'+escHtml(mine[0].id)+'">Retirer mon boost manuel</button>':'')+'</div></article>';
  }).join("")||'<p class="muted">Aucun serveur CMD Sphere disponible.</p>';

  const premiumStatus=premium.owner
    ? '<div class="statusCard owner"><div class="bigStar">★</div><div><b>PROPRIÉTAIRE CMD</b><h2>Premium gratuit à vie</h2><p>Toute la boutique Premium est débloquée. Tous tes serveurs CMD Sphere sont boostés automatiquement à vie.</p><span class="cyan">★ ★ ★ ★ ★ ∞</span></div></div>'
    : premium.active
      ? '<div class="statusCard active"><div class="bigStar">★</div><div><b>CMD SPHERE PREMIUM</b><h2>Premium actif</h2><p>'+escHtml(premium.planId||"Premium")+(premium.currentPeriodEnd?' · jusqu’au '+new Date(premium.currentPeriodEnd).toLocaleDateString("fr-FR"):'')+'</p><strong class="cyan">'+Math.max(0,3-Number(premium.boostUsed||0))+'/3 boosts disponibles</strong></div></div>'
      : '<div class="plans"><article class="plan"><span class="bigStar">★</span><h2>Premium mensuel</h2><strong>5 € <small>/ mois</small></strong><p>3 boosts serveur ★ bleu cyan + collections Premium.</p><a href="'+PAYPAL_ME_URL+'/5" target="_blank" rel="noopener" class="paypal">Payer 5 € avec PayPal</a><button class="claim" data-plan="monthly">J’ai payé</button></article><article class="plan annual"><span class="save">2 mois offerts</span><span class="bigStar">★</span><h2>Premium annuel</h2><strong>50 € <small>/ an</small></strong><p>3 boosts serveur ★ bleu cyan + Premium pendant 1 an.</p><a href="'+PAYPAL_ME_URL+'/50" target="_blank" rel="noopener" class="paypal">Payer 50 € avec PayPal</a><button class="claim" data-plan="annual">J’ai payé</button></article></div>';

  const pendingHtml=premium.owner?'<section class="adminBox"><h2>💳 Paiements PayPal à valider</h2>'+(pending.length?pending.map(p=>'<div class="adminRow"><div><b>'+escHtml(p.displayName||p.username||"Utilisateur")+'</b><small>'+escHtml(p.planId||"")+' · Réf. '+escHtml(p.reference||"")+'</small></div><button class="approve" data-user="'+escHtml(p.userId)+'">✓ Activer</button><button class="reject" data-user="'+escHtml(p.userId)+'">✕</button></div>').join(""):'<p class="muted">Aucun paiement en attente.</p>')+'</section>':"";

  const codeManager=premium.owner?'<section class="adminBox"><h2>🎁 Codes Premium récompense</h2><p class="muted">Seul ton compte propriétaire peut créer des codes.</p><div class="codeCreate"><select id="codeMonths"><option value="1">1 mois</option><option value="2">2 mois</option><option value="3">3 mois</option></select><input id="codeUses" type="number" min="1" value="1" placeholder="Utilisations"><input id="codeCustom" placeholder="Code personnalisé (facultatif)"><button id="createCode">Générer</button></div><div class="codeList">'+(codes.length?codes.map(c=>'<div class="codeRow"><code>'+escHtml(c.code)+'</code><span>'+Number(c.months)+' mois · '+Number(c.uses)+'/'+Number(c.max_uses)+'</span><button class="disableCode" data-id="'+escHtml(c.id)+'" '+(!c.active?'disabled':'')+'>'+(c.active?'Désactiver':'Désactivé')+'</button></div>').join(""):'<p class="muted">Aucun code créé.</p>')+'</div></section>':"";

  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Boutique · CMD Sphere</title><link rel="stylesheet" href="/cmd-premium-art.css?v=20261016photo1"><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#111214;color:#fff;font-family:system-ui}.top{position:sticky;top:0;z-index:5;background:#1e1f22ee;border-bottom:1px solid #ffffff10;padding:14px 16px;display:flex;align-items:center;gap:12px}.top a{color:#fff;text-decoration:none}.wrap{max-width:1080px;margin:auto;padding:18px 16px 90px}.hero{background:radial-gradient(circle at 85% 0,#22d3ee44,transparent 26%),linear-gradient(135deg,#4c1d95,#7e22ce,#1d4ed8);padding:24px;border-radius:22px;border:1px solid #ffffff18}.hero h1{margin:0 0 8px}.hero p{margin:0;color:#eee}.plans{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 0}.plan,.statusCard,.adminBox,.boostSection{background:#1e1f22;border:1px solid #ffffff14;border-radius:18px;padding:18px}.plan{position:relative}.plan.annual{border-color:#22d3ee66}.plan strong{font-size:32px;display:block;margin:8px 0}.plan strong small{font-size:14px;color:#b5bac1}.save{display:inline-block;background:#083344;color:#67e8f9;padding:5px 9px;border-radius:999px;font-size:11px;font-weight:900}.bigStar{color:#22d3ee;text-shadow:0 0 18px #22d3ee;font-size:34px}.paypal,.claim,.boostAdd,.boostRemove,.approve,.reject,.codeCreate button,.disableCode{border:0;border-radius:10px;padding:10px 12px;font-weight:900;cursor:pointer;text-decoration:none}.paypal{display:inline-flex;background:#0070ba;color:#fff;margin-right:6px}.claim,.boostRemove,.disableCode{background:#35373c;color:#fff}.boostAdd{background:#0891b2;color:#fff}.approve{background:#248046;color:#fff}.reject{background:#da373c;color:#fff}.statusCard{display:flex;gap:16px;align-items:center;margin:16px 0;background:linear-gradient(135deg,#28143a,#0e3440)}.statusCard.owner{border-color:#22d3ee66}.cyan{color:#22d3ee;text-shadow:0 0 10px #22d3ee}.muted{color:#b5bac1}.boostSection{margin:16px 0}.boostCard{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px;border-bottom:1px solid #ffffff0c}.boostCard:last-child{border:0}.boostCard small{display:block;color:#b5bac1}.boostBtns{display:flex;gap:7px}.redeem{display:flex;gap:8px;margin:14px 0}.redeem input,.codeCreate input,.codeCreate select{background:#111214;border:1px solid #ffffff18;color:#fff;border-radius:10px;padding:10px}.redeem input{flex:1}.redeem button{border:0;border-radius:10px;background:#7c3aed;color:#fff;padding:10px 14px;font-weight:900}.adminBox{margin:16px 0}.adminRow,.codeRow{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;padding:9px;border-bottom:1px solid #ffffff0c}.adminRow small{display:block;color:#b5bac1}.codeCreate{display:grid;grid-template-columns:120px 120px 1fr auto;gap:8px}.codeRow code{font-weight:900;color:#67e8f9}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.item{background:#232428;border:1px solid #ffffff12;border-radius:15px;padding:12px;display:grid;gap:8px}.premiumItem{border-color:#22d3ee3d}.art{height:150px;border-radius:12px;background:linear-gradient(145deg,#35183e,#16161a);display:grid;place-items:center;overflow:hidden;position:relative}.shop-card{width:90%;height:118px;border-radius:14px;background:linear-gradient(180deg,#2b2d31,#3a1746);position:relative;overflow:hidden;border:1px solid #ffffff14}.shop-avatar{position:absolute;left:14px;top:18px;width:54px;height:54px;border-radius:50%;overflow:hidden;border:4px solid #7c3aed;background:#111;z-index:2}.shop-avatar.small{width:46px;height:46px}.shop-avatar.big{width:76px;height:76px;left:50%;top:50%;transform:translate(-50%,-50%)}.shop-avatar img{width:100%;height:100%;object-fit:cover}.shop-name{position:absolute;left:78px;top:28px;font-size:14px;font-weight:900}.shop-name.top{left:70px;top:22px}.shop-frame{position:absolute;inset:6px;border:4px solid #c084fc;border-radius:13px;box-shadow:0 0 14px #a855f7aa}.shop-effect:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 75% 25%,#a855f755,transparent 42%),linear-gradient(135deg,#312e8133,#ec489933);animation:pulse 2.8s ease-in-out infinite}.shop-fx{position:absolute;right:16px;bottom:14px;font-size:42px}.shop-nameplate{position:absolute;left:12px;right:12px;bottom:10px;border-radius:9px;padding:8px 10px;background:linear-gradient(90deg,#4c1d95,#7c3aed,#db2777);font-size:12px;font-weight:900}.shop-deco-wrap{width:130px;height:130px;position:relative}.shop-deco-ring{position:absolute;left:50%;top:50%;width:96px;height:96px;transform:translate(-50%,-50%);border-radius:50%;border:5px solid #a855f7;box-shadow:0 0 16px #a855f7aa}.shop-deco-icon{position:absolute;right:8px;bottom:7px;font-size:28px}.shop-badge{display:inline-flex;align-items:center;gap:7px;border:1px solid #ffffff20;background:#17181bcc;border-radius:999px;padding:9px 12px;font-size:18px}.itemLine{display:flex;justify-content:space-between;gap:8px}.proPill,.freePill{font-size:10px;border-radius:999px;padding:3px 6px;font-weight:1000}.proPill{background:#083344;color:#67e8f9}.freePill{background:#052e16;color:#86efac}.item small{color:#b5bac1}.item button{border:0;border-radius:10px;background:#5865f2;color:#fff;padding:11px;font-weight:900}.item button:disabled{opacity:.45}.toast{display:none;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#111827;padding:12px 16px;border-radius:12px;z-index:20}.toast.on{display:block}@keyframes pulse{50%{filter:brightness(1.25)}}@media(max-width:760px){.plans,.grid{grid-template-columns:1fr}.codeCreate{grid-template-columns:1fr}.boostCard{align-items:flex-start;flex-direction:column}.adminRow,.codeRow{grid-template-columns:1fr 1fr}.adminRow>div,.codeRow code{grid-column:1/-1}}'+
  CMD_SHOP_REFINEMENT_CSS+'</style></head><body><div class="top"><a href="/dashboard">←</a><b>🛍️ Boutique CMD Sphere</b><a href="/stars" style="margin-left:auto">★ Étoiles & boosts</a><a href="/diamonds">Boutique ★</a><a href="/diamonds/account" title="Mon compte Étoiles" style="display:inline-flex;align-items:center;gap:6px;border:1px solid #a78bfa66;border-radius:12px;padding:9px 12px;background:#261631;color:#fff;text-decoration:none;font-weight:900"><span style="color:#00dfff;text-shadow:0 0 9px #00dfff">★</span> <span id="cmdDiamondBalance">…</span></a><script>(async()=>{const el=document.getElementById("cmdDiamondBalance");if(!el)return;try{const r=await fetch("/api/diamonds/status",{cache:"no-store"});if(!r.ok)return;const d=await r.json();el.textContent=d.owner?"∞":Number(d.balance||0).toLocaleString("fr-FR")}catch{el.textContent="—"}})();</script><a href="/profile">Profil</a></div><main class="wrap"><div class="hero"><h1>Boutique CMD Sphere</h1><p>Ton profil, ta signature. Cadres sculptés, couronnes d’avatar et effets de lumière.</p></div>'+CMD_SEASON_CSS+cmdSeasonPassHtml()+CMD_SEASON_JS+'<nav aria-label="Catalogues de personnalisation" style="display:flex;flex-wrap:wrap;gap:10px;margin:18px 0"><a href="/profile?catalogue=avatar" style="padding:12px 16px;border:1px solid #a78bfa66;border-radius:12px;background:#261631;color:#fff;text-decoration:none">Avatars</a><a href="/profile?catalogue=home" style="padding:12px 16px;border:1px solid #a78bfa66;border-radius:12px;background:#261631;color:#fff;text-decoration:none">Maisons</a><a href="/profile?catalogue=pet" style="padding:12px 16px;border:1px solid #a78bfa66;border-radius:12px;background:#261631;color:#fff;text-decoration:none">Animaux</a><a href="/profile?catalogue=vehicle" style="padding:12px 16px;border:1px solid #a78bfa66;border-radius:12px;background:#261631;color:#fff;text-decoration:none">Véhicules</a><a href="/profile?catalogue=scene" style="padding:12px 16px;border:1px solid #a78bfa66;border-radius:12px;background:#261631;color:#fff;text-decoration:none">Fonds & scènes</a></nav><aside class="cmd-showcase-intro"><strong>✨ Nouvelle collection : cristaux & halos</strong><p>Découvre les cadres rectangulaires et les décorations autour des avatars. Aperçus avant achat, avec tes diamants ou Premium.</p><a class="cmd-shop-invite-link" href="/dashboard">🔗 Retour à CMD Sphere pour inviter des amis</a></aside>'+
  '<script defer src="/cmd-shop-motion.js?v=20261016photo1"></script>'+CMD_SHOP_ATELIER_FILTER+
  "<style>\n/* Chantier 11 — refonte visuelle responsive de la boutique */\n:root{color-scheme:dark}\n.wrap{max-width:1400px!important}\n.wrap .hero{position:relative;isolation:isolate;overflow:hidden;padding:clamp(24px,5vw,56px)!important;border:1px solid #b48aff65!important;border-radius:28px!important;background:radial-gradient(ellipse at 82% 10%,#7c3aed77,transparent 44%),radial-gradient(ellipse at 15% 85%,#3b82f655,transparent 45%),linear-gradient(135deg,#1a102b,#0c1022)!important;box-shadow:0 20px 65px #0007}\n.wrap .hero h1{font-size:clamp(29px,5vw,55px);line-height:1.08;letter-spacing:-.04em}\n.wrap .hero p{font-size:clamp(14px,2vw,19px);max-width:620px;color:#d8c8f5}\n.wrap .grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:18px}\n.wrap .item{position:relative;overflow:hidden;border:1px solid #ad87eb4d;border-radius:23px;padding:15px;gap:12px;background:linear-gradient(155deg,#272038,#171322 70%,#121322);box-shadow:0 9px 28px #0005;transition:transform .22s ease,border-color .22s ease,box-shadow .22s ease}\n.wrap .item:hover{transform:translateY(-5px);border-color:#c4a0ff;box-shadow:0 18px 48px #0009,0 0 24px #7c3aed30}\n.wrap .item:focus-within{outline:2px solid #c4a0ff;outline-offset:3px}\n.wrap .item .art{height:clamp(185px,20vw,240px);border:1px solid #ffffff18;border-radius:18px;background:radial-gradient(circle at 50% 35%,#7242ac75,transparent 55%),linear-gradient(145deg,#322345,#10111e)}\n.wrap .item .art img{max-width:100%;max-height:100%;object-fit:contain}\n.wrap .itemLine{align-items:center;gap:12px}\n.wrap .itemLine b{font-size:15px;line-height:1.4}\n.wrap .item>button{min-height:45px;border:1px solid #c4a0ff55;border-radius:13px;background:linear-gradient(120deg,#7c3aed,#5b21b6);color:#fff;font-weight:800;cursor:pointer}\n.wrap .item>button:hover:not(:disabled){filter:brightness(1.18)}\n.wrap .item>button:disabled{opacity:.55;cursor:not-allowed}\n.wrap .premiumItem{border-color:#7dd3fc80}\n.wrap .cmd-showcase-intro{border-radius:22px;border:1px solid #b48aff55;background:linear-gradient(125deg,#28173c,#141b32);padding:22px}\n.wrap .cmd-shop-group h2{font-size:clamp(20px,2.6vw,29px);letter-spacing:-.02em}\n@media(max-width:600px){.wrap .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.wrap .item{padding:9px;border-radius:16px}.wrap .item .art{height:155px}.wrap .itemLine{flex-wrap:wrap}.wrap .itemLine b{font-size:13px}.wrap .item>button{font-size:12px}.wrap .hero{border-radius:20px!important}}\n@media(max-width:370px){.wrap .grid{grid-template-columns:1fr}}\n@media(prefers-reduced-motion:reduce){.wrap .item{transition:none}.wrap .item:hover{transform:none}}\n</style>" + 
  content+'<details class="cmd-shop-membership"><summary>Premium, codes & boosts</summary><section><h2>CMD Sphere Premium</h2>'+premiumStatus+'<p class="muted">Avec ton PayPal personnel, le paiement est actuellement validé manuellement. L’automatisation pourra être branchée plus tard si tu passes sur PayPal Business.</p></section>'+
  '<div class="redeem"><input id="rewardCode" placeholder="Code Premium récompense"><button id="redeemCode">Utiliser le code</button></div>'+
  '<section class="boostSection"><h2><span class="cyan">★</span> Boosts serveur</h2><p class="muted">'+(premium.owner?'Tous tes serveurs CMD Sphere sont boostés automatiquement à vie. '+String(premium.autoBoostedServerCount||0)+' serveur(s) boosté(s) actuellement.':premium.active?Math.max(0,3-premium.boostUsed)+' boost(s) disponible(s) sur 3.':'3 boosts inclus avec Premium.')+'</p>'+boostCards+'</section>'+
  pendingHtml+codeManager+'</details>'+CMD_SHOP_ATELIER_MARKUP+'<style>'+CMD_REALISTIC_SHOP_CSS+CMD_REALISTIC_BADGE_CSS+'</style>'+
  '</main><div id="toast" class="toast"></div><script>'+
  'const toast=document.getElementById("toast");function say(t){toast.textContent=t;toast.classList.add("on");setTimeout(()=>toast.classList.remove("on"),2300)}'+
  'document.querySelectorAll(".item button[data-type][data-key]").forEach(b=>b.onclick=async()=>{b.disabled=true;try{const r=await fetch("/api/shop/install",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({type:b.dataset.type,key:b.dataset.key})}),d=await r.json();if(!r.ok)throw new Error(d.error||"Erreur");b.textContent="Appliqué ✓";say(d.item.label+" appliqué au profil.")}catch(e){say(e.message)}finally{b.disabled=false}});'+
  'document.querySelectorAll(".claim").forEach(b=>b.onclick=async()=>{const reference=prompt("Référence / identifiant de transaction PayPal :");if(!reference)return;const note=prompt("Nom ou note PayPal facultative :","")||"";const r=await fetch("/api/premium/claim",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({plan:b.dataset.plan,reference,note})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Paiement déclaré. Validation en attente.");setTimeout(()=>location.reload(),900)});'+
  'document.getElementById("redeemCode").onclick=async()=>{const code=document.getElementById("rewardCode").value.trim();if(!code)return;const r=await fetch("/api/premium/code/redeem",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Premium activé pour "+d.months+" mois.");setTimeout(()=>location.reload(),900)};'+
  'document.querySelectorAll(".boostAdd").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/premium/boost",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({guildId:b.dataset.guild})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("★ Boost bleu cyan ajouté.");setTimeout(()=>location.reload(),700)});'+
  'document.querySelectorAll(".boostRemove").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/premium/boost/remove",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:b.dataset.id})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Boost retiré.");setTimeout(()=>location.reload(),700)});'+
  'document.querySelectorAll(".approve").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/premium/approve",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({userId:b.dataset.user})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Premium activé.");setTimeout(()=>location.reload(),700)});'+
  'document.querySelectorAll(".reject").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/premium/reject",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({userId:b.dataset.user})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Demande refusée.");setTimeout(()=>location.reload(),700)});'+
  '(document.getElementById("createCode")||{}).onclick=async()=>{const months=Number(document.getElementById("codeMonths").value),maxUses=Number(document.getElementById("codeUses").value)||1,code=document.getElementById("codeCustom").value.trim();const r=await fetch("/api/premium/code/generate",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({months,maxUses,code})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}prompt("Code créé :",d.code);location.reload()};'+
  'document.querySelectorAll(".disableCode").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/premium/code/disable",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:b.dataset.id})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}location.reload()});'+
  '</script></body></html>';
}



function diamondAccountPage(auth,diamond,premium){
  const balance=diamond.owner?"∞":Number(diamond.balance||0).toLocaleString("fr-FR");
  const history=(diamond.history||[]).map(x=>{
    const amount=Number(x.amount||0),label=(amount>0?"+":"")+amount.toLocaleString("fr-FR");
    const d=x.createdAt?new Date(x.createdAt).toLocaleString("fr-FR"):"";
    return '<div class="movement"><div><b>'+escHtml(x.reason||"Mouvement")+'</b><small>'+escHtml(d)+'</small></div><strong class="'+(amount>=0?"gain":"spent")+'">'+escHtml(label)+' ★</strong></div>';
  }).join("")||'<p class="muted">Pas encore de mouvement. Lance une quête pour gagner tes premiers diamants !</p>';
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1c112a"><title>Mon compte Étoiles · CMD Sphere</title><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#111116;color:#fff;font-family:system-ui,-apple-system,Segoe UI,Arial}.top{background:#1e1c26;border-bottom:1px solid #ffffff15;display:flex;align-items:center;gap:16px;padding:17px}.top a{color:#fff;text-decoration:none}.top h1{font-size:19px;margin:0}.wrap{max-width:760px;margin:auto;padding:18px 16px 90px}.balanceCard{border:1px solid #8b5cf655;border-radius:20px;padding:28px 22px;background:radial-gradient(circle at 75% 20%,#9b5cf655,transparent 50%),linear-gradient(135deg,#321146,#161329)}.balanceCard h2{margin:0;color:#ddd;font-size:16px}.balanceCard .number{font-size:38px;font-weight:1000;margin:12px 0}.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.actions a{color:#fff;text-decoration:none;background:#5036a2;border-radius:11px;padding:13px 16px;font-weight:850}.actions a:last-child{background:#29262f}.movement{padding:15px 6px;display:flex;justify-content:space-between;gap:14px;border-bottom:1px solid #ffffff11}.movement b,.movement small{display:block}.movement small,.muted{color:#aaa5b6}.movement strong{white-space:nowrap}.gain{color:#67e8b5}.spent{color:#fbb3c0}.notice{padding:13px;border-radius:12px;background:#ffffff08;color:#b9b0c9;font-size:13px}h3{margin:27px 0 8px}</style></head><body>'+
  '<header class="top"><a href="/diamonds">← Retour</a><h1>Mon compte Étoiles</h1></header><main class="wrap"><div class="balanceCard"><h2>Solde de ton compte CMD Sphere</h2><div class="number">★ '+balance+'</div><div>'+escHtml(String(auth?.user?.displayName||auth?.user?.name||"Utilisateur"))+'</div><p>'+(diamond.owner?"Compte propriétaire : accès illimité à la boutique Diamants.":premium.active?"Premium actif • 3 boosts serveur inclus":"Compte gratuit • gagne des Diamants avec les quêtes")+'</p></div>'+
  '<nav class="actions"><a href="/diamonds?tab=quests">🎮 Gagner des diamants</a><a href="/diamonds">🛍️ Boutique Diamants</a><a href="/shop">⭐ Premium</a></nav><h3>Historique des mouvements</h3>'+history+'<p class="notice">Ton solde et tes achats sont associés à ton compte CMD Sphere. Seul ton compte connecté peut afficher cet historique.</p></main></body></html>';
}

function diamondsPage(auth,installed,unlocks,diamond,premium,offers=[],favorites=new Set()){
  const premiumItems=shopCatalog().filter(premiumItem);
  const balance=diamond.owner?"∞":Number(diamond.balance||0);
  const itemCards=premiumItems.map(item=>{
    const owned=installed.has(item.type+":"+item.key)||unlocks.has(item.type+":"+item.key)||premium.active;
    const price=diamondPriceFor(item);
    return '<article class="diamondCard" data-type="'+escHtml(item.type)+'" data-key="'+escHtml(item.key)+'">'+
      '<div class="exclusive">◆ EXCLUSIVITÉ DIAMANTS</div><div class="itemTools"><button class="previewItem" title="Voir un aperçu">◉</button><button class="favoriteItem'+(favorites.has(item.type+":"+item.key)?' selected':'')+'" title="Ajouter aux favoris">'+(favorites.has(item.type+":"+item.key)?'♥':'♡')+'</button></div>'+
      shopPreviewHtml(item)+
      '<div class="cardBody"><h3>'+escHtml(item.label)+'</h3><p>Donne un nouveau look à ton profil CMD Sphere.</p><div class="price">★ '+price.toLocaleString("fr-FR")+'</div></div>'+
      '<button class="buyItem" '+(owned?'disabled':'')+'>'+(owned?'Obtenu':'Obtenir '+price.toLocaleString("fr-FR")+' ★')+'</button>'+
      '</article>';
  }).join("");

  const questCards=offers.map(o=>{
    const mins=o.minSeconds>=60?Math.round(o.minSeconds/60)+' min':o.minSeconds+' s';
    return '<article class="questCard" data-id="'+escHtml(o.id)+'">'+
      '<div class="questBanner '+(o.kind==="video"?"video":"game")+'"><span>'+(o.kind==="video"?"▶️ VIDÉO":"🎮 JEU")+'</span><b>'+escHtml(o.title)+'</b></div>'+
      '<div class="questBody"><small>Promotion par <b>CMD Sphere</b></small><h3>QUÊTE : '+escHtml(o.title).toUpperCase()+'</h3><div class="reward">Récupère ★ '+Number(o.rewardDiamonds).toLocaleString("fr-FR")+' Diamants</div><p>'+escHtml(o.description||((o.kind==="video"?"Regarde":"Joue pendant")+" "+mins+" pour gagner la récompense."))+'</p></div>'+
      '<div class="questActions">'+(o.launchUrl?'<a href="'+escHtml(o.launchUrl)+'" target="_blank" rel="noopener">'+(o.kind==="video"?"Regarder":"Jouer")+'</a>':'<span></span>')+'<button class="startQuest" '+(!o.available?'disabled':'')+'>'+(o.available?(o.kind==="video"?"Regarder "+mins:"Commencer · "+mins):"Indisponible")+'</button></div>'+
      '</article>';
  }).join("")||'<div class="emptyQuest">Aucune quête Diamants active pour le moment.</div>';

  const ownerPanel=premium.owner?'<section class="ownerQuest"><h2>⚙️ Créer une quête Diamants</h2><p>Visible uniquement pour toi.</p><div class="ownerGrid"><select id="offerKind"><option value="video">Vidéo</option><option value="game">Jeu</option></select><input id="offerTitle" placeholder="Titre"><input id="offerReward" type="number" value="240" min="1" placeholder="Diamants"><input id="offerSeconds" type="number" value="30" min="10" placeholder="Secondes"><input id="offerUrl" placeholder="Lien vidéo/jeu (facultatif)"><input id="offerDesc" placeholder="Description"><select id="offerRepeat"><option value="true">Répétable</option><option value="false">Une seule fois</option></select><input id="offerCooldown" type="number" value="0" min="0" placeholder="Recharge en secondes"><button id="createOffer">Créer la quête</button></div><div class="manageOffers">'+offers.map(o=>'<div><span>'+escHtml(o.title)+' · ★ '+Number(o.rewardDiamonds)+'</span><button class="toggleOffer" data-id="'+escHtml(o.id)+'" data-active="'+(o.active?'0':'1')+'">'+(o.active?'Désactiver':'Activer')+'</button></div>').join("")+'</div></section>':"";

  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#111214"><title>Diamants · CMD Sphere</title><script defer src="/cmd-shop-motion.js?v=20261016photo1"></script><link rel="stylesheet" href="/cmd-premium-art.css?v=20261016photo1"><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#0d0e12;color:#fff;font-family:Inter,system-ui,-apple-system,Segoe UI,Arial}.top{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:12px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;background:#202126f2;border-bottom:1px solid #ffffff12}.top a{color:#fff;text-decoration:none;font-size:26px}.top h1{font-size:20px;margin:0}.wallet{margin-left:auto;background:#2b2d33;border-radius:12px;padding:10px 13px;font-weight:900}.wallet b{color:#b794ff}.wrap{max-width:1050px;margin:auto;padding:16px 14px 90px}.hero{border-radius:24px;padding:26px;background:radial-gradient(circle at 70% 10%,#d946ef55,transparent 30%),radial-gradient(circle at 90% 40%,#22d3ee33,transparent 25%),linear-gradient(145deg,#21132f,#0e1117);border:1px solid #ffffff14;overflow:hidden;position:relative}.hero:after{content:"★";position:absolute;right:6%;top:4%;font-size:110px;opacity:.22;filter:drop-shadow(0 0 18px #a855f7)}.hero h2{font-size:34px;margin:0 0 8px}.hero p{max-width:650px;color:#c8cbd2}.tabs{display:flex;gap:8px;margin:18px 0;position:sticky;top:70px;z-index:8;background:#0d0e12dd;padding:8px 0;backdrop-filter:blur(12px)}.tabs button{border:0;border-radius:10px;background:#23242a;color:#fff;padding:10px 14px;font-weight:900}.tabs button.on{background:#5865f2}.section{display:none}.section.on{display:block}.shopGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.itemTools{position:absolute;top:15px;right:15px;z-index:7;display:flex;gap:7px}.itemTools button{width:42px;height:42px;border-radius:50%;border:0;background:#15121bcc;color:#fff;font-size:25px;display:grid;place-items:center;cursor:pointer}.itemTools button.selected{color:#ff88a8}.diamondPreviewModal{display:none;position:fixed;inset:0;z-index:80;background:#09070edc;align-items:center;justify-content:center;padding:16px}.diamondPreviewModal.on{display:flex}.diamondPreviewBody{position:relative;border-radius:24px;background:#232329;border:1px solid #ffffff21;width:min(560px,100%);max-height:90dvh;overflow:auto;box-shadow:0 30px 90px #000c}.diamondPreviewBody .previewArt{background:radial-gradient(circle at center,#6a2b9a,#130e1d 75%);padding:30px;min-height:250px}.diamondPreviewBody .previewArt .art{height:265px}.diamondPreviewBody .previewMeta{padding:20px}.diamondPreviewBody .previewMeta h2{font-size:28px}.diamondPreviewBody .previewMeta strong{display:block;margin:18px 0;color:#d7adff;font-size:26px}.diamondPreviewClose{position:absolute;top:12px;right:12px;border:0;background:#15111d;color:#fff;border-radius:50%;width:42px;height:42px;font-size:26px;z-index:8}.diamondPreviewBody .previewBuy{width:100%;padding:14px;border:0;background:#5865f2;color:white;border-radius:12px;font-weight:900}.diamondPreviewBody .previewBuy:disabled{opacity:.4}.diamondCard{position:relative;background:#23242a;border:1px solid #ffffff12;border-radius:22px;overflow:hidden;position:relative}.exclusive{position:absolute;left:14px;top:14px;z-index:3;background:#fff;color:#111;padding:6px 10px;border-radius:999px;font-size:11px;font-weight:1000}.diamondCard .art{height:300px;border-radius:0;background:radial-gradient(circle at 50% 50%,#7c3aed44,transparent 35%),#23242a}.diamondCard .shop-card{transform:scale(1.45)}.diamondCard .shop-deco-wrap{transform:scale(1.45)}.cardBody{padding:20px;border-top:1px solid #ffffff10}.cardBody h3{font-size:28px;margin:0 0 8px}.cardBody p{color:#d0d2d8}.price{font-size:22px;font-weight:900;color:#b6a2ff;margin-top:20px}.diamondCard>button{margin:0 20px 20px;width:calc(100% - 40px);border:0;border-radius:14px;background:#3a3b42;color:#fff;padding:14px;font-weight:900}.diamondCard>button:not(:disabled){background:#5865f2}.diamondCard>button:disabled{opacity:.55}.packCard,.premiumCard{margin:18px 0;background:#23242a;border:1px solid #ffffff12;border-radius:22px;overflow:hidden}.packVisual{height:250px;background:radial-gradient(circle at 50% 45%,#a855f766,transparent 28%),linear-gradient(145deg,#151020,#241535);display:grid;place-items:center;font-size:110px}.packBody{padding:20px}.packBody h3{font-size:30px;margin:0 0 8px}.bundle{display:flex;gap:10px;margin:16px 0}.bundle span{width:70px;height:70px;border-radius:14px;background:#351d48;display:grid;place-items:center;font-size:30px;border:2px solid #ffffff15}.old{text-decoration:line-through;color:#777}.discount{background:#164e3a;color:#86efac;border-radius:7px;padding:3px 7px}.packCard button,.premiumCard button{width:calc(100% - 40px);margin:0 20px 20px;border:0;border-radius:14px;background:#5865f2;color:#fff;padding:14px;font-weight:900}.premiumHero{height:210px;padding:26px;background:linear-gradient(145deg,#1e1744,#4c1d95);display:flex;align-items:end}.premiumHero b{font-size:54px;font-style:italic}.premiumChoices{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:20px}.premiumChoice{background:#17181d;border:1px solid #ffffff10;border-radius:14px;padding:16px}.premiumChoice strong{display:block;font-size:22px;margin:8px 0}.questGrid{display:grid;gap:18px}.questCard{background:linear-gradient(180deg,#202126,#2a1740);border:1px solid #ffffff14;border-radius:22px;overflow:hidden}.questBanner{height:150px;padding:20px;display:flex;align-items:flex-end;justify-content:space-between;background:linear-gradient(145deg,#132038,#241243);font-size:18px}.questBanner.video{background:linear-gradient(145deg,#14243a,#342151)}.questBanner.game{background:linear-gradient(145deg,#231621,#263657)}.questBanner b{font-size:28px}.questBody{padding:18px}.questBody h3{color:#8ea2ff;font-size:16px;margin:14px 0 6px}.reward{font-size:23px;font-weight:900}.questBody p{color:#bbb}.questActions{display:grid;grid-template-columns:1fr 1.3fr;gap:10px;padding:0 18px 18px}.questActions a,.questActions button{border:0;border-radius:12px;padding:14px;text-align:center;text-decoration:none;font-weight:900;color:#fff;background:#4f2459}.questActions button{background:#5865f2}.questActions button:disabled{opacity:.45}.timerOverlay{display:none;position:fixed;inset:0;z-index:40;background:#0b0c10ee;align-items:center;justify-content:center;padding:20px}.timerOverlay.on{display:flex}.timerBox{max-width:430px;width:100%;background:#23242a;border:1px solid #ffffff18;border-radius:22px;padding:24px;text-align:center}.timerCircle{width:130px;height:130px;border-radius:50%;margin:16px auto;border:10px solid #7c3aed;display:grid;place-items:center;font-size:32px;font-weight:1000}.timerBox button{border:0;border-radius:12px;background:#5865f2;color:#fff;padding:12px 16px;font-weight:900}.ownerQuest{margin-top:26px;background:#17181d;border:1px solid #b794ff44;border-radius:18px;padding:16px}.ownerGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ownerGrid input,.ownerGrid select{background:#0e0f13;border:1px solid #ffffff18;color:#fff;border-radius:10px;padding:10px}.ownerGrid button{background:#7c3aed;border:0;color:#fff;border-radius:10px;font-weight:900}.manageOffers>div{display:flex;justify-content:space-between;gap:8px;padding:9px;border-top:1px solid #ffffff0d}.manageOffers button{background:#35373c;color:#fff;border:0;border-radius:8px;padding:7px 9px}.emptyQuest{padding:30px;color:#aeb4c0;text-align:center}.toast{display:none;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;background:#111827;border:1px solid #ffffff1a;border-radius:12px;padding:12px 16px}.toast.on{display:block}@media(max-width:720px){.shopGrid{grid-template-columns:1fr}.diamondCard .art{height:260px}.ownerGrid{grid-template-columns:1fr 1fr}.premiumChoices{grid-template-columns:1fr}}'+
  CMD_SHOP_REFINEMENT_CSS+'</style></head><body><header class="top"><a href="/shop">←</a><h1>★ Diamants</h1><a href="/stars" style="font-weight:850;color:#ffdda0;text-decoration:none">★ Boosts</a><a class="wallet" href="/diamonds/account" title="Voir mon compte Diamants">★ <b>'+balance+'</b></a></header><main class="wrap"><section class="hero"><h2>Boutique Diamants</h2><p>Gagne des Diamants avec les quêtes et utilise-les pour obtenir des décorations, des packs et du Premium.</p></section><nav class="tabs"><button class="on" data-tab="shop">Boutique</button><button data-tab="quests">Quêtes</button></nav><section class="section on" data-section="shop"><div class="shopGrid">'+itemCards+'</div><article class="packCard"><div class="packVisual">🌀</div><div class="packBody"><div class="exclusive" style="position:static;display:inline-block">◆ EXCLUSIVITÉ DIAMANTS</div><h3>Pack Tourbillon infini</h3><p>Le pack comprend 3 objets.</p><div class="bundle"><span>🌀</span><span>✨</span><span>🌌</span></div><div class="price">★ <span class="old">10 500</span> 8 900 <span class="discount">-15%</span></div></div><button id="buyPack">Obtenir 8 900 ★</button></article><article class="premiumCard"><div class="premiumHero"><b>PREMIUM</b></div><div class="packBody"><h3>Crédits Premium</h3><p>Utilise tes Diamants pour profiter de CMD Sphere Premium sans paiement.</p></div><div class="premiumChoices"><article class="premiumChoice"><b>3 jours</b><strong>★ 1 400</strong><button data-premium="3d">Obtenir</button></article><article class="premiumChoice"><b>1 mois</b><strong>★ 12 000</strong><button data-premium="1m">Obtenir</button></article></div></article></section><section class="section" data-section="quests"><div class="questGrid">'+questCards+'</div>'+ownerPanel+'</section></main><div class="diamondPreviewModal" id="diamondPreview" role="dialog" aria-modal="true"><div class="diamondPreviewBody"><button id="previewClose" class="diamondPreviewClose">×</button><div class="previewArt" id="previewVisual"></div><div class="previewMeta"><small>◆ EXCLUSIVITÉ DIAMANTS</small><h2 id="previewTitle"></h2><p>Une décoration exclusive pour ton profil CMD Sphere.</p><strong id="previewPrice"></strong><button id="previewBuy" class="previewBuy">Obtenir</button></div></div></div><div id="timerOverlay" class="timerOverlay"><div class="timerBox"><h2 id="timerTitle">Quête</h2><p>Garde cette fenêtre ouverte jusqu’à la fin du temps demandé.</p><div class="timerCircle" id="timerCount">0</div><div id="humanBox" style="display:none;margin:12px 0;padding:12px;border:1px solid #6c5a8e;border-radius:12px;background:#15101f"><b>🛡️ Vérification humaine</b><p id="humanQuestion" style="color:#ddd;font-size:14px"></p><input id="humanAnswer" inputmode="numeric" placeholder="Ta réponse" style="padding:12px;border-radius:10px;color:white;background:#222;border:1px solid #766194;width:100%;box-sizing:border-box"><div id="turnstileMount"></div></div><button id="timerClaim" disabled>Vérifier et récupérer les Diamants</button></div></div><div id="toast" class="toast"></div><script>'+
  'const toast=document.getElementById("toast");function say(t){toast.textContent=t;toast.classList.add("on");setTimeout(()=>toast.classList.remove("on"),2200)}'+
  'document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("on",x===b));document.querySelectorAll("[data-section]").forEach(x=>x.classList.toggle("on",x.dataset.section===b.dataset.tab))});'+
  'const initialTab=new URLSearchParams(location.search).get("tab");if(initialTab){Array.from(document.querySelectorAll("[data-tab]")).find(b=>b.dataset.tab===initialTab)?.click()}'+
  'let previewCard=null;const preview=document.getElementById("diamondPreview");document.getElementById("previewClose").onclick=()=>preview.classList.remove("on");preview.onclick=event=>{if(event.target===preview)preview.classList.remove("on")};document.querySelectorAll(".previewItem").forEach(b=>b.onclick=()=>{previewCard=b.closest(".diamondCard");document.getElementById("previewVisual").innerHTML=previewCard.querySelector(".art").outerHTML;document.getElementById("previewTitle").textContent=previewCard.querySelector("h3").textContent;document.getElementById("previewPrice").textContent=previewCard.querySelector(".price").textContent;const btn=previewCard.querySelector(".buyItem");document.getElementById("previewBuy").disabled=btn.disabled;document.getElementById("previewBuy").textContent=btn.textContent;preview.classList.add("on")});document.getElementById("previewBuy").onclick=()=>previewCard?.querySelector(".buyItem")?.click();document.querySelectorAll(".favoriteItem").forEach(b=>b.onclick=async()=>{const card=b.closest(".diamondCard"),favorite=!b.classList.contains("selected");const response=await fetch("/api/diamonds/favorite",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({type:card.dataset.type,key:card.dataset.key,favorite})}),data=await response.json();if(!response.ok){say(data.error||"Erreur");return}b.classList.toggle("selected",favorite);b.textContent=favorite?"♥":"♡";say(favorite?"Favori enregistré ❤️":"Favori retiré")});'+
  'document.querySelectorAll(".buyItem").forEach(b=>b.onclick=async()=>{const c=b.closest(".diamondCard");b.disabled=true;const r=await fetch("/api/diamonds/buy-item",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({type:c.dataset.type,key:c.dataset.key})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");b.disabled=false;return}say("Objet obtenu ★");setTimeout(()=>location.reload(),700)});'+
  'document.getElementById("buyPack").onclick=async()=>{const r=await fetch("/api/diamonds/buy-pack",{method:"POST"}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Pack Tourbillon obtenu ★");setTimeout(()=>location.reload(),700)};'+
  'document.querySelectorAll("[data-premium]").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/diamonds/buy-premium",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({option:b.dataset.premium})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}say("Premium ajouté ★");setTimeout(()=>location.reload(),800)});'+
  'let activeSession=null,need=0,timer=null,elapsed=0;async function heartbeat(){if(!activeSession)return;const r=await fetch("/api/diamonds/quest/heartbeat",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({sessionId:activeSession})}),d=await r.json();if(r.ok){elapsed=Number(d.seconds||0);document.getElementById("timerCount").textContent=Math.max(0,need-elapsed)+"s";if(elapsed>=need)document.getElementById("timerClaim").disabled=false}}'+
  'document.querySelectorAll(".startQuest").forEach(b=>b.onclick=async()=>{const card=b.closest(".questCard"),r=await fetch("/api/diamonds/quest/start",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({offerId:card.dataset.id})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}activeSession=d.sessionId;humanChallenge=null;turnstileToken=null;document.getElementById("humanBox").style.display="none";need=Number(d.offer.minSeconds||10);elapsed=0;document.getElementById("timerTitle").textContent=d.offer.title;document.getElementById("timerCount").textContent=need+"s";document.getElementById("timerClaim").disabled=true;document.getElementById("timerOverlay").classList.add("on");clearInterval(timer);timer=setInterval(heartbeat,5000)});'+
  'let humanChallenge=null,turnstileToken=null;async function showHumanChallenge(){const r=await fetch("/api/diamonds/quest/human-challenge",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({sessionId:activeSession})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}humanChallenge=d;document.getElementById("humanBox").style.display="block";document.getElementById("humanAnswer").style.display=d.mode==="challenge"?"block":"none";document.getElementById("humanQuestion").textContent=d.mode==="challenge"?d.question:"Valide la vérification anti-robot Cloudflare.";if(d.mode==="turnstile"){if(!window.turnstile){await new Promise((ok,fail)=>{const sc=document.createElement("script");sc.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";sc.onload=ok;sc.onerror=fail;document.head.append(sc)})}document.getElementById("turnstileMount").innerHTML="";window.turnstile.render("#turnstileMount",{sitekey:d.siteKey,callback:token=>{turnstileToken=token}})}}'+
  'document.getElementById("timerClaim").onclick=async()=>{if(!humanChallenge){await showHumanChallenge();return}const body={sessionId:activeSession,challengeId:humanChallenge.challengeId,humanAnswer:document.getElementById("humanAnswer").value,turnstileToken};const r=await fetch("/api/diamonds/quest/claim",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}),d=await r.json();if(!r.ok){say(d.error||"Erreur");humanChallenge=null;turnstileToken=null;document.getElementById("humanBox").style.display="none";return}clearInterval(timer);say("+"+d.diamonds+" ★");setTimeout(()=>location.reload(),700)};'+
  '(document.getElementById("createOffer")||{}).onclick=async()=>{const body={kind:document.getElementById("offerKind").value,title:document.getElementById("offerTitle").value,rewardDiamonds:Number(document.getElementById("offerReward").value),minSeconds:Number(document.getElementById("offerSeconds").value),launchUrl:document.getElementById("offerUrl").value,description:document.getElementById("offerDesc").value,repeatable:document.getElementById("offerRepeat").value==="true",cooldownSeconds:Number(document.getElementById("offerCooldown").value)};const r=await fetch("/api/diamonds/offer/create",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}location.reload()};'+
  'document.querySelectorAll(".toggleOffer").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/diamonds/offer/active",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:b.dataset.id,active:b.dataset.active==="1"})}),d=await r.json();if(!r.ok){say(d.error||"Erreur");return}location.reload()});'+
  '</script></body></html>';
}


async function accountCardById(id){
  const r=await pool.query(`SELECT a.id,a.username,a.display_name,g.avatar_data_url,g.status
    FROM cmd_accounts a LEFT JOIN cmd_global_profiles g ON g.user_id=a.id::text
    WHERE a.id::text=$1 LIMIT 1`,[String(id)]);
  const x=r.rows[0];if(!x)return null;
  return {id:String(x.id),username:x.username,displayName:x.display_name||x.username,avatar:x.avatar_data_url||null,status:x.status||""};
}
function friendPair(a,b){return [String(a),String(b)].sort()}
async function areFriends(a,b){
  const [low,high]=friendPair(a,b);
  const r=await pool.query('SELECT 1 FROM cmd_friendships WHERE user_low=$1 AND user_high=$2 LIMIT 1',[low,high]);
  return Boolean(r.rows[0]);
}
async function listFriends(auth){
  const me=String(auth.user.id);
  const [incoming,outgoing,fr]=await Promise.all([
    pool.query(`SELECT r.id,r.requester_user_id,r.created_at,a.username,a.display_name,g.avatar_data_url,g.status
      FROM cmd_friend_requests r
      LEFT JOIN cmd_accounts a ON a.id::text=r.requester_user_id
      LEFT JOIN cmd_global_profiles g ON g.user_id=r.requester_user_id
      WHERE r.target_user_id=$1 AND r.status='pending'
        AND NOT EXISTS (SELECT 1 FROM cmd_user_blocks b WHERE
            (b.blocker_user_id=$1 AND b.blocked_user_id=r.requester_user_id)
            OR (b.blocked_user_id=$1 AND b.blocker_user_id=r.requester_user_id))
       ORDER BY r.created_at DESC`,[me]),
    pool.query(`SELECT r.id,r.target_user_id,r.created_at,a.username,a.display_name,g.avatar_data_url,g.status
      FROM cmd_friend_requests r
      LEFT JOIN cmd_accounts a ON a.id::text=r.target_user_id
      LEFT JOIN cmd_global_profiles g ON g.user_id=r.target_user_id
      WHERE r.requester_user_id=$1 AND r.status='pending'
        AND NOT EXISTS (SELECT 1 FROM cmd_user_blocks b WHERE
            (b.blocker_user_id=$1 AND b.blocked_user_id=r.target_user_id)
            OR (b.blocked_user_id=$1 AND b.blocker_user_id=r.target_user_id))
       ORDER BY r.created_at DESC`,[me]),
    pool.query(`SELECT f.created_at,
      CASE WHEN f.user_low=$1 THEN f.user_high ELSE f.user_low END other_id,
      a.username,a.display_name,g.avatar_data_url,g.status
      FROM cmd_friendships f
      LEFT JOIN cmd_accounts a ON a.id::text=(CASE WHEN f.user_low=$1 THEN f.user_high ELSE f.user_low END)
      LEFT JOIN cmd_global_profiles g ON g.user_id=a.id::text
      WHERE (f.user_low=$1 OR f.user_high=$1) AND NOT EXISTS (
      SELECT 1 FROM cmd_user_blocks b WHERE
      (b.blocker_user_id=$1 AND b.blocked_user_id=(CASE WHEN f.user_low=$1 THEN f.user_high ELSE f.user_low END))
      OR (b.blocked_user_id=$1 AND b.blocker_user_id=(CASE WHEN f.user_low=$1 THEN f.user_high ELSE f.user_low END))
    ) ORDER BY COALESCE(a.display_name,a.username) ASC`,[me])
  ]);
  return {
    incoming:incoming.rows.map(x=>({id:String(x.id),userId:String(x.requester_user_id),username:x.username||"utilisateur",displayName:x.display_name||x.username||"Utilisateur",avatar:x.avatar_data_url||null,status:x.status||"",createdAt:x.created_at})),
    outgoing:outgoing.rows.map(x=>({id:String(x.id),userId:String(x.target_user_id),username:x.username||"utilisateur",displayName:x.display_name||x.username||"Utilisateur",avatar:x.avatar_data_url||null,status:x.status||"",createdAt:x.created_at})),
    friends:fr.rows.map(x=>({userId:String(x.other_id),username:x.username||"utilisateur",displayName:x.display_name||x.username||"Utilisateur",avatar:x.avatar_data_url||null,status:x.status||"",createdAt:x.created_at}))
  };
}
async function sendFriendRequest(auth,input){
  const me=String(auth.user.id);
  let target=null;
  if(input.userId){
    target=await accountCardById(input.userId);
  }else{
    const key=normalizeUsername(input.username).key;
    const r=await pool.query('SELECT id FROM cmd_accounts WHERE username_key=$1 LIMIT 1',[key]);
    if(r.rows[0])target=await accountCardById(r.rows[0].id);
  }
  if(!target)throw new Error("Utilisateur CMD Sphere introuvable.");
  const other=String(target.id);if(other===me)throw new Error("Tu ne peux pas t’ajouter toi-même.");
  await assertFriendRequestPermitted(pool,me,other);
  if(await areFriends(me,other))return {ok:true,alreadyFriends:true,user:target};
  const reverse=await pool.query("SELECT id FROM cmd_friend_requests WHERE requester_user_id=$1 AND target_user_id=$2 AND status='pending' LIMIT 1",[other,me]);
  if(reverse.rows[0]){
    const [low,high]=friendPair(me,other);
    await pool.query('INSERT INTO cmd_friendships(user_low,user_high) VALUES($1,$2) ON CONFLICT DO NOTHING',[low,high]);
    await pool.query("UPDATE cmd_friend_requests SET status='accepted',updated_at=NOW() WHERE id=$1",[reverse.rows[0].id]);
    return {ok:true,accepted:true,user:target};
  }
  // Avoid amplifying repeated requests; do not touch existing friendships or conversations.
  const existingRequest=await pool.query("SELECT id FROM cmd_friend_requests WHERE requester_user_id=$1 AND target_user_id=$2 AND status='pending' LIMIT 1",[me,other]);
  if(existingRequest.rows.length)return {ok:true,pending:true,user:target};
  const outbound=await pool.query("SELECT COUNT(*)::int AS n FROM cmd_friend_requests WHERE requester_user_id=$1 AND status='pending' AND created_at>NOW()-INTERVAL '1 hour'",[me]);
  if(Number(outbound.rows[0]?.n||0)>=20)throw Object.assign(new Error("Trop de demandes d'ami : réessaie plus tard."),{status:429});
  const id=crypto.randomUUID();
  await pool.query(`INSERT INTO cmd_friend_requests(id,requester_user_id,target_user_id,status)
    VALUES($1,$2,$3,'pending')
    ON CONFLICT(requester_user_id,target_user_id) DO UPDATE SET status='pending',updated_at=NOW()`,[id,me,other]);
  notifyUsers([other],{kind:"friend",title:"Nouvelle demande d’ami",body:String(auth.user.displayName||auth.user.name||"CMD Sphere")+" souhaite t’ajouter en ami.",href:"/messages",senderId:me});
  return {ok:true,pending:true,user:target};
}
async function respondFriendRequest(auth,input){
  const me=String(auth.user.id),id=String(input.id||""),action=String(input.action||"");
  const r=await pool.query("SELECT * FROM cmd_friend_requests WHERE id=$1 AND target_user_id=$2 AND status='pending' LIMIT 1",[id,me]);
  const req=r.rows[0];if(!req)throw new Error("Demande d’ami introuvable.");
  if(action==="accept"){
    await assertNotBlocked(pool,me,String(req.requester_user_id));
    const [low,high]=friendPair(me,req.requester_user_id);
    await pool.query('INSERT INTO cmd_friendships(user_low,user_high) VALUES($1,$2) ON CONFLICT DO NOTHING',[low,high]);
    await pool.query("UPDATE cmd_friend_requests SET status='accepted',updated_at=NOW() WHERE id=$1",[id]);
    return {ok:true,accepted:true};
  }
  if(action==="decline"){
    await pool.query("UPDATE cmd_friend_requests SET status='declined',updated_at=NOW() WHERE id=$1",[id]);
    return {ok:true,declined:true};
  }
  throw new Error("Action invalide.");
}
async function removeFriend(auth,input){
  const me=String(auth.user.id),other=String(input.userId||"");if(!other)throw new Error("Ami requis.");
  const [low,high]=friendPair(me,other);
  await pool.query('DELETE FROM cmd_friendships WHERE user_low=$1 AND user_high=$2',[low,high]);
  return {ok:true};
}
async function markNativeChannelRead(auth,guildId,channelId){
  await pool.query(`INSERT INTO cmd_native_channel_reads(user_id,guild_id,channel_id,last_read_at,updated_at)
    VALUES($1,$2,$3,NOW(),NOW())
    ON CONFLICT(user_id,channel_id) DO UPDATE SET guild_id=EXCLUDED.guild_id,last_read_at=NOW(),updated_at=NOW()`,
    [String(auth.user.id),String(guildId),String(channelId)]);
}
async function getUnreadSummary(auth){
  const me=String(auth.user.id);
  const [dm,native,fr]=await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS n FROM cmd_dm_messages m
      JOIN cmd_dm_threads t ON t.id=m.thread_id
      WHERE (t.user_low=$1 OR t.user_high=$1) AND m.sender_user_id<>$1 AND m.read_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM cmd_user_blocks b WHERE
       (b.blocker_user_id=$1 AND b.blocked_user_id=m.sender_user_id)
       OR (b.blocked_user_id=$1 AND b.blocker_user_id=m.sender_user_id))`,[me]),
    pool.query(`SELECT m.guild_id::text AS guild_id,COUNT(*)::int AS n
      FROM cmd_native_channel_messages m
      JOIN cmd_native_members mem ON mem.guild_id=m.guild_id AND mem.user_id=$1
      LEFT JOIN cmd_native_channel_reads r ON r.user_id=$1 AND r.channel_id=m.channel_id
      WHERE m.sender_user_id<>$1 AND m.created_at>COALESCE(r.last_read_at,'1970-01-01'::timestamptz)
      GROUP BY m.guild_id`,[me]),
    pool.query("SELECT COUNT(*)::int AS n FROM cmd_friend_requests r WHERE r.target_user_id=$1 AND r.status='pending' AND NOT EXISTS (SELECT 1 FROM cmd_user_blocks b WHERE (b.blocker_user_id=$1 AND b.blocked_user_id=r.requester_user_id) OR (b.blocked_user_id=$1 AND b.blocker_user_id=r.requester_user_id))",[me])
  ]);
  const nativeByGuild={};let nativeTotal=0;
  for(const row of native.rows){nativeByGuild[String(row.guild_id)]=Number(row.n||0);nativeTotal+=Number(row.n||0)}
  const dmTotal=Number(dm.rows[0]?.n||0),friendRequests=Number(fr.rows[0]?.n||0);
  return {dm:dmTotal,nativeTotal,friendRequests,total:dmTotal+nativeTotal+friendRequests,nativeByGuild};
}

async function getDmPreferences(auth){
  const r=await pool.query("SELECT allow_dms,allow_message_requests FROM cmd_user_preferences WHERE user_id=$1 LIMIT 1",[String(auth.user.id)]);
  return r.rows[0]||{allow_dms:true,allow_message_requests:true};
}

async function updateDmPreferences(auth,input){
  const d=input.allowDms!==false,q=input.allowMessageRequests!==false;
  await pool.query("INSERT INTO cmd_user_preferences(user_id,allow_dms,allow_message_requests) VALUES($1,$2,$3) ON CONFLICT(user_id) DO UPDATE SET allow_dms=EXCLUDED.allow_dms,allow_message_requests=EXCLUDED.allow_message_requests,updated_at=NOW()",[String(auth.user.id),d,q]);
  return getDmPreferences(auth);
}

async function searchDmUsers(auth,q){
  q=safeText(q,80);if(!q)return [];
  const r=await pool.query(`SELECT a.id,a.username,a.display_name,g.avatar_data_url FROM cmd_accounts a LEFT JOIN cmd_global_profiles g ON g.user_id=a.id::text WHERE a.id::text<>$1 AND (a.username_key LIKE $2 OR LOWER(COALESCE(a.display_name,'')) LIKE $2)
  AND NOT EXISTS (SELECT 1 FROM cmd_user_blocks b WHERE
    (b.blocker_user_id=$1 AND b.blocked_user_id=a.id::text)
    OR (b.blocked_user_id=$1 AND b.blocker_user_id=a.id::text))
  ORDER BY a.username_key LIMIT 20`,[String(auth.user.id),"%"+q.toLowerCase()+"%"]);
  return r.rows.map(x=>({id:String(x.id),username:x.username,displayName:x.display_name||x.username,avatar:x.avatar_data_url||null}));
}

async function findDmThread(auth,id){
  const r=await pool.query("SELECT * FROM cmd_dm_threads WHERE id=$1 AND (user_low=$2 OR user_high=$2) LIMIT 1",[String(id),String(auth.user.id)]);
  if(!r.rows[0])throw new Error("Conversation introuvable.");
  return r.rows[0];
}

async function startDmThread(auth,input){
  const key=normalizeUsername(input.username).key;
  const r=await pool.query("SELECT id,username,display_name FROM cmd_accounts WHERE username_key=$1 LIMIT 1",[key]);
  const target=r.rows[0];if(!target)throw new Error("Utilisateur introuvable.");
  const me=String(auth.user.id),other=String(target.id);if(me===other)throw new Error("Impossible de t’écrire à toi-même.");
  await assertNotBlocked(pool,me,other);
  await assertDmGuildPermitted(pool,me,other);
  const p=await pool.query("SELECT allow_dms FROM cmd_user_preferences WHERE user_id=$1",[other]);
  if(p.rows[0]?.allow_dms===false)throw new Error("Cette personne n’accepte pas les messages privés.");
  const [low,high]=[me,other].sort(),id=crypto.randomUUID();
  const t=await pool.query("INSERT INTO cmd_dm_threads(id,user_low,user_high) VALUES($1,$2,$3) ON CONFLICT(user_low,user_high) DO UPDATE SET updated_at=NOW() RETURNING id",[id,low,high]);
  return {id:String(t.rows[0].id)};
}

async function listDmThreads(auth){
  const me=String(auth.user.id);
  const r=await pool.query(`SELECT t.id,t.updated_at,CASE WHEN t.user_low=$1 THEN t.user_high ELSE t.user_low END other_id,a.username,a.display_name,g.avatar_data_url,
    (SELECT body FROM cmd_dm_messages m WHERE m.thread_id=t.id ORDER BY m.created_at DESC LIMIT 1) last_message,
    (SELECT COUNT(*)::int FROM cmd_dm_messages m WHERE m.thread_id=t.id AND m.sender_user_id<>$1 AND m.read_at IS NULL) unread
    FROM cmd_dm_threads t
    LEFT JOIN cmd_accounts a ON a.id::text=(CASE WHEN t.user_low=$1 THEN t.user_high ELSE t.user_low END)
    LEFT JOIN cmd_global_profiles g ON g.user_id=a.id::text
    WHERE (t.user_low=$1 OR t.user_high=$1) AND NOT EXISTS (
      SELECT 1 FROM cmd_user_blocks b WHERE
       (b.blocker_user_id=$1 AND b.blocked_user_id=(CASE WHEN t.user_low=$1 THEN t.user_high ELSE t.user_low END))
       OR (b.blocked_user_id=$1 AND b.blocker_user_id=(CASE WHEN t.user_low=$1 THEN t.user_high ELSE t.user_low END))
    ) ORDER BY t.updated_at DESC LIMIT 100`,[me]);
  return r.rows.map(x=>({id:String(x.id),username:x.username||"utilisateur",displayName:x.display_name||x.username||"Utilisateur",avatar:x.avatar_data_url||null,lastMessage:x.last_message||"",unread:Number(x.unread||0)}));
}

async function getDmMessages(auth,id){
  const t=await findDmThread(auth,id),me=String(auth.user.id),other=t.user_low===me?t.user_high:t.user_low;
  await pool.query("UPDATE cmd_dm_messages SET read_at=NOW() WHERE thread_id=$1 AND sender_user_id<>$2 AND read_at IS NULL",[t.id,me]);
  const m=await pool.query("SELECT id,sender_user_id,body,created_at FROM cmd_dm_messages WHERE thread_id=$1 ORDER BY created_at ASC LIMIT 500",[t.id]);
  const u=await pool.query("SELECT username,display_name FROM cmd_accounts WHERE id::text=$1 LIMIT 1",[other]);
  return {threadId:String(t.id),other:{id:other,username:u.rows[0]?.username||"utilisateur",displayName:u.rows[0]?.display_name||u.rows[0]?.username||"Utilisateur"},messages:m.rows.map(x=>({id:String(x.id),senderUserId:String(x.sender_user_id),body:x.body,createdAt:x.created_at}))};
}

async function sendDmMessage(auth,input){
  const t=await findDmThread(auth,input.threadId),me=String(auth.user.id),other=t.user_low===me?t.user_high:t.user_low;
  await assertNotBlocked(pool,me,other);
  await assertDmGuildPermitted(pool,me,other);
  const p=await pool.query("SELECT allow_dms FROM cmd_user_preferences WHERE user_id=$1",[other]);
  if(p.rows[0]?.allow_dms===false)throw new Error("Cette personne n’accepte pas les messages privés.");
  const body=String(input.body??"").trim();if(!body)throw new Error("Message vide.");
  const id=crypto.randomUUID();const r=await pool.query("INSERT INTO cmd_dm_messages(id,thread_id,sender_user_id,body) VALUES($1,$2,$3,$4) RETURNING created_at",[id,t.id,me,body]);
  await pool.query("UPDATE cmd_dm_threads SET updated_at=NOW() WHERE id=$1",[t.id]);
  notifyUsers([other],{kind:"message",title:"Message de "+String(auth.user.displayName||auth.user.name||"CMD Sphere"),body,href:"/messages?open="+encodeURIComponent(String(t.id)),room:String(t.id),senderId:me});
  return {id,body,createdAt:r.rows[0].created_at,senderUserId:me};
}



function validCmdUuid(v){
  const str=String(v||"");if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str))throw new Error("Identifiant invalide.");return str;
}
async function createGroupDm(auth,input){
  const me=String(auth.user.id),name=safeText(input.name||"Groupe CMD",100)||"Groupe CMD";
  const usernames=[...new Set((Array.isArray(input.usernames)?input.usernames:[]).map(v=>normalizeUsername(v).key))].slice(0,24);
  if(!usernames.length)throw new Error("Ajoute au moins une personne au groupe.");
  const a=await pool.query("SELECT id,username FROM cmd_accounts WHERE username_key=ANY($1::text[])",[usernames]);
  if(a.rows.length!==usernames.length)throw new Error("Un des membres CMD Sphere est introuvable.");
  const ids=[...new Set(a.rows.map(r=>String(r.id)))].filter(id=>id!==me);
  if(!ids.length)throw new Error("Ajoute une autre personne.");
  for(const uid of ids){await assertNotBlocked(pool,me,uid);await assertDmGuildPermitted(pool,me,uid);}
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)await assertNotBlocked(pool,ids[i],ids[j]);
  const prefs=await pool.query("SELECT user_id,allow_dms FROM cmd_user_preferences WHERE user_id=ANY($1::text[])",[ids]);
  if(prefs.rows.some(x=>x.allow_dms===false))throw new Error("Une personne n'accepte pas les messages privés.");
  const client=await pool.connect(),id=crypto.randomUUID();
  try{await client.query("BEGIN");await client.query("INSERT INTO cmd_group_dms(id,name,owner_user_id) VALUES($1,$2,$3)",[id,name,me]);for(const uid of [me,...ids])await client.query("INSERT INTO cmd_group_dm_members(group_id,user_id) VALUES($1,$2)",[id,uid]);await client.query("COMMIT")}
  catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
  return {id,name,members:ids.length+1};
}
async function requireGroupDm(auth,id){
  const groupId=validCmdUuid(id);
  const r=await pool.query("SELECT g.id,g.name,g.owner_user_id FROM cmd_group_dms g JOIN cmd_group_dm_members m ON m.group_id=g.id AND m.user_id=$2 WHERE g.id=$1 LIMIT 1",[groupId,String(auth.user.id)]);
  if(!r.rows[0])throw new Error("Tu n'es pas membre de ce groupe.");return r.rows[0];
}
async function listGroupDms(auth){
  const r=await pool.query("SELECT g.id,g.name,g.updated_at,(SELECT body FROM cmd_group_dm_messages m WHERE m.group_id=g.id ORDER BY created_at DESC LIMIT 1) AS last_message,(SELECT COUNT(*)::int FROM cmd_group_dm_members mm WHERE mm.group_id=g.id) AS member_count FROM cmd_group_dms g JOIN cmd_group_dm_members gm ON gm.group_id=g.id AND gm.user_id=$1 ORDER BY g.updated_at DESC LIMIT 100",[String(auth.user.id)]);
  return r.rows.map(g=>({id:String(g.id),name:g.name,lastMessage:g.last_message||"",memberCount:Number(g.member_count||0)}));
}
async function getGroupDmMessages(auth,id){
  const g=await requireGroupDm(auth,id);
  const [messages,members]=await Promise.all([
    pool.query("SELECT m.id,m.sender_user_id,m.body,m.created_at,a.username,a.display_name,p.avatar_data_url FROM cmd_group_dm_messages m LEFT JOIN cmd_accounts a ON a.id::text=m.sender_user_id LEFT JOIN cmd_global_profiles p ON p.user_id=m.sender_user_id WHERE m.group_id=$1 ORDER BY m.created_at DESC LIMIT 500",[g.id]),
    pool.query("SELECT m.user_id,a.username,a.display_name FROM cmd_group_dm_members m LEFT JOIN cmd_accounts a ON a.id::text=m.user_id WHERE m.group_id=$1 ORDER BY m.joined_at",[g.id])
  ]);
  return {groupId:String(g.id),name:g.name,other:{displayName:g.name},members:members.rows.map(m=>({userId:m.user_id,username:m.username||"Utilisateur",displayName:m.display_name||m.username||"Utilisateur"})),messages:messages.rows.reverse().map(m=>({id:String(m.id),senderUserId:String(m.sender_user_id),senderName:m.display_name||m.username||"Utilisateur",avatar:m.avatar_data_url||null,body:m.body,createdAt:m.created_at}))};
}
async function sendGroupDmMessage(auth,input){
  const g=await requireGroupDm(auth,input.groupId),body=String(input.body??"").trim();if(!body)throw new Error("Message vide.");
  // Existing conversations and membership stay intact. No new message crosses a block.
  const peers=await pool.query("SELECT user_id FROM cmd_group_dm_members WHERE group_id=$1 AND user_id<>$2",[g.id,String(auth.user.id)]);
  for(const peer of peers.rows){
    await assertNotBlocked(pool,String(auth.user.id),String(peer.user_id));
    await assertDmGuildPermitted(pool,String(auth.user.id),String(peer.user_id));
  }
  const id=crypto.randomUUID(),uid=String(auth.user.id),r=await pool.query("INSERT INTO cmd_group_dm_messages(id,group_id,sender_user_id,body) VALUES($1,$2,$3,$4) RETURNING created_at",[id,g.id,uid,body]);
  await pool.query("UPDATE cmd_group_dms SET updated_at=NOW() WHERE id=$1",[g.id]);
  const members=await pool.query("SELECT user_id FROM cmd_group_dm_members WHERE group_id=$1 AND user_id<>$2",[g.id,uid]);
  notifyUsers(members.rows.map(x=>x.user_id),{kind:"message",title:"Message · "+g.name,body:String(auth.user.displayName||auth.user.name||"Membre")+": "+body,href:"/messages?open=group:"+encodeURIComponent(String(g.id)),room:"group:"+String(g.id),senderId:uid});
  return {id,body,senderUserId:uid,createdAt:r.rows[0].created_at};
}
async function addGroupDmMember(auth,input){
  const g=await requireGroupDm(auth,input.groupId);
  if(String(g.owner_user_id)!==String(auth.user.id))throw new Error("Seul le créateur peut ajouter des membres.");
  const key=normalizeUsername(input.username).key,r=await pool.query("SELECT id FROM cmd_accounts WHERE username_key=$1 LIMIT 1",[key]);
  if(!r.rows[0])throw new Error("Utilisateur CMD Sphere introuvable.");
  const uid=String(r.rows[0].id),prefs=await pool.query("SELECT allow_dms FROM cmd_user_preferences WHERE user_id=$1",[uid]);
  if(prefs.rows[0]?.allow_dms===false)throw new Error("Cette personne n'accepte pas les messages privés.");
  const count=await pool.query("SELECT COUNT(*)::int AS n FROM cmd_group_dm_members WHERE group_id=$1",[g.id]);
  if(Number(count.rows[0]?.n||0)>=25)throw new Error("Capacité maximale atteinte.");
  await pool.query("INSERT INTO cmd_group_dm_members(group_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING",[g.id,uid]);return {ok:true};
}
function parseCallRoom(room){
  const key=String(room||""),match=/^(dm|group):([0-9a-f-]{36})$/i.exec(key);if(!match)return null;validCmdUuid(match[2]);return {key,type:match[1],id:match[2]};
}
async function requireCallRoom(auth,room){
  const r=parseCallRoom(room);if(!r)throw new Error("Salon d'appel invalide.");if(r.type==="dm")await findDmThread(auth,r.id);else await requireGroupDm(auth,r.id);return r;
}
async function callPresenceList(room){
  const r=await pool.query("SELECT peer_id::text,user_id,display_name,video_on FROM cmd_call_presence WHERE room_key=$1 AND last_seen>NOW()-INTERVAL '180 seconds' ORDER BY joined_at",[room]);
  return r.rows.map(p=>({peerId:String(p.peer_id),userId:p.user_id,name:p.display_name,videoOn:p.video_on}));
}
async function joinCallRoom(auth,input){
  const room=(await requireCallRoom(auth,input.room)).key,peer=validCmdUuid(input.peerId),name=safeText(auth.user.displayName||auth.user.name||"CMD",80);
  await pool.query("DELETE FROM cmd_call_presence WHERE last_seen<NOW()-INTERVAL '180 seconds'");
  await pool.query("DELETE FROM cmd_call_signals WHERE created_at<NOW()-INTERVAL '10 minutes'");
  const before=await callPresenceList(room);
  const joined=await pool.query("INSERT INTO cmd_call_presence(room_key,peer_id,user_id,display_name,video_on) VALUES($1,$2,$3,$4,$5) ON CONFLICT(room_key,peer_id) DO UPDATE SET display_name=EXCLUDED.display_name,video_on=EXCLUDED.video_on,last_seen=NOW() WHERE cmd_call_presence.user_id=EXCLUDED.user_id RETURNING user_id",[room,peer,String(auth.user.id),name,Boolean(input.video)]);
  if(!joined.rowCount)throw new Error("Identifiant de participant déjà utilisé dans cet appel.");
  if(!before.some(p=>String(p.userId)===String(auth.user.id))){
    const parsed=parseCallRoom(room),uid=String(auth.user.id);
    let ids=[];
    if(parsed.type==="dm"){
      const thread=await findDmThread(auth,parsed.id);
      ids=[thread.user_low===uid?thread.user_high:thread.user_low];
    }else{
      const members=await pool.query("SELECT user_id FROM cmd_group_dm_members WHERE group_id=$1 AND user_id<>$2",[parsed.id,uid]);
      ids=members.rows.map(x=>x.user_id);
    }
    notifyUsers(ids,{kind:"call",title:name+" t'appelle",body:Boolean(input.video)?"Appel vidéo entrant sur CMD Sphere":"Appel vocal entrant sur CMD Sphere",href:"/call?room="+encodeURIComponent(room)+"&video="+(input.video?"1":"0"),room,senderId:uid});
  }
  return {ok:true,peers:await callPresenceList(room)};
}
async function pollCallRoom(auth,input){
  const room=(await requireCallRoom(auth,input.room)).key,peer=validCmdUuid(input.peerId),uid=String(auth.user.id);
  const own=await pool.query("UPDATE cmd_call_presence SET last_seen=NOW(),video_on=$4 WHERE room_key=$1 AND peer_id=$2 AND user_id=$3 RETURNING peer_id",[room,peer,uid,Boolean(input.video)]);
  if(!own.rows[0])throw new Error("Tu n'as pas rejoint cet appel.");
  const after=Math.max(0,Number(input.after)||0);
  const signals=await pool.query("SELECT id,from_peer::text AS from_peer,signal_type,payload FROM cmd_call_signals WHERE room_key=$1 AND to_peer=$2 AND id>$3 ORDER BY id ASC LIMIT 150",[room,peer,after]);
  return {ok:true,peers:(await callPresenceList(room)).filter(p=>p.peerId!==peer),signals:signals.rows.map(r=>({id:Number(r.id),from:r.from_peer,type:r.signal_type,payload:r.payload}))};
}
async function signalCallRoom(auth,input){
  const room=(await requireCallRoom(auth,input.room)).key,from=validCmdUuid(input.peerId),to=validCmdUuid(input.toPeer),uid=String(auth.user.id),type=String(input.type||"");
  if(!["offer","answer","ice"].includes(type))throw new Error("Signal inconnu.");
  if(from===to)throw new Error("Impossible de transmettre un signal à soi-même.");
  const json=JSON.stringify(input.payload||{});if(json.length>30000)throw new Error("Signal WebRTC trop volumineux.");
  const active=await pool.query("SELECT peer_id::text FROM cmd_call_presence WHERE room_key=$1 AND ((peer_id=$2 AND user_id=$4) OR peer_id=$3) AND last_seen>NOW()-INTERVAL '180 seconds'",[room,from,to,uid]);
  if(!active.rows.some(x=>x.peer_id===from)||!active.rows.some(x=>x.peer_id===to))throw new Error("Participant indisponible.");
  await pool.query("INSERT INTO cmd_call_signals(room_key,from_peer,to_peer,signal_type,payload) VALUES($1,$2,$3,$4,$5::jsonb)",[room,from,to,type,json]);return {ok:true};
}
async function leaveCallRoom(auth,input){
  const room=(await requireCallRoom(auth,input.room)).key,peer=validCmdUuid(input.peerId);
  await pool.query("DELETE FROM cmd_call_presence WHERE room_key=$1 AND peer_id=$2 AND user_id=$3",[room,peer,String(auth.user.id)]);return {ok:true};
}
async function activeCallRooms(auth){
  const uid=String(auth.user.id);
  const r=await pool.query("SELECT p.room_key,COUNT(*)::int AS participants FROM cmd_call_presence p WHERE p.last_seen>NOW()-INTERVAL '180 seconds' AND ((p.room_key LIKE 'dm:%' AND EXISTS (SELECT 1 FROM cmd_dm_threads t WHERE p.room_key='dm:'||t.id::text AND (t.user_low=$1 OR t.user_high=$1))) OR (p.room_key LIKE 'group:%' AND EXISTS (SELECT 1 FROM cmd_group_dm_members m WHERE p.room_key='group:'||m.group_id::text AND m.user_id=$1))) GROUP BY p.room_key ORDER BY p.room_key LIMIT 100",[uid]);
  return {rooms:r.rows.map(x=>({room:x.room_key,participants:Number(x.participants)}))};
}

function messagesPage(auth,threads,prefs,nav={native:[],discord:[],folders:[],layout:[]},friends={incoming:[],outgoing:[],friends:[]},meProfile={},groups=[]){
  const native=Array.isArray(nav.native)?nav.native:[],sourceIds=new Set(native.map(g=>String(g.source_discord_id||"")).filter(Boolean));
  const discord=(Array.isArray(nav.discord)?nav.discord:[]).filter(g=>!sourceIds.has(String(g.id||"")));
  const folders=Array.isArray(nav.folders)?nav.folders:[],layout=Array.isArray(nav.layout)?nav.layout:[];
  const entries=new Map();
  for(const g of native)entries.set("native:"+g.id,{key:"native:"+g.id,kind:"native",g});
  for(const g of discord)entries.set("discord:"+g.id,{key:"discord:"+g.id,kind:"discord",g});
  const foldered=new Set();
  function iconFor(entry,mini=false){
    const g=entry.g||{},url=entry.kind==="discord"?discordGuildIcon(g):String(g.icon||"");
    return url?'<img src="'+escHtml(url)+'" alt="">':'<span>'+escHtml(String(g.name||"?").slice(0,mini?1:2).toUpperCase())+'</span>';
  }
  function serverAnchor(entry,inFolder=false){
    const g=entry.g||{},href=entry.kind==="native"?("/native/"+encodeURIComponent(g.id)):("/dashboard?openGuild="+encodeURIComponent(g.id));
    const unread=entry.kind==="native"?Number(g.unread_count||0):0;
    return '<a class="railSrv '+(inFolder?"folderChild":"")+'" data-layout-key="'+(inFolder?"":escHtml(entry.key))+'" href="'+href+'" title="'+escHtml(g.name||"Serveur")+'">'+iconFor(entry)+(unread?'<i class="railBadge">'+Math.min(99,unread)+'</i>':'')+'</a>';
  }
  const folderNodes=new Map();
  for(const folder of folders){
    const keys=(folder.serverKeys||[]).filter(k=>entries.has(k));if(!keys.length)continue;
    keys.forEach(k=>foldered.add(k));
    const mini=Array.from({length:4},(_,i)=>keys[i]?'<span class="folderMini">'+iconFor(entries.get(keys[i]),true)+'</span>':'<span class="folderMini empty"></span>').join("");
    const total=keys.reduce((n,k)=>n+(entries.get(k)?.kind==="native"?Number(entries.get(k).g.unread_count||0):0),0);
    folderNodes.set("folder:"+folder.id,'<div class="railFolderWrap '+(folder.collapsed?"":"open")+'" data-layout-key="folder:'+escHtml(folder.id)+'" data-folder-id="'+escHtml(folder.id)+'" style="--folder:'+escHtml(folder.color||"#5865F2")+'"><button class="railFolderBtn" type="button" title="'+escHtml(folder.name||"Dossier")+'">'+mini+(total?'<i class="railBadge">'+Math.min(99,total)+'</i>':'')+'</button><div class="railFolderServers">'+keys.map(k=>serverAnchor(entries.get(k),true)).join("")+'</div></div>');
  }
  const topNodes=new Map(folderNodes);
  for(const [key,entry] of entries)if(!foldered.has(key))topNodes.set(key,serverAnchor(entry,false));
  const ordered=[],used=new Set();
  for(const key of layout){if(topNodes.has(key)&&!used.has(key)){ordered.push(topNodes.get(key));used.add(key)}}
  for(const [key,node] of topNodes)if(!used.has(key)){ordered.push(node);used.add(key)}
  const serverIcons=ordered.join("");
  const meAvatar=escHtml(meProfile.avatar||auth?.user?.avatar||"/app-icon.webp?v=5"),meName=escHtml(meProfile.displayName||auth?.user?.displayName||auth?.user?.name||"CMD");
  const dmUnread=threads.reduce((n,t)=>n+Number(t.unread||0),0),friendUnread=(friends.incoming||[]).length;
  const featured=native.find(g=>String(g.id)===String(meProfile.featuredTagGuildId||""));
  const tag=featured?.server_tag?'<span class="miniTag">'+escHtml(featured.server_tag_icon||"✦")+' '+escHtml(featured.server_tag)+'</span>':"";
  const deco=decorationEmoji(meProfile.avatarDecoration||"none");
  const groupRows=(groups||[]).map(g=>'<button class="thread groupThread" data-id="group:'+escHtml(g.id)+'"><span class="av groupAv">👥</span><span class="main"><b>'+escHtml(g.name)+'</b><small>'+escHtml(g.lastMessage||g.memberCount+' membres · Groupe CMD')+'</small></span><span class="groupTag">Groupe</span></button>').join("");
  const rows=threads.map(t=>'<button class="thread" data-profile-user="'+escHtml(t.username)+'" data-id="'+escHtml(t.id)+'"><span class="av">'+(t.avatar?'<img src="'+escHtml(t.avatar)+'">':"💬")+'</span><span class="main"><b>'+escHtml(t.displayName)+'</b><small>'+escHtml(t.lastMessage||"Nouvelle conversation")+'</small></span>'+(t.unread?'<i>'+Math.min(99,t.unread)+'</i>':"")+'</button>').join("");
  const allRows=groupRows+rows||'<div class="empty">Aucune conversation.</div>';
  const incoming=(friends.incoming||[]).map(r=>'<div class="friendRow"><span class="av">'+(r.avatar?'<img src="'+escHtml(r.avatar)+'">':"👤")+'</span><span class="main"><b>'+escHtml(r.displayName)+'</b><small>@'+escHtml(r.username)+'</small></span><button class="friendAct accept" data-id="'+escHtml(r.id)+'">✓</button><button class="friendAct decline" data-id="'+escHtml(r.id)+'">×</button></div>').join("")||'<div class="empty">Aucune demande reçue.</div>';
  const outgoing=(friends.outgoing||[]).map(r=>'<div class="friendRow"><span class="av">'+(r.avatar?'<img src="'+escHtml(r.avatar)+'">':"👤")+'</span><span class="main"><b>'+escHtml(r.displayName)+'</b><small>Demande envoyée</small></span><span class="pending">En attente</span></div>').join("")||'<div class="empty">Aucune demande envoyée.</div>';
  const friendRows=(friends.friends||[]).map(r=>'<div class="friendRow" data-profile-user="'+escHtml(r.username)+'"><span class="av">'+(r.avatar?'<img src="'+escHtml(r.avatar)+'">':"👤")+'</span><span class="main"><b>'+escHtml(r.displayName)+'</b><small>'+(r.status?escHtml(r.status):"Ami CMD Sphere")+'</small></span><button class="friendAct messageFriend" data-user="'+escHtml(r.username)+'">💬</button></div>').join("")||'<div class="empty">Ajoute des amis pour les retrouver ici.</div>';
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#35104a"><title>Messages · CMD Sphere</title><style>'+
  '*{box-sizing:border-box}body{margin:0;background:linear-gradient(145deg,#341044,#5b176d,#281032);color:#fff;font-family:Inter,system-ui,-apple-system,Segoe UI,Arial;height:100dvh;overflow:hidden}.app{display:grid;grid-template-columns:82px 330px 1fr;height:100dvh}.rail{background:#0d0a11;border-right:1px solid #ffffff10;padding:10px 9px;display:flex;flex-direction:column;align-items:center;gap:9px;overflow-y:auto}.rail::-webkit-scrollbar{display:none}.railDm,.railSrv,.railHome{width:56px;height:56px;min-height:56px;border-radius:19px;background:#24172d;color:#fff;display:grid;place-items:center;overflow:hidden;text-decoration:none;font-weight:900;transition:.16s;position:relative}.railDm{background:linear-gradient(135deg,#5865f2,#7c3aed);font-size:26px;border-radius:15px}.railHome img,.railSrv img{width:100%;height:100%;object-fit:cover}.railHome:hover,.railSrv:hover{border-radius:15px;background:#5865f2}.railSep{width:36px;height:2px;background:#ffffff17;border-radius:4px}.railAdd{margin-top:auto;background:#24172d;color:#aab5ff;font-size:30px}.railBadge{position:absolute;right:-1px;bottom:-1px;min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#ed4245;color:#fff;border:3px solid #0d0a11;display:grid;place-items:center;font-size:10px;font-style:normal;font-weight:1000}.railFolderWrap{width:58px;display:flex;flex-direction:column;align-items:center;gap:6px;border-radius:18px;padding:3px 1px;position:relative}.railFolderBtn{width:56px;height:56px;border:0;border-radius:18px;background:color-mix(in srgb,var(--folder) 30%,#24172d);display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:3px;padding:7px;position:relative}.folderMini{border-radius:7px;background:#15121a;overflow:hidden;display:grid;place-items:center;font-size:9px}.folderMini img{width:100%;height:100%;object-fit:cover}.folderMini.empty{background:#ffffff0b}.railFolderServers{display:none;flex-direction:column;gap:6px}.railFolderWrap.open .railFolderServers{display:flex}.railFolderWrap.open{background:color-mix(in srgb,var(--folder) 16%,transparent)}.side{background:#1e1f22f2;border-right:1px solid #ffffff12;display:flex;flex-direction:column;min-width:0;position:relative}.head{padding:13px;border-bottom:1px solid #ffffff10}.bar{display:flex;align-items:center;gap:10px}.bar a{color:#fff;text-decoration:none}.dmTools{display:grid;grid-template-columns:44px 44px 1fr 44px;gap:7px;margin-top:11px}.dmTools button{border:0;border-radius:10px;background:#2b2d31;color:#fff;min-height:42px;font-weight:850}.dmTools .friendsBtn{background:#4b2b58}.dmTools .friendsBtn b{background:#ed4245;border-radius:999px;padding:1px 5px;font-size:10px}.search{display:flex;gap:8px;margin-top:9px}.search input{flex:1;background:#111214;border:1px solid #ffffff18;color:#fff;border-radius:10px;padding:10px}.search button{width:44px;border:0;border-radius:10px;background:#5865f2;color:#fff;font-size:22px}.results{display:none;background:#111214;border:1px solid #ffffff16;border-radius:10px;margin-top:8px;overflow:hidden;position:absolute;left:13px;right:13px;top:142px;z-index:20}.results.on{display:block}.result{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center;width:100%;background:#1e1f22;border:0;border-bottom:1px solid #ffffff10;color:#fff;text-align:left;padding:10px}.result button{border:0;border-radius:8px;background:#5865f2;color:#fff;padding:7px 9px}.threads{overflow:auto;padding:8px;flex:1}.thread{width:100%;display:flex;gap:10px;align-items:center;border:0;background:transparent;color:#fff;padding:10px;border-radius:11px;text-align:left}.thread:hover,.thread.active{background:#ffffff12}.av{width:44px;height:44px;border-radius:50%;background:#35373c;display:grid;place-items:center;overflow:hidden;flex:none}.av img{width:100%;height:100%;object-fit:cover}.main{min-width:0;flex:1}.main b,.main small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.main small{color:#b5bac1}.thread>i{background:#ed4245;border-radius:999px;min-width:22px;height:22px;display:grid;place-items:center;font-style:normal;font-size:11px}.prefs{border-top:1px solid #ffffff10;padding:7px 10px}.pref{display:flex;justify-content:space-between;gap:10px;font-size:12px;margin:6px 0}.mebar{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:9px;align-items:center;padding:9px;border-top:1px solid #ffffff10;background:#17181d;position:relative}.meIdent{display:contents;cursor:pointer}.mebar img{width:42px;height:42px;border-radius:50%;object-fit:cover;border:3px solid #7c3aed}.mebar b,.mebar small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mebar small{color:#aeb4c0}.meActions{display:flex;gap:4px}.meActions button,.meActions a{width:32px;height:32px;border:0;border-radius:9px;background:#ffffff0b;color:#fff;display:grid;place-items:center;text-decoration:none;position:relative}.chat{display:flex;flex-direction:column;background:#211126aa;min-width:0}.chatHead{min-height:64px;padding:10px 14px;display:flex;align-items:center;gap:8px;justify-content:space-between;border-bottom:1px solid #ffffff10;font-weight:900}.chatHead>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.callActions{display:flex;align-items:center;gap:5px}.callActions button{border:0;border-radius:9px;background:#46305c;color:#fff;padding:9px;font-size:18px}.callActions button:disabled{opacity:.35}.newGroup{width:100%;border:1px dashed #8e6bc7;background:#2c1c3e;color:#e8d5ff;border-radius:11px;padding:12px;font-size:14px;font-weight:850;text-align:left}.groupTag{font-size:10px;color:#d5b9ff;background:#49265e;border-radius:6px;padding:5px}.groupAv{background:linear-gradient(130deg,#4d1a7b,#703b9d)}.msgs{flex:1;overflow:auto;padding:16px;display:flex;flex-direction:column;gap:9px}.bubble{max-width:80%;padding:10px 12px;border-radius:15px;background:#35373c;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere}.bubble.me{align-self:flex-end;background:#5865f2}.bubble small{display:block;opacity:.65;margin-top:4px;font-size:10px}.bubble .sender{display:block;color:#cfabff;margin-bottom:5px;font-size:12px}.composer{display:flex;gap:8px;padding:12px}.composer input{flex:1;background:#383a40;border:0;color:#fff;border-radius:11px;padding:12px}.composer button{border:0;border-radius:11px;background:#5865f2;color:#fff;font-weight:900;padding:0 16px}.empty{padding:18px;color:#b5bac1}.friendsPanel{display:none;position:absolute;inset:0;background:#1e1f22;z-index:25;overflow:auto;padding:14px}.friendsPanel.on{display:block}.friendsTop{display:flex;align-items:center;gap:8px}.friendsTop h2{flex:1;margin:0}.friendTabs{display:flex;gap:6px;margin:12px 0}.friendTabs button{border:0;border-radius:9px;background:#2b2d31;color:#fff;padding:8px 10px}.friendSection{display:none}.friendSection.on{display:block}.friendRow{display:flex;gap:9px;align-items:center;padding:9px;border-radius:10px}.friendRow:hover{background:#ffffff0b}.friendAct{border:0;border-radius:9px;background:#3f4147;color:#fff;width:34px;height:34px}.friendAct.accept{background:#248046}.friendAct.decline{background:#da373c}.pending{font-size:11px;color:#b5bac1}.profilePop{display:none;position:absolute;left:8px;right:8px;bottom:69px;background:#111214;border:1px solid #ffffff18;border-radius:18px;overflow:hidden;box-shadow:0 20px 50px #000b;z-index:35}.profilePop.on{display:block}.profileBanner{height:72px;background:linear-gradient(135deg,'+escHtml(meProfile.accentColor||"#7c3aed")+',#24102f)}.profilePopBody{padding:0 14px 14px;position:relative}.popAvatarWrap{width:76px;height:76px;margin-top:-38px;position:relative}.popAvatar{width:76px;height:76px;border-radius:50%;object-fit:cover;border:5px solid #111214}.popDeco{position:absolute;inset:-8px;display:grid;place-items:start end;font-size:24px;pointer-events:none}.profilePop h3{margin:8px 0 2px}.profilePop p{margin:8px 0;color:#b5bac1;font-size:13px}.miniTag{display:inline-flex;background:#ffffff12;border-radius:7px;padding:4px 7px;font-size:11px;font-weight:900}.popLinks{display:flex;gap:6px;margin-top:10px}.popLinks a{flex:1;text-align:center;text-decoration:none;background:#2b2d31;color:#fff;padding:8px;border-radius:9px}.notifPop{display:none;position:absolute;right:8px;bottom:69px;width:250px;background:#111214;border:1px solid #ffffff18;border-radius:14px;padding:12px;z-index:36;box-shadow:0 20px 50px #000b}.notifPop.on{display:block}.notifLine{display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #ffffff0d}.notifLine:last-child{border:0}.notifDot{position:absolute;right:-3px;top:-3px;min-width:16px;height:16px;border-radius:999px;background:#ed4245;font-size:9px;display:grid;place-items:center;font-weight:1000}.dragging{opacity:.45;transform:scale(.92)}@media(max-width:720px){.app{grid-template-columns:72px minmax(0,1fr)}.rail{padding-left:8px;padding-right:8px}.railDm,.railSrv,.railHome{width:52px;height:52px;min-height:52px}.side{min-width:0}.chat{display:none;position:fixed;inset:0;z-index:50}.app.open .rail,.app.open .side{display:none}.app.open .chat{display:flex}.chatHead{cursor:pointer}}'+
  '.msgPresenceOverlay{display:none;position:fixed;inset:0;z-index:110;background:#000a;align-items:flex-end;justify-content:center}.msgPresenceOverlay.on{display:flex}.msgPresenceCard{background:#202027;width:min(540px,100%);border-radius:25px 25px 0 0;padding:17px 18px calc(20px + env(safe-area-inset-bottom));color:#fff}.msgPresenceCard h2{text-align:center;font-size:21px;margin:0 0 16px}.msgPresenceCard .mode{display:flex;width:100%;border:0;border-bottom:1px solid #ffffff17;background:transparent;color:#e7e8f0;padding:14px 10px;text-align:left;align-items:center;gap:13px;font:inherit}.msgPresenceCard .mode i{width:15px;height:15px;border-radius:50%}.msgPresenceCard .mode b{margin-left:auto}.msgPresenceCard .mode.active{background:#5865f22b;border-radius:9px}.msgPresenceCard label{display:block;margin:13px 0 6px;color:#ddd}.msgPresenceCard input,.msgPresenceCard select{width:100%;padding:12px;border-radius:10px;background:#111119;border:1px solid #ffffff25;color:#fff}.msgPresenceCard .savePresence{display:block;margin-top:15px;border:0;background:#5865f2;color:#fff;font-weight:900;border-radius:12px;padding:13px;width:100%}.msgPresenceCard .closePresence{border:0;background:transparent;color:#fff;font-size:19px;position:absolute;right:20px;top:10px}.msgPresenceHeader{position:relative;text-align:center}.meIdent{touch-action:pan-y}</style></head><body><div class="app" id="app"><nav class="rail"><a class="railDm" href="/messages" title="Messages">💬'+(dmUnread?'<i class="railBadge">'+Math.min(99,dmUnread)+'</i>':"")+'</a><a class="railHome" href="/dashboard" title="CMD Sphere"><img src="/app-icon.webp?v=5" alt="CMD Sphere"></a><div class="railSep"></div><div id="msgRailGuilds" style="display:contents">'+serverIcons+'</div><a class="railSrv railAdd" href="/servers/add" title="Créer ou rejoindre">＋</a></nav><aside class="side"><div class="head"><div class="bar"><b style="font-size:24px">Messages</b><a href="/shop" style="margin-left:auto">🛍️</a><a href="/diamonds/account" title="Mon compte Étoiles" style="display:inline-flex;align-items:center;gap:6px;border:1px solid #a78bfa66;border-radius:12px;padding:9px 12px;background:#261631;color:#fff;text-decoration:none;font-weight:900"><span style="color:#00dfff;text-shadow:0 0 9px #00dfff">★</span> <span id="cmdDiamondBalance">…</span></a><script>(async()=>{const el=document.getElementById("cmdDiamondBalance");if(!el)return;try{const r=await fetch("/api/diamonds/status",{cache:"no-store"});if(!r.ok)return;const d=await r.json();el.textContent=d.owner?"∞":Number(d.balance||0).toLocaleString("fr-FR")}catch{el.textContent="—"}})();</script></div><div class="dmTools"><button id="focusSearch" title="Rechercher">⌕</button><button id="inboxBtn" title="Boîte de réception">✉</button><button id="friendsBtn" class="friendsBtn">👥 Ajouter des amis '+(friendUnread?'<b>'+friendUnread+'</b>':"")+'</button><button id="newDmBtn" title="Nouveau message">＋</button></div><div class="search"><input id="q" placeholder="Rechercher un utilisateur CMD Sphere"><button id="searchGo">＋</button></div><div id="results" class="results"></div></div><div id="threads" class="threads"><button id="newGroup" class="newGroup" type="button">👥 Créer un groupe de messages ＋</button>'+allRows+'</div><div class="prefs"><label class="pref">Messages privés <input id="allowDms" type="checkbox" '+(prefs.allow_dms!==false?"checked":"")+'></label><label class="pref">Demandes de message <input id="allowReq" type="checkbox" '+(prefs.allow_message_requests!==false?"checked":"")+'></label></div><div class="mebar"><span class="meIdent" id="meIdent"><img src="'+meAvatar+'" alt=""><span><b>'+meName+'</b><small>● En ligne '+tag+'</small></span></span><div class="meActions"><button id="notifBtn" title="Notifications">🔔'+((dmUnread+friendUnread)?'<i class="notifDot">'+Math.min(99,dmUnread+friendUnread)+'</i>':"")+'</button><a href="/profile" title="Paramètres">⚙️</a><button id="moreBtn" title="Profil">•••</button></div><div id="profilePop" class="profilePop"><div class="profileBanner"></div><div class="profilePopBody"><div class="popAvatarWrap"><img class="popAvatar" src="'+meAvatar+'" alt=""><span class="popDeco">'+escHtml(deco)+'</span></div><h3>'+meName+'</h3><div>'+tag+'</div><p>'+escHtml(meProfile.status||"En ligne")+'</p><p>'+escHtml(meProfile.bio||"Profil CMD Sphere")+'</p><div class="popLinks"><a href="/profile">Modifier</a><a href="/shop">Boutique</a></div></div></div><div id="notifPop" class="notifPop"><b>Notifications</b><div class="notifLine"><span>Messages privés</span><strong>'+dmUnread+'</strong></div><div class="notifLine"><span>Demandes d’amis</span><strong>'+friendUnread+'</strong></div><div class="notifLine"><span>Serveurs CMD</span><strong>'+native.reduce((n,g)=>n+Number(g.unread_count||0),0)+'</strong></div></div></div><div id="msgPresenceSheet" class="msgPresenceOverlay"><div class="msgPresenceCard"><div class="msgPresenceHeader"><button id="msgPresenceClose" class="closePresence" type="button">✕</button><h2>Changer le statut en ligne</h2></div><button type="button" class="mode" data-mp-mode="online"><i style="background:#23a55a"></i>En ligne<b>◯</b></button><button type="button" class="mode" data-mp-mode="idle"><i style="background:#f0b132"></i>Inactif<b>◯</b></button><button type="button" class="mode" data-mp-mode="dnd"><i style="background:#ed4245"></i>Ne pas déranger<b>◯</b></button><button type="button" class="mode" data-mp-mode="invisible"><i style="background:#949ba4"></i>Invisible<b>◯</b></button><label>Statut personnalisé</label><input id="msgCustomStatus" maxlength="180" placeholder="Que fais-tu en ce moment ?"><label>Effacer le statut</label><select id="msgStatusExpiry"><option value="never">Ne pas supprimer</option><option value="hour">Après 1 heure</option><option value="day">Après 1 jour</option><option value="week">Après 1 semaine</option></select><button class="savePresence" id="msgSavePresence">Enregistrer</button></div></div><div id="friendsPanel" class="friendsPanel"><div class="friendsTop"><h2>Amis</h2><button class="friendAct" id="friendsClose">×</button></div><div class="friendTabs"><button data-tab="incoming">En attente ('+friendUnread+')</button><button data-tab="friends">Tous les amis</button><button data-tab="outgoing">Envoyées</button></div><section class="friendSection on" data-section="incoming">'+incoming+'</section><section class="friendSection" data-section="friends">'+friendRows+'</section><section class="friendSection" data-section="outgoing">'+outgoing+'</section></div></aside><main class="chat"><div id="chatHead" class="chatHead"><button id="msgChatBack" type="button" aria-label="Retour aux conversations" style="border:0;background:transparent;color:#fff;font-size:27px;cursor:pointer">‹</button><span id="chatTitle">Conversation privée</span><div class="callActions"><button id="callVoice" title="Appel vocal" disabled>📞</button><button id="callVideo" title="Appel vidéo" disabled>📹</button><button id="addToGroup" title="Ajouter un membre" disabled>👤＋</button></div></div><div id="msgs" class="msgs"><div class="empty">Choisis une conversation.</div></div><form id="form" class="composer"><input id="msg" placeholder="Envoyer un message privé…" disabled><button id="send" disabled>Envoyer</button></form></main></div><script>'+
  'const ME='+JSON.stringify(String(auth.user.id))+',app=document.getElementById("app"),msgs=document.getElementById("msgs"),msg=document.getElementById("msg"),send=document.getElementById("send");let active=null;'+
  'function e(s){return String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",[String.fromCharCode(34)]:"&quot;"}[c]))}'+
  'async function openThread(id,quiet=false){active=id;const group=id.startsWith("group:");document.querySelectorAll(".thread").forEach(x=>x.classList.toggle("active",x.dataset.id===id));const endpoint=group?"/api/groups/thread/"+encodeURIComponent(id.slice(6)):"/api/dm/thread/"+encodeURIComponent(id);const r=await fetch(endpoint),d=await r.json();if(!r.ok){if(!quiet)alert(d.error||"Erreur");return}if(!quiet){const url=new URL(location.href);url.searchParams.set("open",id);history.replaceState(history.state||{},"",url.pathname+url.search+url.hash)}document.getElementById("chatTitle").textContent=group?d.name:d.other.displayName;document.getElementById("chatTitle").dataset.profileUsername=group?"":d.other.username;document.getElementById("callVoice").disabled=false;document.getElementById("callVideo").disabled=false;document.getElementById("addToGroup").disabled=!group;const atEnd=msgs.scrollHeight-msgs.scrollTop-msgs.clientHeight<180;msgs.innerHTML=d.messages.map(m=>\'<div class="bubble \'+(m.senderUserId===ME?"me":"")+\'">\'+(group?\'<b class="sender">\'+e(m.senderName||"Membre")+\'</b>\':"")+e(m.body)+\'<small>\'+new Date(m.createdAt).toLocaleString("fr-FR",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"})+\'</small></div>\').join("")||\'<div class="empty">Commence la conversation.</div>\';if(!quiet||atEnd)msgs.scrollTop=msgs.scrollHeight;msg.disabled=false;send.disabled=false;app.classList.add("open")}'+
  'document.querySelectorAll(".thread").forEach(b=>b.onclick=()=>openThread(b.dataset.id));document.getElementById("msgChatBack").onclick=()=>document.getElementById("chatTitle").onclick();document.getElementById("chatTitle").onclick=()=>{app.classList.remove("open");active=null;const url=new URL(location.href);url.searchParams.delete("open");history.replaceState(history.state||{},"",url.pathname+url.search+url.hash)};'+
  'document.getElementById("form").onsubmit=async ev=>{ev.preventDefault();if(!active||!msg.value.trim())return;const body=msg.value;msg.value="";const group=active.startsWith("group:");const r=await fetch(group?"/api/groups/send":"/api/dm/send",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(group?{groupId:active.slice(6),body}:{threadId:active,body})}),d=await r.json();if(!r.ok){alert(d.error||"Erreur");msg.value=body;return}openThread(active)};'+
  'async function startUser(username){const rr=await fetch("/api/dm/start",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username})}),dd=await rr.json();if(!rr.ok){alert(dd.error||"Erreur");return}location.href="/messages?open="+encodeURIComponent(dd.thread.id)}'+
  'let timer;document.getElementById("q").oninput=ev=>{clearTimeout(timer);timer=setTimeout(async()=>{const q=ev.target.value.trim(),box=document.getElementById("results");if(!q){box.classList.remove("on");return}const r=await fetch("/api/dm/search?q="+encodeURIComponent(q)),d=await r.json();box.innerHTML=(d.users||[]).map(u=>\'<div class="result"><span><b>\'+e(u.displayName)+\'</b><small style="display:block;color:#b5bac1">@\'+e(u.username)+\'</small></span><button class="msgUser" data-user="\'+e(u.username)+\'">💬</button><button class="addFriend" data-user="\'+e(u.username)+\'">＋ Ami</button></div>\').join("")||\'<div class="empty">Aucun utilisateur</div>\';box.classList.add("on");box.querySelectorAll(".msgUser").forEach(b=>b.onclick=()=>startUser(b.dataset.user));box.querySelectorAll(".addFriend").forEach(b=>b.onclick=async()=>{const r=await fetch("/api/friends/request",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({username:b.dataset.user})}),d=await r.json();if(!r.ok){alert(d.error||"Erreur");return}b.textContent=d.accepted?"✓ Ami":"Envoyée ✓";b.disabled=true})},220)};'+
  'document.getElementById("focusSearch").onclick=document.getElementById("newDmBtn").onclick=document.getElementById("searchGo").onclick=()=>document.getElementById("q").focus();'+
  'document.getElementById("friendsBtn").onclick=document.getElementById("inboxBtn").onclick=()=>document.getElementById("friendsPanel").classList.add("on");document.getElementById("friendsClose").onclick=()=>document.getElementById("friendsPanel").classList.remove("on");'+
  'document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-section]").forEach(s=>s.classList.toggle("on",s.dataset.section===b.dataset.tab))});'+
  'document.querySelectorAll(".accept,.decline").forEach(b=>b.onclick=async()=>{const action=b.classList.contains("accept")?"accept":"decline",r=await fetch("/api/friends/respond",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:b.dataset.id,action})}),d=await r.json();if(!r.ok){alert(d.error||"Erreur");return}location.reload()});document.querySelectorAll(".messageFriend").forEach(b=>b.onclick=()=>startUser(b.dataset.user));'+
  'async function prefs(){await fetch("/api/dm/preferences",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({allowDms:document.getElementById("allowDms").checked,allowMessageRequests:document.getElementById("allowReq").checked})})}document.getElementById("allowDms").onchange=prefs;document.getElementById("allowReq").onchange=prefs;'+
  'document.getElementById("moreBtn").onclick=()=>document.getElementById("profilePop").classList.toggle("on");document.getElementById("notifBtn").onclick=()=>document.getElementById("notifPop").classList.toggle("on");'+
  'let mpMode="online";const mpSheet=document.getElementById("msgPresenceSheet");function mpChoices(){document.querySelectorAll("[data-mp-mode]").forEach(b=>{const active=b.dataset.mpMode===mpMode;b.classList.toggle("active",active);b.querySelector("b").textContent=active?"🔘":"◯"})}async function openMpPresence(){mpSheet.classList.add("on");try{const r=await fetch("/api/profile"),d=await r.json(),p=d.profile||{};mpMode=p.presenceMode||"online";document.getElementById("msgCustomStatus").value=p.status||"";mpChoices()}catch(e){alert("Impossible de charger le statut")}}document.getElementById("msgPresenceClose").onclick=()=>mpSheet.classList.remove("on");mpSheet.onclick=e=>{if(e.target===mpSheet)mpSheet.classList.remove("on")};document.querySelectorAll("[data-mp-mode]").forEach(b=>b.onclick=()=>{mpMode=b.dataset.mpMode;mpChoices()});document.getElementById("msgSavePresence").onclick=async()=>{const btn=document.getElementById("msgSavePresence");btn.disabled=true;try{const r=await fetch("/api/profile/presence",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({mode:mpMode,customStatus:document.getElementById("msgCustomStatus").value,expires:document.getElementById("msgStatusExpiry").value})}),d=await r.json();if(!r.ok)throw new Error(d.error||"Erreur");const labels={online:"🟢 En ligne",idle:"🌙 Inactif",dnd:"⛔ Ne pas déranger",invisible:"⚪ Invisible"};document.querySelector("#meIdent small").textContent=(labels[mpMode]||labels.online)+(d.profile?.status?" · "+d.profile.status:"");mpSheet.classList.remove("on")}catch(e){alert(e.message)}finally{btn.disabled=false}};(()=>{const el=document.getElementById("meIdent");let t=null,held=false,until=0,x=0,y=0;const clear=()=>{clearTimeout(t);t=null};el.onpointerdown=e=>{if(e.pointerType==="mouse"&&e.button!==0)return;held=false;x=e.clientX;y=e.clientY;clear();t=setTimeout(()=>{held=true;until=Date.now()+1000;openMpPresence()},530)};el.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>12)clear()};el.onpointerup=clear;el.onpointercancel=clear;el.oncontextmenu=e=>{e.preventDefault();clear();until=Date.now()+1000;openMpPresence()};el.addEventListener("click",e=>{e.preventDefault();e.stopPropagation();if(held||Date.now()<until)return;location.href="/profile"},true)})();'+
  'document.querySelectorAll(".railFolderBtn").forEach(b=>b.onclick=async()=>{const w=b.closest(".railFolderWrap");w.classList.toggle("open");try{await fetch("/api/folders/collapse",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:w.dataset.folderId,collapsed:!w.classList.contains("open")})})}catch{}});'+
  '(()=>{const rail=document.getElementById("msgRailGuilds");let drag=null,t=null,y=0;[...rail.children].filter(x=>x.dataset.layoutKey).forEach(el=>{el.onpointerdown=ev=>{y=ev.clientY;t=setTimeout(()=>{drag=el;el.classList.add("dragging");try{el.setPointerCapture(ev.pointerId)}catch{}},380)};el.onpointermove=ev=>{if(!drag){if(Math.abs(ev.clientY-y)>8)clearTimeout(t);return}ev.preventDefault();const target=document.elementFromPoint(ev.clientX,ev.clientY)?.closest("#msgRailGuilds > [data-layout-key]");if(target&&target!==drag){const r=target.getBoundingClientRect();rail.insertBefore(drag,ev.clientY<r.top+r.height/2?target:target.nextSibling)}};el.onpointerup=async()=>{clearTimeout(t);if(drag){drag.classList.remove("dragging");drag=null;const itemKeys=[...rail.children].map(x=>x.dataset.layoutKey).filter(Boolean);await fetch("/api/server-layout",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({itemKeys})})}}})})();'+
  'document.getElementById("newGroup").onclick=async()=>{const name=prompt("Nom du nouveau groupe CMD Sphere :","Mon groupe");if(!name)return;const raw=prompt("Pseudos CMD Sphere des membres, séparés par une virgule :");if(!raw)return;const usernames=raw.split(",").map(x=>x.trim()).filter(Boolean);const r=await fetch("/api/groups/create",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({name,usernames})}),d=await r.json();if(!r.ok){alert(d.error||"Erreur");return}location.href="/messages?open=group:"+encodeURIComponent(d.group.id)};'+
  'document.getElementById("addToGroup").onclick=async()=>{if(!active?.startsWith("group:"))return;const username=prompt("Pseudo CMD Sphere à ajouter au groupe :");if(!username)return;const r=await fetch("/api/groups/add",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({groupId:active.slice(6),username})}),d=await r.json();if(!r.ok){alert(d.error||"Erreur");return}alert("Membre ajouté au groupe.");openThread(active)};'+
  'function openCall(video){if(!active)return;const room=active.startsWith("group:")?active:"dm:"+active;location.href="/call?room="+encodeURIComponent(room)+"&video="+(video?"1":"0")}document.getElementById("callVoice").onclick=()=>openCall(false);document.getElementById("callVideo").onclick=()=>openCall(true);'+
  'setInterval(()=>{if(active&&document.visibilityState==="visible"&&!msg.value.trim())openThread(active,true)},5500);'+  'const o=new URLSearchParams(location.search).get("open");if(o)openThread(o);'+
  '</script></body></html>';
}

function serverAddPage(auth,publicGuilds=[]){
  const publicHtml=(publicGuilds||[]).map(g=>'<div class="serverCard"><div><b>'+escHtml(g.name||"Serveur")+'</b><small>'+Number(g.member_count||0)+' membre(s)</small></div><a class="btn" href="'+escHtml(g.inviteUrl||"#")+'">Rejoindre</a></div>').join("")||'<div class="empty">Aucun serveur public pour le moment.</div>';
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#1e1f22"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/app-icon.webp?v=5"><title>Ajouter un serveur · CMD Sphere</title><style>*{box-sizing:border-box}body{margin:0;background:#0d0b10;color:#fff;font-family:Inter,system-ui,-apple-system,Segoe UI,Arial}.wrap{max-width:720px;margin:auto;padding:22px 16px 100px}.head{display:flex;align-items:center;gap:12px;margin-bottom:18px}.head a{color:#fff;text-decoration:none;font-size:28px}.head h1{font-size:24px;margin:0}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}.card{background:#1b1820;border:1px solid #ffffff12;border-radius:18px;padding:16px}.card h2{margin-top:0}.muted{color:#aaa2b0}.btn{display:inline-flex;justify-content:center;align-items:center;text-decoration:none;border:0;border-radius:10px;background:#5865f2;color:#fff;padding:11px 14px;font-weight:900;cursor:pointer}.btn.gray{background:#3b3d44}.wide{width:100%}input{width:100%;background:#0f0d12;color:#fff;border:1px solid #ffffff18;border-radius:10px;padding:12px;font:inherit;margin:7px 0 12px}.check{display:flex;gap:8px;align-items:center;margin:8px 0 14px}.check input{width:auto;margin:0}.serverCard{display:flex;align-items:center;gap:12px;justify-content:space-between;border:1px solid #ffffff10;background:#ffffff07;border-radius:12px;padding:12px;margin:8px 0}.serverCard b,.serverCard small{display:block}.serverCard small{color:#aaa2b0;margin-top:4px}.empty{padding:16px;color:#aaa2b0}@media(max-width:650px){.grid{grid-template-columns:1fr}}</style></head><body><main class="wrap"><div class="head"><a href="/dashboard">←</a><h1>Ajouter un serveur</h1></div><div class="grid"><section class="card"><h2>＋ Créer un serveur</h2><p class="muted">Crée un nouvel espace CMD Sphere.</p><form method="post" action="/servers/create"><input name="name" required maxlength="100" placeholder="Nom du serveur"><label class="check"><input type="checkbox" name="isPublic" value="1"> Visible dans Découvrir</label><button class="btn wide" type="submit">Créer le serveur</button></form></section><section class="card"><h2>🔗 Rejoindre</h2><p class="muted">Utilise un lien ou un code d’invitation CMD Sphere.</p><form method="post" action="/servers/join"><input name="invite" required maxlength="400" placeholder="Lien ou code d’invitation"><button class="btn wide" type="submit">Rejoindre</button></form></section><section class="card"><h2>⬇ Importer Discord</h2><p class="muted">Récupère tous les Discord gérables de ton compte, puis les synchronise.</p><a class="btn wide" href="/dashboard-login?link=1&next=/dashboard?sync=1">Synchroniser mon Discord</a><form method="post" action="/servers/import" style="margin-top:10px"><button class="btn gray wide" type="submit">Forcer l’import maintenant</button></form></section><section class="card"><h2>◎ Découvrir</h2><p class="muted">Serveurs CMD Sphere publics.</p>'+publicHtml+'</section></div></main></body></html>';
}
function serverFormError(message){
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#0d0b10;color:#fff;font-family:system-ui;padding:30px"><h1>CMD Sphere</h1><p>'+escHtml(message)+'</p><a style="color:#9ea7ff" href="/servers/add">← Retour</a></body>';
}

function nativeGuildPage(auth,d){
  const g=d.guild||{},gid=String(g.id||""),name=escHtml(g.name||"Serveur CMD Sphere"),icon=String(g.icon||"");
  const cats=(d.channels||[]).filter(x=>x.type==="category"),chs=(d.channels||[]).filter(x=>x.type!=="category");
  const channelRow=x=>{
    const openable=["text","announcement","forum","media","voice"].includes(String(x.type||"")),unread=Number(x.unread_count||0);
    if(!openable)return '<div class="ch static"><span>'+(x.type==="voice"?"🔊":"#")+'</span><b>'+escHtml(x.name)+'</b><small>'+escHtml(x.type||"salon")+'</small></div>';
    return '<button class="ch openCh" type="button" data-id="'+escHtml(x.id)+'" data-name="'+escHtml(x.name)+'" data-type="'+escHtml(x.type||"text")+'"><span>'+(x.type==="voice"?"🔊":"#")+'</span><b>'+escHtml(x.name)+'</b><small>CMD Sphere</small>'+(unread?'<i>'+Math.min(99,unread)+'</i>':'')+'<em>›</em></button>';
  };
  const channels=cats.map(cat=>'<section class="cat"><h3>⌄ '+escHtml(cat.name)+'</h3>'+chs.filter(x=>String(x.source_parent_id||"")===String(cat.source_channel_id||cat.id)).map(channelRow).join("")+'</section>').join("")+
    chs.filter(x=>!x.source_parent_id).map(channelRow).join("");
  return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#12051f"><link rel="manifest" href="/manifest.webmanifest"><title>'+name+' · CMD Sphere</title><style>'+
  '*{box-sizing:border-box}body{margin:0;background:#1e1f22;color:#fff;font-family:Inter,system-ui,-apple-system,Segoe UI,Arial;min-height:100dvh}.top{position:sticky;top:0;z-index:8;display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 12px 10px;background:#17101df2;border-bottom:1px solid #ffffff12;backdrop-filter:blur(14px)}.top a{color:#fff;text-decoration:none;font-size:28px}.top img,.fallback{width:44px;height:44px;border-radius:14px;object-fit:cover;background:#2c2035;display:grid;place-items:center;font-weight:900}.top h1{font-size:18px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wrap{max-width:780px;margin:auto;padding:12px 12px 90px}.serverHead{padding:14px;border-radius:16px;background:linear-gradient(135deg,#351644,#201026);border:1px solid #ffffff10}.muted{color:#aaa2b0}.actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.btn{border:0;border-radius:10px;background:#35373c;color:#fff;padding:9px 11px;font-weight:800;text-decoration:none}.primary{background:#5865f2}.cat{margin-top:15px}.cat h3{font-size:13px;color:#b5bac1;margin:8px 8px;font-weight:900}.ch{width:100%;min-height:52px;display:grid;grid-template-columns:28px minmax(0,1fr) auto auto;align-items:center;gap:7px;border:0;border-radius:10px;background:transparent;color:#b5bac1;padding:9px 11px;text-align:left;font:inherit}.ch:hover,.ch:active{background:#ffffff0d;color:#fff}.ch>span{font-size:21px;font-weight:900}.ch>b{overflow:visible;text-overflow:clip;white-space:normal;overflow-wrap:anywhere;line-height:1.3}.ch small{display:none}.ch{grid-template-columns:28px minmax(0,1fr) auto;cursor:pointer}.ch.static{grid-template-columns:28px minmax(0,1fr)}.ch i{min-width:22px;height:22px;padding:0 5px;border-radius:999px;background:#ed4245;color:#fff;display:grid;place-items:center;font-size:10px;font-style:normal;font-weight:1000}.ch em{font-size:24px;font-style:normal}.ch.static{grid-template-columns:28px minmax(0,1fr) auto}.overlay{display:none;position:fixed;inset:0;z-index:50;background:#313338;color:#dbdee1;grid-template-rows:auto minmax(0,1fr) auto}.overlay.on{display:grid}.chatHead{display:flex;align-items:center;gap:9px;min-height:66px;padding:calc(9px + env(safe-area-inset-top)) 12px 9px;background:#2b2d31;border-bottom:1px solid #1f2023}.back{border:0;background:transparent;color:#fff;font-size:30px;width:40px}.chatTitle{min-width:0;flex:1}.chatTitle b,.chatTitle small{display:block}.chatTitle small{color:#b5bac1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.messages{overflow:auto;padding:12px 8px 18px}.msg{display:flex;gap:10px;padding:7px 8px;border-radius:8px}.msg:hover{background:#2e3035}.avatar{width:42px;height:42px;min-width:42px;border-radius:50%;overflow:hidden;background:#1e1f22;display:grid;place-items:center;font-weight:900}.avatar img{width:100%;height:100%;object-fit:cover}.body{min-width:0;flex:1}.meta{display:flex;gap:7px;align-items:center}.meta time{color:#949ba4;font-size:11px}.text{white-space:pre-wrap;word-break:break-word;line-height:1.42}.composerWrap{padding:8px 10px calc(8px + env(safe-area-inset-bottom));background:#2b2d31}.composer{display:flex;gap:7px}.composer textarea{flex:1;min-height:46px;max-height:120px;resize:none;border:0;border-radius:12px;background:#383a40;color:#fff;padding:12px;font:inherit}.composer button{border:0;border-radius:11px;background:#5865f2;color:#fff;font-weight:900;padding:0 15px}.forumList{display:none}.forumList header{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px;border-bottom:1px solid #ffffff18}.forumList input{width:100%;padding:12px;border:0;background:#383a40;color:white;border-radius:9px}.forumList .forumItems{padding:10px;overflow:auto;flex:1}.forumItem{display:block;width:100%;text-align:left;padding:13px;margin:8px 0;border:1px solid #ffffff18;border-radius:10px;background:#33343a;color:white;cursor:pointer}.forumItem small{display:block;color:#b5bac1;margin-top:6px}.forumList .newPost{padding:9px;border:0;border-radius:8px;background:#5865f2;color:#fff;cursor:pointer}@media(min-width:900px){body.forumMode .forumList{display:flex;position:absolute;left:330px;top:0;bottom:0;width:clamp(260px,28vw,410px);flex-direction:column;background:#2b2d31;border-right:1px solid #ffffff19}body.forumMode .overlay{left:calc(330px + clamp(260px,28vw,410px))}body.forumMode .overlay:not(.on) .chatHead{visibility:visible}}@media(min-width:900px) and (max-width:1100px){body.forumMode .forumList{left:275px}body.forumMode .overlay{left:calc(275px + clamp(260px,28vw,410px))}}.empty{padding:24px;color:#b5bac1;text-align:center}@media(min-width:900px){body{height:100dvh;overflow:hidden}.top{width:330px;height:65px;position:absolute;top:0;left:0;padding:10px 14px;z-index:12}.wrap{position:absolute;top:65px;bottom:0;left:0;width:330px;max-width:none;margin:0;padding:12px 12px 24px;overflow-y:auto;border-right:1px solid #ffffff19;background:#24212d}.serverHead{padding:10px;border-radius:9px}.cat{margin-top:13px}.ch{min-height:39px;padding:6px 9px}.ch.openCh.selected{background:#6558a6;color:#fff}.overlay{display:grid;position:absolute;top:0;bottom:0;left:330px;right:0;inset:auto;z-index:3;grid-template-rows:auto minmax(0,1fr) auto;background:#313338}.overlay:not(.on) .messages,.overlay:not(.on) .composerWrap{visibility:hidden}.overlay:not(.on) .chatHead{visibility:hidden}.overlay:not(.on):after{content:"Choisis un salon à gauche pour afficher la conversation";position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#b5bac1;text-align:center;max-width:80%}.chatHead{min-height:65px;padding:10px 18px}.chatHead .back{display:none}.messages{padding:18px 24px}.composerWrap{padding:12px 20px 20px}.composer textarea{min-height:52px}}@media(min-width:900px) and (max-width:1100px){.top,.wrap{width:275px}.overlay{left:275px}}</style></head><body>'+
  '<header class="top"><a href="/dashboard?openNative='+encodeURIComponent(gid)+'">‹</a>'+(icon?'<img src="'+escHtml(icon)+'" alt="">':'<div class="fallback">'+escHtml(String(g.name||"?").slice(0,2).toUpperCase())+'</div>')+'<h1>'+name+'</h1></header>'+
  '<main class="wrap"><section class="serverHead"><b>'+name+'</b><div class="muted">'+Number(g.member_count||1)+' membre(s) · CMD Sphere autonome</div>'+(g.founder_auto_boost?'<span style="color:#83fbe8;font-size:12px;font-weight:800">👑 ★ Boost fondateur permanent</span>':'')+'<div class="actions"><button class="btn primary" id="copyInvite">Copier invitation</button><a class="btn" href="/profile?server='+encodeURIComponent(gid)+'">Profil du serveur</a></div></section><div>'+ (channels||'<div class="empty">Aucun salon synchronisé.</div>') +'</div></main>'+
  '<section class="forumList" id="forumList"><header><b>Publications</b><button type="button" class="newPost" id="newForumPost">Nouveau post</button></header><div style="padding:10px"><input id="forumSearch" placeholder="Rechercher une publication…" aria-label="Rechercher une publication"></div><div class="forumItems" id="forumItems"></div></section>'+ 
  '<section class="overlay" id="chat"><header class="chatHead"><button class="back" id="closeChat">‹</button><div class="chatTitle"><b id="title"># salon</b><small id="sub">CMD Sphere · sans bot</small></div><button class="btn" id="archiveToggle" type="button" title="Afficher les anciens messages Discord">Archives Discord</button><button class="btn" id="refreshChat">↻</button></header><div class="messages" id="messages"><div class="empty">Chargement…</div></div><div class="composerWrap"><form class="composer" id="composer"><textarea id="input" placeholder="Envoyer un message dans ce salon…"></textarea><button>Envoyer</button></form></div></section>'+
  '<script>const GID='+JSON.stringify(gid)+',ME='+JSON.stringify(String(auth.user?.id||''))+';let active=null,poll=null,archiveMode=false,forumPost=null,forumCreating=false;const $=s=>document.querySelector(s);function esc(v){return String(v??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",\'"\':"&quot;"}[c]))}function when(v){try{return new Date(v).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch{return""}}async function api(url,opt){const r=await fetch(url,{cache:"no-store",...opt,headers:{"content-type":"application/json",...(opt?.headers||{})}}),d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Erreur");return d}function renderAttachmentLinks(files){return (Array.isArray(files)?files:[]).map(f=>{const url=String(f.url||f.proxy_url||"");if(!url.startsWith("https://")&&!/^data:(image[/](png|jpeg|webp|gif)|audio[/](webm|mpeg|mp4)|video[/](mp4|webm|quicktime)|application[/]pdf|text[/]plain);base64,/.test(url))return "";const title=esc(f.filename||"Fichier");const safe=esc(url);return "<p><a href=\'"+safe+"\' target=\'_blank\' rel=\'noopener noreferrer\'>📎 "+title+"</a></p>"}).join("")}function render(d){const desktopForum=document.body.classList.contains("forumMode")&&window.innerWidth>=900;const rows=desktopForum&&forumPost?(d.messages||[]).filter(m=>String(m.id)===String(forumPost)||String(m.referencedMessage?.id||"")===String(forumPost)):(d.messages||[]);$("#messages").innerHTML=rows.slice().reverse().map(m=>{const a=m.author||{},av=a.avatar&&/^https:\\/\\//.test(a.avatar)?\'<img src="\'+esc(a.avatar)+\'" alt="">\':\'<span>\'+esc(String(a.username||"?").slice(0,1).toUpperCase())+\'</span>\';return \'<article class="msg" data-message-id="\'+esc(m.id)+\'" data-cmd-author-id="\'+esc(a.id||"")+\'" data-cmd-author-name="\'+esc(a.username||"Utilisateur")+\'" data-cmd-source="cmd"><div class="avatar">\'+av+\'</div><div class="body"><div class="meta"><b>\'+esc(a.username||"Utilisateur")+\'</b><time>\'+esc(when(m.timestamp))+\'</time></div><div class="text">\'+esc(m.content||"").replace(/\\n/g,"<br>")+renderAttachmentLinks(m.attachments)+\'</div></div></article>\'}).join("")||\'<div class="empty">Aucun message. Écris le premier.</div>\';$("#messages").scrollTop=$("#messages").scrollHeight;$("#sub").textContent=(d.channel?.topic?d.channel.topic+" · ":"")+(archiveMode?"Archives Discord · lecture seule":"CMD Sphere · sans bot")}async function load(){if(!active)return;try{const d=await api((archiveMode?"/api/native/history":"/api/native/messages")+"?includeArchive="+(archiveMode?"0":"1")+"&guildId="+encodeURIComponent(GID)+"&channelId="+encodeURIComponent(active)+"&limit=100");render(d);const list=$("#forumItems");list.textContent="";if(document.body.classList.contains("forumMode")){for(const m of (d.messages||[]).filter(x=>!x.referencedMessage).slice().reverse()){const b=document.createElement("button");b.type="button";b.className="forumItem";b.textContent=(m.content||"Publication").slice(0,140);const meta=document.createElement("small");meta.textContent=(m.author?.username||"Membre")+" · "+when(m.timestamp);b.append(meta);b.onclick=()=>{if(window.innerWidth>=900){forumPost=String(m.id);render(d)}else document.querySelector(".msg[data-message-id=\'"+CSS.escape(String(m.id))+"\']")?.scrollIntoView({block:"center",behavior:"smooth"})};list.append(b)}if(!list.children.length)list.textContent="Aucune publication pour le moment."}}catch(e){$("#sub").textContent=e.message}}async function openCh(id,name){forumPost=null;forumCreating=false;archiveMode=false;$("#archiveToggle").textContent="Archives Discord";$("#input").disabled=false;$("#composer").querySelector("button").disabled=false;document.body.classList.toggle("forumMode",document.querySelector(".openCh[data-id=\'"+CSS.escape(id)+"\']")?.dataset.type==="forum");document.querySelectorAll(".openCh").forEach(b=>b.classList.toggle("selected",b.dataset.id===id));active=id;$("#title").textContent="# "+name;$("#chat").classList.add("on");await load();clearInterval(poll);poll=setInterval(load,3500);$("#input").focus()}document.querySelector("#newForumPost").onclick=()=>{if(!active)return;forumCreating=true;forumPost=null;document.querySelector("#input").focus();document.querySelector("#input").placeholder="Titre et contenu de la nouvelle publication…"};document.querySelector("#forumSearch").oninput=e=>{const q=e.target.value.toLowerCase();document.querySelectorAll(".forumItem").forEach(x=>x.hidden=!x.textContent.toLowerCase().includes(q))};document.querySelectorAll(".openCh").forEach(b=>b.onclick=()=>openCh(b.dataset.id,b.dataset.name));const queryChannel=new URLSearchParams(location.search).get("channel");if(queryChannel){const target=Array.from(document.querySelectorAll(".openCh")).find(b=>b.dataset.id===queryChannel);if(target)openCh(target.dataset.id,target.dataset.name)}$("#closeChat").onclick=()=>{$("#chat").classList.remove("on");clearInterval(poll);poll=null;active=null};$("#refreshChat").onclick=load;$("#archiveToggle").onclick=async()=>{archiveMode=!archiveMode;$("#archiveToggle").textContent=archiveMode?"Messages CMD Sphere":"Archives Discord";$("#input").disabled=archiveMode;$("#composer").querySelector("button").disabled=archiveMode;await load()};$("#composer").onsubmit=async e=>{e.preventDefault();const input=$("#input"),content=input.value.trim();if(!active||!content)return;const old=input.value;input.value="";try{await api("/api/native/messages",{method:"POST",body:JSON.stringify({guildId:GID,channelId:active,content,...(document.body.classList.contains("forumMode")&&window.innerWidth>=900&&forumPost&&!forumCreating?{replyTo:forumPost}:{})})});forumCreating=false;await load()}catch(x){input.value=old;alert(x.message)}};$("#copyInvite").onclick=()=>navigator.clipboard?.writeText('+JSON.stringify(d.inviteUrl||"")+');const params=new URLSearchParams(location.search),wanted=params.get("channel");if(wanted){const row=[...document.querySelectorAll(".openCh")].find(b=>b.dataset.id===wanted);if(row)row.click()}</script><script defer src="/cmd-ai-ui.js?v=20261013-neuria"></script></body></html>';
}

async function nativeMembership(userId,guildId){
  const r=await pool.query('SELECT * FROM cmd_native_members WHERE guild_id=$1 AND user_id=$2 LIMIT 1',[String(guildId),String(userId)]);
  return r.rows[0]||null;
}
async function requireNativeMember(auth,guildId){
  const m=await nativeMembership(auth.user.id,guildId);if(!m)throw new Error("Tu n'es pas membre de ce serveur CMD.");return m;
}
async function requireNativeAdmin(auth,guildId){
  const m=await requireNativeMember(auth,guildId);if(!["owner","admin"].includes(m.membership_role))throw new Error("Permission administrateur requise.");return m;
}
// Compute effective local CMD Sphere permissions exclusively from owner-assigned roles.
// The profile's display role is cosmetic and is deliberately ignored for authorization.
async function effectiveNativePermissions(userId,guildId){
 const member=await nativeMembership(userId,guildId);
 if(!member)return null;
 if(member.membership_role==="owner"||member.membership_role==="admin")return {administrator:true,manageGuild:true,manageChannels:true,manageRoles:true};
 // Discord-style: @everyone permissions apply to every joined member, even with no custom roles.
 const q=await pool.query("SELECT r.permissions FROM cmd_native_roles r WHERE r.guild_id=$1 AND (r.name='@everyone' OR EXISTS (SELECT 1 FROM cmd_native_member_roles mr WHERE mr.guild_id=r.guild_id AND mr.role_id=r.id AND mr.user_id=$2))",[String(guildId),String(userId)]);
 const aggregate={};
 for(const row of q.rows){const p=row.permissions&&typeof row.permissions==="object"?row.permissions:{};for(const [key,value] of Object.entries(p)){if(value===true)aggregate[key]=true}}
 return aggregate;
}
async function requireNativePermission(auth,guildId,permission){
 const granted=await effectiveNativePermissions(String(auth.user.id),guildId);
 if(!granted||!(granted.administrator||granted[permission]))throw new Error("Permission manquante : "+permission);
 return granted;
}
async function requireNativeOwner(auth,guildId){
  const m=await requireNativeMember(auth,guildId);if(String(m.membership_role)!=="owner")throw new Error("Seul le propriétaire du serveur peut modifier son tag.");return m;
}
async function linkedDiscordGuilds(auth){
  let guilds=Array.isArray(auth.guilds)?auth.guilds:[];
  if(guilds.length&&guilds.some(g=>g&&("owner" in g)))return guilds;
  try{
    const r=await pool.query("SELECT guilds FROM cmd_account_identities WHERE account_id=$1 AND provider='discord' LIMIT 1",[String(auth.user.id)]);
    if(Array.isArray(r.rows[0]?.guilds))guilds=r.rows[0].guilds;
  }catch{}
  return guilds;
}
function discordGuildIcon(g){
  const icon=String(g?.icon||"");
  if(!icon)return null;
  if(/^https?:\/\//i.test(icon))return icon;
  const id=String(g?.id||"");
  return /^\d{15,22}$/.test(id)?("https://cdn.discordapp.com/icons/"+id+"/"+icon+".webp?size=128"):null;
}
async function currentLinkedDiscordAuth(auth){
  const id=String(auth?.user?.id||"");
  if(!id)return auth;
  try{
    const identity=await discordIdentityForAccount(id);
    if(!identity)return auth;
    const account=await accountById(id);
    if(!account)return auth;
    return authFromAccount(account,identity);
  }catch(e){console.error("[discord-sync] identity refresh failed:",e.message);return auth}
}
async function allManagedGuilds(auth){
  auth=await currentLinkedDiscordAuth(auth);
  const installed=await installedEverywhere(auth);
  const byId=new Map(installed.guilds.map(g=>[String(g.id),g]));
  const metas=await linkedDiscordGuilds(auth),metaById=new Map(metas.map(g=>[String(g.id),g]));
  const guilds=auth.guildIds.map(id=>{
    const meta=metaById.get(String(id))||{id:String(id),name:String(id),icon:null},hit=byId.get(String(id));
    return {id:String(id),name:hit?.name||meta.name||String(id),icon:hit?.icon||discordGuildIcon(meta),owner:Boolean(meta.owner),memberCount:hit?.memberCount??null,availableBots:hit?.availableBots||[],installed:Boolean(hit)};
  }).sort((a,b)=>a.name.localeCompare(b.name,"fr"));
  return {guilds,errors:installed.errors||[]};
}


async function getServerLayout(auth){
  const r=await pool.query('SELECT item_key,position FROM cmd_server_layout WHERE user_id=$1 ORDER BY position ASC,updated_at ASC',[String(auth.user.id)]);
  return r.rows.map(x=>String(x.item_key));
}
async function saveServerLayout(auth,input){
  const raw=[...new Set((Array.isArray(input.itemKeys)?input.itemKeys:[]).map(x=>String(x||'').trim()).filter(Boolean))].slice(0,400),userId=String(auth.user.id);
  const folders=await pool.query('SELECT id FROM cmd_server_folders WHERE user_id=$1',[userId]),ownedFolders=new Set(folders.rows.map(x=>'folder:'+String(x.id)));
  const servers=raw.filter(x=>!x.startsWith('folder:'));await validateFolderServerKeys(auth,servers);
  for(const k of raw)if(k.startsWith('folder:')&&!ownedFolders.has(k))throw new Error('Dossier non autorisé.');
  await pool.query('DELETE FROM cmd_server_layout WHERE user_id=$1',[userId]);
  for(let i=0;i<raw.length;i++)await pool.query('INSERT INTO cmd_server_layout(user_id,item_key,position) VALUES($1,$2,$3)',[userId,raw[i],i]);
  return {ok:true,itemKeys:raw};
}

// Keep two personal folders aligned with Discord membership and administrator rights.
// Discord ADMINISTRATOR is permission bit 0x8; server owner is always an admin.
async function syncDiscordMembershipFolders(auth){
  const linked=await currentLinkedDiscordAuth(auth);
  if(!linked.user?.discordId)return;
  const uid=String(auth.user.id);
  const guilds=Array.isArray(linked.guilds)?linked.guilds:[];
  if(!guilds.length)return;
  const groups=[{name:'Propriétaire et administrateur',color:'#8B5CF6',keys:[]},{name:'Membre',color:'#5865F2',keys:[]}];
  for(const guild of guilds){
    const id=String(guild.id||'');if(!/^\\d{15,22}$/.test(id))continue;
    let admin=Boolean(guild.owner);
    try{admin=admin||(BigInt(String(guild.permissions||'0'))&8n)!==0n}catch{}
    groups[admin?0:1].keys.push('discord:'+id);
  }
  // Preserve existing folder names and non-Discord entries. Only move Discord memberships.
  const existing=await pool.query('SELECT id,name FROM cmd_server_folders WHERE user_id=$1',[uid]);
  for(const group of groups){
    let folder=existing.rows.find(f=>f.name===group.name);
    if(!folder){
      const id=crypto.randomUUID();
      const pos=await pool.query('SELECT COALESCE(MAX(position),-1)+1 AS p FROM cmd_server_folders WHERE user_id=$1',[uid]);
      await pool.query('INSERT INTO cmd_server_folders(id,user_id,name,color,position) VALUES($1,$2,$3,$4,$5)',[id,uid,group.name,group.color,Number(pos.rows[0]?.p||0)]);
      folder={id,name:group.name};
    }
    if(!group.keys.length)continue;
    await pool.query('DELETE FROM cmd_server_folder_items WHERE user_id=$1 AND server_key=ANY($2::text[]) AND folder_id<>$3',[uid,group.keys,folder.id]);
    for(let i=0;i<group.keys.length;i++){
      await pool.query('INSERT INTO cmd_server_folder_items(folder_id,user_id,server_key,position) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[folder.id,uid,group.keys[i],i]);
    }
  }
}
async function getServerFolders(auth){
  try{await syncDiscordMembershipFolders(auth)}catch(e){console.error('[discord-folders] auto classification failed:',e.message)}
  const userId=String(auth.user.id);
  const [fr,ir]=await Promise.all([
    pool.query('SELECT id,name,color,position,collapsed FROM cmd_server_folders WHERE user_id=$1 ORDER BY position ASC,created_at ASC',[userId]),
    pool.query('SELECT folder_id,server_key,position FROM cmd_server_folder_items WHERE user_id=$1 ORDER BY position ASC',[userId])
  ]);
  const by=new Map();
  for(const row of ir.rows){
    const k=String(row.folder_id);const arr=by.get(k)||[];arr.push(String(row.server_key));by.set(k,arr);
  }
  return fr.rows.map(f=>({id:String(f.id),name:f.name,color:f.color||'#5865F2',position:Number(f.position||0),collapsed:Boolean(f.collapsed),serverKeys:by.get(String(f.id))||[]}));
}
async function validateFolderServerKeys(auth,keys){
  const clean=[...new Set((Array.isArray(keys)?keys:[]).map(x=>String(x||'').trim()).filter(Boolean))].slice(0,200);
  const userId=String(auth.user.id);
  for(const key of clean){
    if(key.startsWith('native:')){
      const id=key.slice(7);
      if(!/^[0-9a-f-]{36}$/i.test(id))throw new Error('Serveur CMD invalide.');
      const r=await pool.query('SELECT 1 FROM cmd_native_members WHERE guild_id=$1 AND user_id=$2 LIMIT 1',[id,userId]);
      if(!r.rows[0])throw new Error("Un serveur sélectionné n'appartient pas à ton compte.");
    }else if(key.startsWith('discord:')){
      const id=key.slice(8);
      if(!/^\d{15,22}$/.test(id)||!auth.guildIds.map(String).includes(id))throw new Error("Un Discord sélectionné n'est pas autorisé.");
    }else throw new Error('Type de serveur invalide.');
  }
  return clean;
}
async function saveServerFolder(auth,input){
  const userId=String(auth.user.id),name=safeText(input.name,60);
  if(!name)throw new Error('Nom du dossier requis.');
  const color=/^#[0-9A-Fa-f]{6}$/.test(String(input.color||''))?String(input.color).toUpperCase():'#5865F2';
  const keys=await validateFolderServerKeys(auth,input.serverKeys);
  let id=String(input.id||'');
  if(id){
    const own=await pool.query('SELECT 1 FROM cmd_server_folders WHERE id=$1 AND user_id=$2 LIMIT 1',[id,userId]);
    if(!own.rows[0])throw new Error('Dossier introuvable.');
    await pool.query('UPDATE cmd_server_folders SET name=$3,color=$4,updated_at=NOW() WHERE id=$1 AND user_id=$2',[id,userId,name,color]);
  }else{
    id=crypto.randomUUID();
    const pr=await pool.query('SELECT COALESCE(MAX(position),-1)+1 AS p FROM cmd_server_folders WHERE user_id=$1',[userId]);
    await pool.query('INSERT INTO cmd_server_folders(id,user_id,name,color,position) VALUES($1,$2,$3,$4,$5)',[id,userId,name,color,Number(pr.rows[0]?.p||0)]);
  }
  await pool.query('DELETE FROM cmd_server_folder_items WHERE folder_id=$1 AND user_id=$2',[id,userId]);
  if(keys.length){
    await pool.query('DELETE FROM cmd_server_folder_items WHERE user_id=$1 AND server_key=ANY($2::text[])',[userId,keys]);
    for(let i=0;i<keys.length;i++)await pool.query('INSERT INTO cmd_server_folder_items(folder_id,user_id,server_key,position) VALUES($1,$2,$3,$4)',[id,userId,keys[i],i]);
  }
  return {folder:(await getServerFolders(auth)).find(x=>x.id===id)};
}
async function deleteServerFolder(auth,id){
  const r=await pool.query('DELETE FROM cmd_server_folders WHERE id=$1 AND user_id=$2 RETURNING id',[String(id),String(auth.user.id)]);
  if(!r.rows[0])throw new Error('Dossier introuvable.');
  return {ok:true};
}
async function setServerFolderCollapsed(auth,id,collapsed){
  const r=await pool.query('UPDATE cmd_server_folders SET collapsed=$3,updated_at=NOW() WHERE id=$1 AND user_id=$2 RETURNING id,collapsed',[String(id),String(auth.user.id),Boolean(collapsed)]);
  if(!r.rows[0])throw new Error('Dossier introuvable.');
  return {id:String(r.rows[0].id),collapsed:Boolean(r.rows[0].collapsed)};
}

async function listNativeGuilds(auth){
  await ensureFounderBoosts(auth);
  const r=await pool.query(`SELECT g.*,m.membership_role,m.profile_display_name,m.profile_avatar_data_url,m.profile_bio,m.profile_status,
    (SELECT COUNT(*)::int FROM cmd_native_members mm WHERE mm.guild_id=g.id) AS member_count,
    ((SELECT COUNT(*)::int FROM cmd_server_boosts sb WHERE sb.guild_id=g.id AND sb.active=TRUE)+(SELECT COUNT(*)::int FROM cmd_star_boosts b WHERE b.guild_id=g.id AND b.expires_at>NOW())+CASE WHEN g.founder_auto_boost THEN 7 ELSE 0 END) AS boost_count,
    ((SELECT COUNT(*)::int FROM cmd_server_boosts sb WHERE sb.guild_id=g.id AND sb.user_id=$1 AND sb.active=TRUE)+(SELECT COUNT(*)::int FROM cmd_star_boosts b WHERE b.guild_id=g.id AND b.user_id=$1 AND b.expires_at>NOW())+CASE WHEN g.founder_auto_boost AND g.owner_user_id=$1 THEN 7 ELSE 0 END) AS my_boost_count,
    (SELECT COUNT(*)::int FROM cmd_native_channel_messages msg
      LEFT JOIN cmd_native_channel_reads rd ON rd.user_id=$1 AND rd.channel_id=msg.channel_id
      WHERE msg.guild_id=g.id AND msg.sender_user_id<>$1 AND msg.created_at>COALESCE(rd.last_read_at,'1970-01-01'::timestamptz)) AS unread_count
    FROM cmd_native_guilds g JOIN cmd_native_members m ON m.guild_id=g.id
    WHERE m.user_id=$1 ORDER BY g.updated_at DESC`,[String(auth.user.id)]);
  return r.rows;
}
async function createNativeGuild(auth,input){
  const name=safeText(input.name,100);if(!name)throw new Error("Nom du serveur requis.");
  const id=crypto.randomUUID(),inviteCode=crypto.randomBytes(8).toString("base64url");
  const r=await pool.query(`INSERT INTO cmd_native_guilds(id,owner_user_id,name,is_public,invite_code,founder_auto_boost) VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
    [id,String(auth.user.id),name,Boolean(input.isPublic),inviteCode,isCmdOwner(auth)]);
  await pool.query('INSERT INTO cmd_native_members(guild_id,user_id,membership_role,profile_display_name) VALUES($1,$2,$3,$4)',[id,String(auth.user.id),'owner',safeText(auth.user.name,80)]);
  await pool.query(`INSERT INTO cmd_native_roles(id,guild_id,name,color,permissions,position,hoist,mentionable)
    VALUES($1,$2,'@everyone','#99AAB5',$3::jsonb,0,FALSE,FALSE)`,
    [crypto.randomUUID(),id,JSON.stringify({viewChannels:true,sendMessages:true,readHistory:true,connect:true,speak:true})]);
  const cat=crypto.randomUUID();
  await pool.query(`INSERT INTO cmd_native_channels(id,guild_id,name,type,position) VALUES($1,$2,'Informations','category',0)`,[cat,id]);
  await pool.query(`INSERT INTO cmd_native_channels(id,guild_id,name,type,topic,position,source_parent_id) VALUES($1,$2,'bienvenue-et-règles','text','Bienvenue sur ce serveur CMD Sphere',1,$3)`,[crypto.randomUUID(),id,cat]);
  await pool.query(`INSERT INTO cmd_native_channels(id,guild_id,name,type,position) VALUES($1,$2,'général','text',2)`,[crypto.randomUUID(),id]);
  // Optional onboarding templates only populate newly created native servers.
  // Existing guild channels, messages and role IDs are never changed by this path.
  const template=String(input.template||"custom");
  const nativeTemplates={
    gaming:{category:"Gaming",rooms:[["discussion-jeux","text"],["partage-clips","text"],["Vocal gaming","voice"]]},
    school:{category:"Club scolaire",rooms:[["annonces","text"],["cours-et-devoirs","text"],["Vocal du club","voice"]]},
    study:{category:"Groupe d’étude",rooms:[["ressources","text"],["entraide","text"],["Révisions vocales","voice"]]},
    friends:{category:"Entre amis",rooms:[["photos-et-médias","text"],["Vocal entre amis","voice"]]},
    art:{category:"Créations",rooms:[["présente-tes-créations","text"],["conseils-et-idées","text"],["Atelier vocal","voice"]]},
    community:{category:"Communauté",rooms:[["annonces","text"],["présentations","text"],["Salon vocal","voice"]]}
  };
  const preset=Object.hasOwn(nativeTemplates,template)?nativeTemplates[template]:null;
  if(preset){
    // Template-created roles have freshly generated IDs; no user receives an
    // elevated permission automatically and no external role or token is copied.
    const safeTemplateRoles={
      gaming:[["Modérateur",{"manageMessages":true}],["Organisateur",{"manageEvents":true}]],
      school:[["Enseignant",{"manageMessages":true}],["Élève",{"sendMessages":true}]],
      study:[["Animateur",{"manageMessages":true}]],
      friends:[],
      art:[["Créateur",{"sendMessages":true}]],
      community:[["Modérateur",{"manageMessages":true}],["Annonceur",{"sendMessages":true}]]
    };
    for(const [roleName,perms] of safeTemplateRoles[template]||[]){
      await pool.query("INSERT INTO cmd_native_roles(id,guild_id,name,color,permissions,position,hoist,mentionable) VALUES($1,$2,$3,$4,$5::jsonb,$6,FALSE,FALSE)",
        [crypto.randomUUID(),id,roleName,"#a77fda",JSON.stringify(perms),1]);
    }
    const newCategory=crypto.randomUUID();
    await pool.query("INSERT INTO cmd_native_channels(id,guild_id,name,type,position) VALUES($1,$2,$3,'category',3)",[newCategory,id,preset.category]);
    for(let index=0;index<preset.rooms.length;index++){
      const [roomName,roomType]=preset.rooms[index];
      await pool.query("INSERT INTO cmd_native_channels(id,guild_id,name,type,source_parent_id,position) VALUES($1,$2,$3,$4,$5,$6)",
       [crypto.randomUUID(),id,roomName,roomType,newCategory,4+index]);
    }
  }
  return r.rows[0];
}
async function syncNativeFromDiscord(auth,sourceGuildId,preferredBot){
  requireGuild(auth,sourceGuildId);
  const bot=await resolveBot(auth,sourceGuildId,preferredBot);
  const structure=await backend(bot,"structure",{guildId:sourceGuildId});
  const meta=authGuildMeta(auth,sourceGuildId);
  const installed=await installedEverywhere(auth);
  const ig=installed.guilds.find(g=>String(g.id)===String(sourceGuildId));
  const name=safeText(ig?.name||meta.name||("Discord "+sourceGuildId),100);
  const icon=ig?.icon||meta.icon||null;
  const existing=await pool.query('SELECT id,invite_code FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id=$2 LIMIT 1',[String(auth.user.id),String(sourceGuildId)]);
  const nativeId=existing.rows[0]?.id||crypto.randomUUID(),inviteCode=existing.rows[0]?.invite_code||crypto.randomBytes(8).toString("base64url");
  await pool.query(`INSERT INTO cmd_native_guilds(id,owner_user_id,source_discord_id,name,icon,invite_code)
    VALUES($1,$2,$3,$4,$5,$6)
    ON CONFLICT(owner_user_id,source_discord_id) DO UPDATE SET name=EXCLUDED.name,icon=EXCLUDED.icon,updated_at=NOW()`,
    [nativeId,String(auth.user.id),String(sourceGuildId),name,icon,inviteCode]);
  await pool.query('INSERT INTO cmd_native_members(guild_id,user_id,membership_role,profile_display_name) VALUES($1,$2,$3,$4) ON CONFLICT(guild_id,user_id) DO UPDATE SET membership_role=EXCLUDED.membership_role',[nativeId,String(auth.user.id),'owner',safeText(auth.user.name,80)]);
  // Mise à jour non destructive : les UUID des salons restent stables et les messages CMD sont conservés.
  for(const ch of Array.isArray(structure.channels)?structure.channels:[]){
    const remoteId=String(ch.id||"");if(!/^\d{15,22}$/.test(remoteId))continue;
    await pool.query(`INSERT INTO cmd_native_channels(id,guild_id,source_channel_id,source_parent_id,name,type,topic,position,permission_overwrites)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
      ON CONFLICT(guild_id,source_channel_id) DO UPDATE SET source_parent_id=EXCLUDED.source_parent_id,
        name=EXCLUDED.name,type=EXCLUDED.type,topic=EXCLUDED.topic,position=EXCLUDED.position,
        permission_overwrites=EXCLUDED.permission_overwrites`,
      [crypto.randomUUID(),nativeId,remoteId,ch.parentId?String(ch.parentId):null,safeText(ch.name||'salon',100),safeText(ch.type||'text',30),ch.topic?safeText(ch.topic,1024):null,Number(ch.position||0),JSON.stringify(ch.permissionOverwrites||ch.permission_overwrites||[])]);
  }
  for(const role of Array.isArray(structure.roles)?structure.roles:[]){
    const remoteId=String(role.id||"");if(!/^\d{15,22}$/.test(remoteId))continue;
    await pool.query(`INSERT INTO cmd_native_roles(id,guild_id,source_role_id,name,color,permissions,position,hoist,mentionable)
      VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)
      ON CONFLICT(guild_id,source_role_id) DO UPDATE SET name=EXCLUDED.name,color=EXCLUDED.color,
        permissions=EXCLUDED.permissions,position=EXCLUDED.position,hoist=EXCLUDED.hoist,
        mentionable=EXCLUDED.mentionable`,
      [crypto.randomUUID(),nativeId,remoteId,safeText(role.name||'rôle',100),role.color!=null?String(role.color):null,JSON.stringify(role.permissions||{}),Number(role.position||0),Boolean(role.hoist),Boolean(role.mentionable)]);
  }
  return {id:nativeId,name,sourceDiscordId:String(sourceGuildId),bot,botName:bots[bot].label,inviteUrl:baseUrl+"/invite/"+inviteCode};
}
async function importDiscordShell(auth,meta){
  const sourceId=String(meta.id||"");if(!/^\d{15,22}$/.test(sourceId))throw new Error("Discord invalide.");
  const name=safeText(meta.name||("Discord "+sourceId),100),icon=discordGuildIcon(meta);
  const existing=await pool.query('SELECT id,invite_code FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id=$2 LIMIT 1',[String(auth.user.id),sourceId]);
  const nativeId=existing.rows[0]?.id||crypto.randomUUID(),inviteCode=existing.rows[0]?.invite_code||crypto.randomBytes(8).toString("base64url");
  await pool.query(`INSERT INTO cmd_native_guilds(id,owner_user_id,source_discord_id,name,icon,invite_code)
    VALUES($1,$2,$3,$4,$5,$6)
    ON CONFLICT(owner_user_id,source_discord_id) DO UPDATE SET name=EXCLUDED.name,icon=EXCLUDED.icon,updated_at=NOW()`,
    [nativeId,String(auth.user.id),sourceId,name,icon,inviteCode]);
  await pool.query('INSERT INTO cmd_native_members(guild_id,user_id,membership_role,profile_display_name) VALUES($1,$2,$3,$4) ON CONFLICT(guild_id,user_id) DO UPDATE SET membership_role=EXCLUDED.membership_role',[nativeId,String(auth.user.id),'owner',safeText(auth.user.displayName||auth.user.name,80)]);
  return {id:nativeId,name,icon,sourceDiscordId:sourceId,full:false,inviteUrl:baseUrl+"/invite/"+inviteCode};
}
async function importOwnedDiscordGuilds(auth){
  auth=await currentLinkedDiscordAuth(auth);
  const metas=(await linkedDiscordGuilds(auth)).filter(g=>/^\d{15,22}$/.test(String(g.id||"")));
  let installed={guilds:[],errors:[]};
  try{installed=await installedEverywhere(auth)}catch(e){installed.errors=[{error:e.message}]}
  const installedById=new Map(installed.guilds.map(g=>[String(g.id),g]));
  const imported=[],failed=[],warnings=[];
  for(const meta of metas){
    const id=String(meta.id||"");
    try{
      const hit=installedById.get(id);
      if(hit){
        try{
          const full=await syncNativeFromDiscord(auth,id,hit.availableBots?.[0]?.id);
          imported.push({...full,full:true,owner:Boolean(meta.owner)});continue;
        }catch(e){warnings.push({id,name:String(meta.name||id),error:"Structure Discord inaccessible : "+e.message})}
      }
      imported.push({...await importDiscordShell(auth,meta),owner:Boolean(meta.owner)});
    }catch(e){failed.push({id,name:String(meta.name||id),error:e.message})}
  }
  return {ownedCount:metas.filter(g=>Boolean(g.owner)).length,manageableCount:metas.length,imported,
    fullCount:imported.filter(g=>g.full).length,shellCount:imported.filter(g=>!g.full).length,
    failed,warnings,botErrors:installed.errors||[]};
}

async function discordSyncJobStatus(auth){
  const r=await pool.query("SELECT id::text,status,progress,summary,started_at,updated_at,completed_at FROM cmd_discord_sync_jobs WHERE user_id=$1 ORDER BY started_at DESC LIMIT 1",[String(auth.user.id)]);
  return r.rows[0]||null;
}
async function runDiscordSyncJob(auth,jobId){
  const uid=String(auth.user.id),p={index:0,total:0,name:"",full:0,shell:0,failed:0},summary={imported:[],failed:[],warnings:[],botErrors:[]};
  const save=async(status,done=false)=>pool.query("UPDATE cmd_discord_sync_jobs SET status=$2,progress=$3::jsonb,summary=$4::jsonb,updated_at=NOW(),completed_at=CASE WHEN $5 THEN NOW() ELSE NULL END WHERE id=$1 AND user_id=$6",[jobId,status,JSON.stringify(p),JSON.stringify(summary),done,uid]);
  try{
    await save("running");
    auth=await currentLinkedDiscordAuth(auth);
    if(!auth.user.discordId)throw new Error("Compte Discord non associé. Reconnecte Discord.");
    const metas=(await linkedDiscordGuilds(auth)).filter(g=>/^\d{15,22}$/.test(String(g.id||"")));
    p.total=metas.length;
    if(!p.total)throw new Error("Aucun serveur Discord accessible. Reconnecte ton compte et vérifie les autorisations.");
    let installed={guilds:[],errors:[]};
    try{installed=await installedEverywhere(auth)}catch(e){summary.botErrors.push({error:e.message})}
    summary.botErrors.push(...(installed.errors||[]));
    const botsMap=new Map(installed.guilds.map(g=>[String(g.id),g]));
    for(const meta of metas){
      const id=String(meta.id||"");p.name=String(meta.name||id);
      try{
        const hit=botsMap.get(id);
        if(hit){
          try{
            const r=await syncNativeFromDiscord(auth,id,hit.availableBots?.[0]?.id);
            summary.imported.push({id:String(r.id),name:r.name,full:true,owner:Boolean(meta.owner)});
            p.full++;continue;
          }catch(e){summary.warnings.push({id,name:p.name,error:e.message})}
        }
        const r=await importDiscordShell(auth,meta);
        summary.imported.push({id:String(r.id),name:r.name,full:false,owner:Boolean(meta.owner)});p.shell++;
      }catch(e){p.failed++;summary.failed.push({id,name:p.name,error:e.message})}
      finally{p.index++;await save("running")}
    }
    p.name="";
    if(p.full>0){try{const mirror=await startMirrorJob(auth);summary.mirrorJob=mirror.jobId;summary.mirrorStatus=mirror.status}catch(e){summary.warnings.push({name:"Archivage de l’historique",error:e.message})}}
    await save("complete",true);
  }catch(e){p.name="";summary.error=e.message;try{await save("failed",true)}catch(err){console.error("[sync-job] error writing status:",err.message)}}
}
async function startDiscordSyncJob(auth){
  auth=await currentLinkedDiscordAuth(auth);
  if(!auth.user.discordId)return {ok:false,needsLink:true,error:"Connecte ton compte Discord d'abord."};
  const uid=String(auth.user.id),old=await discordSyncJobStatus(auth);
  if(old&&["queued","running"].includes(old.status)&&Date.now()-new Date(old.updated_at).getTime()<15*60*1000)return {ok:true,job:old,started:false};
  if(old?.status==="complete"&&old.summary?.mirrorJob){
    const mirror=await mirrorStatus(auth,old.summary.mirrorJob);
    if(["queued","running"].includes(mirror.job?.status))return {ok:true,job:old,started:false};
  }
  const id=crypto.randomUUID();
  await pool.query("INSERT INTO cmd_discord_sync_jobs(id,user_id,status) VALUES($1,$2,'queued')",[id,uid]);
  setImmediate(()=>runDiscordSyncJob(auth,id).catch(e=>console.error("[sync-job]",e.message)));
  return {ok:true,job:await discordSyncJobStatus(auth),started:true};
}
// Periodic, non-destructive Discord -> CMD Sphere backup. Never posts back to Discord.
// Linked accounts only; existing job deduplication and a persisted last-run window.
let cmdAutoDiscordSyncRunning=false;
async function autoSyncLinkedDiscordAccounts(){
  if(cmdAutoDiscordSyncRunning)return;
  cmdAutoDiscordSyncRunning=true;
  try{
    const users=await pool.query(`SELECT DISTINCT i.account_id::text AS user_id
      FROM cmd_account_identities i WHERE i.provider='discord'
      AND NOT EXISTS (SELECT 1 FROM cmd_discord_sync_jobs j WHERE j.user_id=i.account_id::text
        AND j.started_at > NOW()-INTERVAL '6 hours')
      ORDER BY user_id LIMIT 15`);
    for(const row of users.rows){
      try{
        const account=await accountById(row.user_id),identity=await discordIdentityForAccount(row.user_id);
        if(!account||!identity)continue;
        const auth=authFromAccount(account,identity);
        if(!auth.user?.discordId)continue;
        await startDiscordSyncJob(auth);
      }catch(e){console.error('[discord-auto-sync] account sync failed:',e.message)}
    }
  }catch(e){console.error('[discord-auto-sync] scan failed:',e.message)}
  finally{cmdAutoDiscordSyncRunning=false}
}
async function resumeDiscordSyncJobs(){
  const r=await pool.query("SELECT id::text,user_id FROM cmd_discord_sync_jobs WHERE status IN ('queued','running') AND updated_at > NOW() - INTERVAL '30 minutes' ORDER BY started_at DESC LIMIT 5");
  const users=new Set();
  for(const item of r.rows){
    if(users.has(String(item.user_id)))continue;
    users.add(String(item.user_id));
    try{
      const account=await accountById(item.user_id),identity=await discordIdentityForAccount(item.user_id);
      if(account&&identity){await runDiscordSyncJob(authFromAccount(account,identity),item.id)}
      else await pool.query("UPDATE cmd_discord_sync_jobs SET status='failed',summary=$2::jsonb,updated_at=NOW(),completed_at=NOW() WHERE id=$1",[item.id,JSON.stringify({error:"Compte Discord non disponible, reconnecte-toi."})]);
    }catch(e){console.error("[discord-sync] resume failed:",e.message)}
  }
}
async function backfillOwnedDiscordGuilds(){
  const r=await pool.query(`SELECT a.*,i.provider_user_id,i.profile,i.guilds
    FROM cmd_accounts a JOIN cmd_account_identities i ON i.account_id=a.id
    WHERE i.provider='discord'`);
  for(const row of r.rows){
    try{
      const auth=authFromAccount(row,{provider_user_id:row.provider_user_id,profile:row.profile,guilds:row.guilds});
      const out=await importOwnedDiscordGuilds(auth);
      console.log("[owned-import] account="+row.id+" manageable="+(out.manageableCount||0)+" owner="+out.ownedCount+" imported="+out.imported.length+" failed="+out.failed.length);
    }catch(e){console.error("[owned-import] "+row.id+" failed: "+e.message)}
  }
}

async function nativeTextChannel(auth,guildId,channelId){
  await requireNativeMember(auth,guildId);
  const r=await pool.query('SELECT * FROM cmd_native_channels WHERE guild_id=$1 AND (id::text=$2 OR source_channel_id=$2) LIMIT 1',[String(guildId),String(channelId||"")]);
  const ch=r.rows[0];if(!ch)throw new Error("Salon CMD introuvable.");
  if(!["text","announcement","forum","media","voice"].includes(String(ch.type)))throw new Error("Ce salon n'accepte pas les messages texte.");
  if(String(ch.type)==="voice"){
    // Voice text reuses the native message infrastructure, not the WebRTC stream.
    const granted=await effectiveNativePermissions(String(auth.user.id),guildId);
    if(!granted||!(granted.administrator||granted.viewChannels))
      throw Object.assign(new Error("Tu n'as pas accès au texte de ce salon vocal."),{status:403});
  }
  return ch;
}
// Read the historical backup directly from the existing mirror table; no duplicate storage.

/* Reuse authorized Discord backups in CMD Sphere without modifying Discord or
   deleting any existing local guild/channel/role/message records. */
async function restoreNativeMirrorSnapshot(auth,sourceGuildId,snapshot){
  const gid=String(sourceGuildId||""),uid=String(auth.user.id);
  if(!/^\d{15,22}$/.test(gid))throw new Error("Identifiant d'archive invalide.");
  const meta=snapshot?.meta&&typeof snapshot.meta==="object"?snapshot.meta:{};
  let r=await pool.query('SELECT id FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id=$2 LIMIT 1',[uid,gid]);
  let nativeId=r.rows[0]?.id;
  const name=safeText(meta.name||("Discord "+gid),100),icon=discordGuildIcon({id:gid,icon:meta.icon});
  if(!nativeId){
    await pool.query('INSERT INTO cmd_native_guilds(id,owner_user_id,source_discord_id,name,icon,invite_code) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(owner_user_id,source_discord_id) DO NOTHING',
      [crypto.randomUUID(),uid,gid,name,icon,crypto.randomBytes(8).toString("base64url")]);
    r=await pool.query('SELECT id FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id=$2 LIMIT 1',[uid,gid]);
    nativeId=r.rows[0]?.id;
  }
  if(!nativeId)throw new Error("Serveur CMD introuvable.");
  await pool.query("INSERT INTO cmd_native_members(guild_id,user_id,membership_role,profile_display_name) VALUES($1,$2,'owner',$3) ON CONFLICT(guild_id,user_id) DO NOTHING",
    [nativeId,uid,safeText(auth.user.displayName||auth.user.name||"CMD",80)]);
  const st=snapshot?.structure||{},channelIndex=new Map();
  for(const ch of [...(Array.isArray(st.channels)?st.channels:[]),...(Array.isArray(snapshot?.extras?.threads)?snapshot.extras.threads:[])]){
    if(ch?.id&&!channelIndex.has(String(ch.id)))channelIndex.set(String(ch.id),ch);
  }
  const channels=[...channelIndex.values()],roles=Array.isArray(st.roles)?st.roles:[],warnings=[];
  let channelCount=0,roleCount=0;
  for(const ch of channels){
    const cid=String(ch?.id||"");if(!/^\d{15,22}$/.test(cid))continue;
    const rawType=String(ch.type||"text").toLowerCase(),type=({"15":"forum","16":"forum","0":"text","4":"category","2":"voice","5":"announcement","10":"text","11":"text","12":"text","guildforum":"forum","guild_forum":"forum","guildmedia":"forum","guild_media":"forum","public_thread":"text","private_thread":"text","announcement_thread":"text","publicthread":"text","privatethread":"text","announcementthread":"text","thread":"text"})[rawType]||rawType;
    if(!["text","category","voice","announcement","forum"].includes(type))continue;
    try{
      await pool.query("INSERT INTO cmd_native_channels(id,guild_id,source_channel_id,source_parent_id,name,type,topic,position,permission_overwrites) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) ON CONFLICT(guild_id,source_channel_id) DO UPDATE SET source_parent_id=EXCLUDED.source_parent_id,position=EXCLUDED.position,type=EXCLUDED.type",
        [crypto.randomUUID(),nativeId,cid,String(ch.parentId||ch.parent_id||"")||null,safeText(ch.name||"salon",100),type,
          ch.topic?safeText(ch.topic,1024):null,Number(ch.position||0),JSON.stringify(ch.permissionOverwrites||ch.permission_overwrites||[])]);
      channelCount++;
    }catch(e){warnings.push("Salon "+cid+": "+e.message)}
  }
  for(const role of roles){
    const rid=String(role?.id||"");if(!/^\d{15,22}$/.test(rid))continue;
    try{
      await pool.query("INSERT INTO cmd_native_roles(id,guild_id,source_role_id,name,color,permissions,position,hoist,mentionable) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9) ON CONFLICT(guild_id,source_role_id) DO NOTHING",
        [crypto.randomUUID(),nativeId,rid,safeText(role.name||"Rôle",100),role.color==null?null:String(role.color),
          JSON.stringify(role.permissions||{}),Number(role.position||0),Boolean(role.hoist),Boolean(role.mentionable)]);
      roleCount++;
    }catch(e){warnings.push("Rôle "+rid+": "+e.message)}
  }
  return {guildId:String(nativeId),name,channels:channelCount,roles:roleCount,warnings:warnings.slice(0,15)};
}
async function restoreNativeMirrorBackups(auth){
  const r=await pool.query('SELECT guild_id,snapshot FROM cmd_discord_mirror_guilds WHERE user_id=$1 ORDER BY synced_at DESC LIMIT 400',[String(auth.user.id)]);
  const result={restored:0,channels:0,roles:0,errors:[],guilds:[]};
  for(const row of r.rows){
    try{
      const g=await restoreNativeMirrorSnapshot(auth,row.guild_id,row.snapshot||{});
      result.restored++;result.channels+=g.channels;result.roles+=g.roles;
      result.guilds.push({id:g.guildId,name:g.name,channels:g.channels,roles:g.roles});
      for(const w of g.warnings)result.errors.push({guild:g.name,error:w});
    }catch(e){result.errors.push({guild:String(row.guild_id),error:e.message})}
  }
  return result;
}

// Non-destructive restoration from a signed-in user's saved Discord mirror.
// Never contacts or modifies Discord; never overwrites existing CMD Sphere server edits.
async function restoreNativeServersFromMirror(auth,{offset=0,limit=6}={}){
  const uid=String(auth.user.id),size=Math.max(1,Math.min(15,Number(limit)||6)),start=Math.max(0,Math.min(10000,Number(offset)||0));
  const totalResult=await pool.query("SELECT COUNT(*)::int AS n FROM cmd_discord_mirror_guilds WHERE user_id=$1",[uid]);
  const total=Number(totalResult.rows[0]?.n||0);
  const result=await pool.query("SELECT guild_id,snapshot FROM cmd_discord_mirror_guilds WHERE user_id=$1 ORDER BY guild_id LIMIT $2 OFFSET $3",[uid,size,start]);
  const summary={total,offset:start,processed:0,restoredServers:0,newChannels:0,newRoles:0,archivedMessageChannels:0,issues:[]};
  for(const saved of result.rows){
    const sourceId=String(saved.guild_id||""),snap=saved.snapshot||{};
    if(!/^[0-9]{15,22}$/.test(sourceId)){summary.issues.push({guildId:sourceId,error:"Identifiant Discord invalide"});continue}
    try{
      const meta=snap.meta||{},struct=snap.structure||{},name=safeText(meta.name||struct.name||("Discord "+sourceId),100);
      const iconRaw=String(meta.icon||"");
      const icon=/^https:\/\//.test(iconRaw)?iconRaw:/^[a-z0-9_]+$/i.test(iconRaw)&&iconRaw?("https://cdn.discordapp.com/icons/"+sourceId+"/"+iconRaw+(iconRaw.startsWith("a_")?".gif":".webp")+"?size=256"):null;
      const found=await pool.query("SELECT id FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id=$2 LIMIT 1",[uid,sourceId]);
      const nativeId=found.rows[0]?.id||crypto.randomUUID();
      if(!found.rows[0]){
        const created=await pool.query("INSERT INTO cmd_native_guilds(id,owner_user_id,source_discord_id,name,icon,invite_code) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(owner_user_id,source_discord_id) DO NOTHING RETURNING id",[nativeId,uid,sourceId,name,icon,crypto.randomBytes(8).toString("base64url")]);
        if(created.rowCount)summary.restoredServers++;
      }
      const resolved=await pool.query("SELECT id FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id=$2 LIMIT 1",[uid,sourceId]);
      const gid=resolved.rows[0]?.id;
      if(!gid)throw new Error("Serveur restauré introuvable");
      await pool.query("INSERT INTO cmd_native_members(guild_id,user_id,membership_role,profile_display_name) VALUES($1,$2,'owner',$3) ON CONFLICT(guild_id,user_id) DO NOTHING",[gid,uid,safeText(auth.user.displayName||auth.user.name||"CMD",80)]);
      const archived=await pool.query("SELECT DISTINCT channel_id FROM cmd_discord_mirror_messages WHERE user_id=$1 AND guild_id=$2",[uid,sourceId]);
      const channels=new Map();
      for(const c of [...(Array.isArray(struct.channels)?struct.channels:[]),...(Array.isArray(snap.extras?.threads)?snap.extras.threads:[])]){
        if(/^[0-9]{15,22}$/.test(String(c?.id||"")))channels.set(String(c.id),c);
      }
      for(const row of archived.rows){
        const cid=String(row.channel_id||"");
        if(/^[0-9]{15,22}$/.test(cid)&&!channels.has(cid))channels.set(cid,{id:cid,name:"archive-"+cid,type:"text"});
      }
      summary.archivedMessageChannels+=archived.rows.length;
      for(const c of channels.values()){
        const rid=String(c.id);let type=String(c.type||"text").toLowerCase();
        if(["thread","public_thread","private_thread"].includes(type))type="text";
        if(type==="news")type="announcement";
        if(!["text","category","announcement","forum","voice"].includes(type))type="text";
        const r=await pool.query("INSERT INTO cmd_native_channels(id,guild_id,source_channel_id,source_parent_id,name,type,topic,position,permission_overwrites) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) ON CONFLICT(guild_id,source_channel_id) DO NOTHING RETURNING id",[crypto.randomUUID(),gid,rid,c.parentId?String(c.parentId):c.parent_id?String(c.parent_id):null,safeText(c.name||("archive-"+rid),100),type,c.topic?safeText(c.topic,1024):null,Number(c.position)||0,JSON.stringify(c.permissionOverwrites||c.permission_overwrites||[])]);
        summary.newChannels+=r.rowCount||0;
      }
      for(const role of (Array.isArray(struct.roles)?struct.roles:[])){
        const rid=String(role.id||"");if(!/^[0-9]{15,22}$/.test(rid))continue;
        const r=await pool.query("INSERT INTO cmd_native_roles(id,guild_id,source_role_id,name,color,permissions,position,hoist,mentionable) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9) ON CONFLICT(guild_id,source_role_id) DO NOTHING RETURNING id",[crypto.randomUUID(),gid,rid,safeText(role.name||"Rôle",100),role.color!=null?String(role.color):null,JSON.stringify(role.permissions&&typeof role.permissions==="object"?role.permissions:{}),Number(role.position)||0,Boolean(role.hoist),Boolean(role.mentionable)]);
        summary.newRoles+=r.rowCount||0;
      }
      summary.processed++;
    }catch(e){summary.issues.push({guildId:sourceId,error:e.message})}
  }
  return {...summary,nextOffset:start+result.rows.length,hasMore:start+result.rows.length<total};
}
async function nativeMirrorImportStatus(auth){
  const uid=String(auth.user.id);
  const r=await pool.query("SELECT (SELECT COUNT(*)::int FROM cmd_discord_mirror_guilds WHERE user_id=$1) AS saved_servers, (SELECT COUNT(*)::bigint FROM cmd_discord_mirror_messages WHERE user_id=$1) AS archived_messages, (SELECT COUNT(*)::int FROM cmd_native_guilds WHERE owner_user_id=$1 AND source_discord_id IS NOT NULL) AS imported_servers, (SELECT COUNT(*)::int FROM cmd_native_channels c JOIN cmd_native_guilds g ON g.id=c.guild_id WHERE g.owner_user_id=$1 AND g.source_discord_id IS NOT NULL) AS imported_channels",[uid]);
  return r.rows[0]||{saved_servers:0,archived_messages:0,imported_servers:0,imported_channels:0};
}

async function importedDiscordHistory(auth,guildId,channelId,{before="",limit=100}={}){
  const ch=await nativeTextChannel(auth,guildId,channelId);
  const guild=await pool.query("SELECT owner_user_id,source_discord_id FROM cmd_native_guilds WHERE id=$1 LIMIT 1",[String(guildId)]);
  const g=guild.rows[0];
  if(!g||String(g.owner_user_id)!==String(auth.user.id))throw new Error("Seul le propriétaire qui a importé ce serveur peut consulter l'archive externe.");
  const sourceGuildId=String(g.source_discord_id||""),sourceChannelId=String(ch.source_channel_id||"");
  if(!/^\d{15,22}$/.test(sourceGuildId)||!/^\d{15,22}$/.test(sourceChannelId))throw new Error("Ce salon n'est pas relié à Discord.");
  const n=Math.max(1,Math.min(100,Number(limit)||100));
  let rows;
  if(before&&/^\d{15,22}$/.test(String(before))){
    rows=await pool.query(`SELECT m.data,m.message_id FROM cmd_discord_mirror_messages m
      WHERE m.user_id=$1 AND m.guild_id=$2 AND m.channel_id=$3
        AND (m.message_timestamp,m.message_id)<(
          SELECT m2.message_timestamp,m2.message_id FROM cmd_discord_mirror_messages m2
          WHERE m2.user_id=$1 AND m2.guild_id=$2 AND m2.channel_id=$3 AND m2.message_id=$4 LIMIT 1)
      ORDER BY m.message_timestamp DESC NULLS LAST,m.message_id DESC LIMIT $5`,
      [String(auth.user.id),sourceGuildId,sourceChannelId,String(before),n+1]);
  }else{
    rows=await pool.query(`SELECT data,message_id FROM cmd_discord_mirror_messages
      WHERE user_id=$1 AND guild_id=$2 AND channel_id=$3
      ORDER BY message_timestamp DESC NULLS LAST,message_id DESC LIMIT $4`,
      [String(auth.user.id),sourceGuildId,sourceChannelId,n+1]);
  }
  const items=rows.rows.slice(0,n);
  return {mode:"archive",archived:true,channel:{id:String(ch.id),name:ch.name,type:ch.type,topic:ch.topic||null},
    messages:await mirrorHydrateMedia(items.map(x=>({...x.data,id:String(x.message_id)}))),hasMore:rows.rows.length>n,
    nextBefore:items.length?String(items[items.length-1].message_id):null};
}
async function nativeChannelMessages(auth,guildId,channelId,{before,limit=100}={}){
  const ch=await nativeTextChannel(auth,guildId,channelId),n=Math.max(1,Math.min(100,Number(limit)||100));
  let rows;
  if(before&&/^[0-9a-f-]{36}$/i.test(String(before))){
    const b=await pool.query('SELECT created_at FROM cmd_native_channel_messages WHERE id=$1 AND channel_id=$2 LIMIT 1',[String(before),ch.id]);
    const cutoff=b.rows[0]?.created_at;
    rows=cutoff
      ? await pool.query(`SELECT m.*,COALESCE(mem.profile_display_name,gp.display_name,a.display_name,a.username,'Utilisateur') AS author_name,
          COALESCE(mem.profile_avatar_data_url,gp.avatar_data_url) AS author_avatar,COALESCE(mem.profile_name_style,gp.name_style,'prism') AS author_name_style,
          rm.body AS reply_body,COALESCE(rmem.profile_display_name,rgp.display_name,ra.display_name,ra.username,'Utilisateur') AS reply_author
        FROM cmd_native_channel_messages m
        LEFT JOIN cmd_native_members mem ON mem.guild_id=m.guild_id AND mem.user_id=m.sender_user_id
        LEFT JOIN cmd_global_profiles gp ON gp.user_id=m.sender_user_id
        LEFT JOIN cmd_accounts a ON a.id::text=m.sender_user_id
        LEFT JOIN cmd_native_channel_messages rm ON rm.id=m.reply_to
        LEFT JOIN cmd_native_members rmem ON rmem.guild_id=m.guild_id AND rmem.user_id=rm.sender_user_id
        LEFT JOIN cmd_global_profiles rgp ON rgp.user_id=rm.sender_user_id
        LEFT JOIN cmd_accounts ra ON ra.id::text=rm.sender_user_id
        WHERE m.channel_id=$1 AND m.created_at<$3 ORDER BY m.created_at DESC LIMIT $2`,[ch.id,n,cutoff])
      : {rows:[]};
  }else{
    rows=await pool.query(`SELECT m.*,COALESCE(mem.profile_display_name,gp.display_name,a.display_name,a.username,'Utilisateur') AS author_name,
        COALESCE(mem.profile_avatar_data_url,gp.avatar_data_url) AS author_avatar,COALESCE(mem.profile_name_style,gp.name_style,'prism') AS author_name_style,
        rm.body AS reply_body,COALESCE(rmem.profile_display_name,rgp.display_name,ra.display_name,ra.username,'Utilisateur') AS reply_author
      FROM cmd_native_channel_messages m
      LEFT JOIN cmd_native_members mem ON mem.guild_id=m.guild_id AND mem.user_id=m.sender_user_id
      LEFT JOIN cmd_global_profiles gp ON gp.user_id=m.sender_user_id
      LEFT JOIN cmd_accounts a ON a.id::text=m.sender_user_id
      LEFT JOIN cmd_native_channel_messages rm ON rm.id=m.reply_to
      LEFT JOIN cmd_native_members rmem ON rmem.guild_id=m.guild_id AND rmem.user_id=rm.sender_user_id
      LEFT JOIN cmd_global_profiles rgp ON rgp.user_id=rm.sender_user_id
      LEFT JOIN cmd_accounts ra ON ra.id::text=rm.sender_user_id
      WHERE m.channel_id=$1 ORDER BY m.created_at DESC LIMIT $2`,[ch.id,n]);
  }
  const messages=(rows.rows||[]).map(row=>({
    id:String(row.id),channelId:String(ch.id),guildId:String(guildId),content:String(row.body||""),timestamp:row.created_at,editedTimestamp:row.edited_at,
    author:{id:String(row.sender_user_id),username:String(row.metadata?.bot?.name||row.metadata?.webhook?.name||row.author_name||"Utilisateur"),avatar:row.metadata?.webhook?.avatar||row.author_avatar||null,nameStyle:String(row.author_name_style||'plain'),bot:Boolean(row.metadata?.bot||row.metadata?.webhook)},
    attachments:Array.isArray(row.attachments)?row.attachments:[],metadata:row.metadata&&typeof row.metadata==="object"?row.metadata:{},embeds:Array.isArray(row.metadata?.embeds)?row.metadata.embeds:[],stickers:[],reactions:[],mentions:[],mentionRoles:[],pinned:false,tts:false,type:0,
    referencedMessage:row.reply_to?{id:String(row.reply_to),content:String(row.reply_body||""),author:{username:String(row.reply_author||"Utilisateur")}}:null
  }));
  if(!before)await markNativeChannelRead(auth,guildId,ch.id);
  return {mode:"native",channel:{id:String(ch.id),name:ch.name,type:ch.type,topic:ch.topic||null,slowmodeSeconds:Number(ch.slowmode_seconds||0)},messages,hasMore:messages.length===n,nextBefore:messages.length?messages[messages.length-1].id:null};
}

function sanitizeNativeAttachments(v){
  const arr=Array.isArray(v)?v:[];
  if(arr.length>5)throw Object.assign(new Error("5 pièces jointes maximum par message."),{status:413});
  const out=[];let totalBytes=0;
  const allowed=/^data:(image\/(?:png|jpeg|webp|gif)|audio\/(?:webm|mpeg|mp4)|video\/(?:mp4|webm|quicktime)|application\/pdf|text\/plain);base64,/i;
  for(const raw of arr){
    const dataUrl=String(raw?.dataUrl||"");
    const match=dataUrl.match(allowed);
    if(!match)throw Object.assign(new Error("Format de pièce jointe non autorisé."),{status:415});
    const payload=dataUrl.slice(match[0].length);
    if(!payload||payload.length%4!==0||!/^[A-Za-z0-9+/]*={0,2}$/.test(payload))throw Object.assign(new Error("Pièce jointe encodée incorrectement."),{status:400});
    const approx=payload.length*3/4-(payload.endsWith("==")?2:payload.endsWith("=")?1:0);
    if(approx>8*1024*1024)throw Object.assign(new Error("8 Mo maximum par fichier."),{status:413});
    totalBytes+=approx;
    if(totalBytes>12*1024*1024)throw Object.assign(new Error("12 Mo maximum par message."),{status:413});
    out.push({filename:safeText(raw?.filename||"fichier",120)||"fichier",contentType:match[1].toLowerCase(),size:approx,url:dataUrl});
  }
  return out;
}
function sanitizeNativeMetadata(v){
  const meta=v&&typeof v==="object"?v:{},out={};
  if(meta.poll&&typeof meta.poll==="object"){
    const question=safeText(meta.poll.question,300),options=(Array.isArray(meta.poll.options)?meta.poll.options:[]).map(x=>safeText(x,100)).filter(Boolean).slice(0,10);
    if(question&&options.length>=2)out.poll={question,options};
  }
  return out;
}
/* CMD Sphere local member cards and message moderation; external archives are not mutated. */
async function nativeMessageActionAccess(auth,guildId){
 const member=await requireNativeMember(auth,String(guildId||""));
 return {userId:String(auth.user.id),guildId:String(guildId),isOwner:String(member.membership_role)==="owner"};
}
async function nativeMemberPublicCard(auth,guildId,userId){
 const gid=String(guildId||""),uid=String(userId||"");
 await requireNativeMember(auth,gid);
 if(!/^[0-9a-f-]{36}$/i.test(uid))throw Object.assign(new Error("Profil CMD Sphere indisponible."),{status:404});
 const member=await nativeMembership(uid,gid);
 if(!member)throw Object.assign(new Error("Cette personne ne fait pas partie du serveur."),{status:404});
 const account=await accountCardById(uid);
 if(!account)return {id:uid,displayName:member.profile_display_name||"Utilisateur externe",avatar:member.profile_avatar_data_url||null,
   bio:member.profile_bio||"",status:member.profile_status||"",membershipRole:member.membership_role,external:true,friendStatus:"unavailable"};
 const extra=await pool.query("SELECT bio,banner_data_url,accent_color FROM cmd_global_profiles WHERE user_id=$1 LIMIT 1",[uid]);
 const profile=extra.rows[0]||{},me=String(auth.user.id);
 let friendStatus=uid===me?"self":await areFriends(me,uid)?"friends":"none";
 if(friendStatus==="none"){
   const requests=await pool.query("SELECT requester_user_id FROM cmd_friend_requests WHERE status='pending' AND ((requester_user_id=$1 AND target_user_id=$2) OR (requester_user_id=$2 AND target_user_id=$1)) LIMIT 1",[me,uid]);
   if(requests.rows[0])friendStatus=String(requests.rows[0].requester_user_id)===me?"sent":"received";
 }
 return {...account,displayName:member.profile_display_name||account.displayName,avatar:member.profile_avatar_data_url||account.avatar,
   bio:member.profile_bio||profile.bio||"",status:member.profile_status||account.status,
   banner:profile.banner_data_url||null,accentColor:profile.accent_color||"#7c3aed",
   membershipRole:member.membership_role,external:false,friendStatus};
}
async function editOwnNativeMessage(auth,input){
 const guildId=String(input?.guildId||""),channelId=String(input?.channelId||""),messageId=String(input?.messageId||""),content=String(input?.content||"").trim();
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(messageId))throw Object.assign(new Error("Identifiant invalide."),{status:400});
 if(!content||content.length>4000)throw Object.assign(new Error("Le message doit contenir entre 1 et 4000 caractères."),{status:400});
 const channel=await nativeTextChannel(auth,guildId,channelId);await requireNativeMember(auth,guildId);
 const result=await pool.query("UPDATE cmd_native_channel_messages SET body=$1, edited_at=NOW() WHERE id=$2 AND guild_id=$3 AND channel_id=$4 AND sender_user_id=$5 RETURNING id,body AS content",[content,messageId,guildId,String(channel.id),String(auth.user.id)]);
 if(!result.rows.length)throw Object.assign(new Error("Message introuvable ou modification interdite."),{status:403});
 return {ok:true,messageId,content};
}
async function deleteOwnOrOwnerNativeMessage(auth,input){
 const guildId=String(input?.guildId||""),channelId=String(input?.channelId||""),messageId=String(input?.messageId||"");
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(messageId))throw Object.assign(new Error("Identifiant de message invalide."),{status:400});
 const channel=await nativeTextChannel(auth,guildId,channelId);
 const member=await requireNativeMember(auth,guildId);
 const isOwner=String(member.membership_role)==="owner";
 const deleted=await pool.query(`DELETE FROM cmd_native_channel_messages
   WHERE id=$1 AND guild_id=$2 AND channel_id=$3 AND (sender_user_id=$4 OR $5::boolean)
   RETURNING id`,[messageId,guildId,String(channel.id),String(auth.user.id),isOwner]);
 if(!deleted.rows.length)throw Object.assign(new Error("Message introuvable ou suppression non autorisée."),{status:403});
 return {ok:true,messageId,guildId,channelId:String(channel.id)};
}
/* Contract 34 — forwarding from one authorized native text room to another.
 * Copy visible text only. Do not replicate attachments or metadata, mutate source,
 * automatically mention everyone, or bypass per-channel slowmode.
 */
async function forwardNativeTextMessage(auth,input){
  const sourceGuildId=validCmdUuid(input?.sourceGuildId),sourceChannelId=validCmdUuid(input?.sourceChannelId);
  const destinationGuildId=validCmdUuid(input?.destinationGuildId),destinationChannelId=validCmdUuid(input?.destinationChannelId);
  const messageId=validCmdUuid(input?.messageId);
  const source=await nativeTextChannel(auth,sourceGuildId,sourceChannelId);
  const destination=await nativeTextChannel(auth,destinationGuildId,destinationChannelId);
  const elevated=p=>Boolean(p?.administrator||p?.manageGuild);
  const from=await effectiveNativePermissions(String(auth.user.id),sourceGuildId);
  const to=await effectiveNativePermissions(String(auth.user.id),destinationGuildId);
  if(!from||!to||(!elevated(from)&&!(from.viewChannels&&from.readHistory))||(!elevated(to)&&!(to.viewChannels&&to.sendMessages)))
    throw Object.assign(new Error("Permissions de lecture ou d'envoi insuffisantes."),{status:403});
  // Effective category and channel overwrites are not yet evaluated by nativeTextChannel.
  // Fail closed on overridden rooms until the permissions engine supports them.
  const overridden=ch=>Array.isArray(ch.permission_overwrites)?ch.permission_overwrites.length>0:Boolean(ch.permission_overwrites&&ch.permission_overwrites!=="[]");
  if(overridden(source)||overridden(destination))
    throw Object.assign(new Error("Transfert indisponible dans les salons à permissions particulières."),{status:403});
  const original=await pool.query(
    "SELECT body FROM cmd_native_channel_messages WHERE id=$1 AND guild_id=$2 AND channel_id=$3 LIMIT 1",
    [messageId,sourceGuildId,String(source.id)]
  );
  const body=String(original.rows[0]?.body||"").trim();
  if(!body)throw Object.assign(new Error("Message inexistant ou sans texte transférable."),{status:404});
  // Prevent unwanted mention amplification through forwarded text.
  const quoted=body.replace(/@everyone\b/gi,"@\u200beveryone").replace(/@here\b/gi,"@\u200bhere").slice(0,3500);
  const sent=await sendNativeChannelMessage(auth,{
    guildId:destinationGuildId,channelId:String(destination.id),
    content:"↪ Message transféré depuis #"+String(source.name||"salon").slice(0,80)+"\n"+quoted
  });
  return {ok:true,sourceMessageId:messageId,destinationGuildId,destinationChannelId:String(destination.id),message:sent};
}
async function sendNativeChannelMessage(auth,input){
  const guildId=String(input.guildId||""),ch=await nativeTextChannel(auth,guildId,input.channelId),body=String(input.content||"").trim();
  if(body.length>4000)throw Object.assign(new Error("4000 caractères maximum par message."),{status:413});
  const attachments=sanitizeNativeAttachments(input.attachments),metadata=sanitizeNativeMetadata(input.metadata);
  const forumTags=await validateForumPostTags(pool,ch,guildId,input.metadata?.forumTags);
  if(forumTags.length)metadata.forumTags=forumTags;
  assertNativeMediaPost(ch,attachments);
  if(!body&&!attachments.length&&!metadata.poll)throw new Error("Message vide.");
  await assertNativeRulesAccepted(pool,auth,guildId,{nativeMembership});
  await guardCmdNativeAutoMod(pool,guildId,body,auth,{nativeMembership});
  let replyTo=null;
  if(input.replyTo&&/^[0-9a-f-]{36}$/i.test(String(input.replyTo))){
    const r=await pool.query('SELECT id FROM cmd_native_channel_messages WHERE id=$1 AND channel_id=$2 LIMIT 1',[String(input.replyTo),ch.id]);
    if(r.rows[0])replyTo=r.rows[0].id;
  }
  const forumRoot=await assertForumThreadReplyAllowed(pool,guildId,ch,replyTo);
  const id=crypto.randomUUID();
  const effective=Number(ch.slowmode_seconds||0)>0
    ?await effectiveNativePermissions(String(auth.user.id),guildId):null;
  const bypass=Boolean(effective&&(effective.administrator||effective.manageChannels||effective.manageMessages));
  await saveNativeMessageWithSlowmode(pool,{id,guildId,channelId:ch.id,userId:auth.user.id,body,replyTo,attachments,metadata,cooldownSeconds:ch.slowmode_seconds||0,bypass});
  if(forumRoot)try{await touchForumThreadReply(pool,forumRoot)}catch(error){console.warn("[cmd-forum-thread] activity update:",error.message)}
  const r=await pool.query(`SELECT m.*,COALESCE(mem.profile_display_name,gp.display_name,a.display_name,a.username,'Utilisateur') AS author_name,
      COALESCE(mem.profile_avatar_data_url,gp.avatar_data_url) AS author_avatar
    FROM cmd_native_channel_messages m
    LEFT JOIN cmd_native_members mem ON mem.guild_id=m.guild_id AND mem.user_id=m.sender_user_id
    LEFT JOIN cmd_global_profiles gp ON gp.user_id=m.sender_user_id
    LEFT JOIN cmd_accounts a ON a.id::text=m.sender_user_id
    WHERE m.id=$1 LIMIT 1`,[id]);
  const row=r.rows[0];
  const recipients=await pool.query(`SELECT m.user_id,
    COALESCE(p.mode,g.default_notifications,'mentions') AS notify_mode,
    a.username
    FROM cmd_native_members m
    JOIN cmd_native_guilds g ON g.id=m.guild_id
    LEFT JOIN cmd_native_notification_prefs p ON p.guild_id=m.guild_id AND p.user_id=m.user_id
    LEFT JOIN cmd_accounts a ON a.id::text=m.user_id
    WHERE m.guild_id=$1 AND m.user_id<>$2 LIMIT 500`,[guildId,String(auth.user.id)]);
  const lowerBody=String(body||"").toLowerCase();
  const notifyRecipients=recipients.rows.filter(x=>{
    if(x.notify_mode==="none")return false;
    if(x.notify_mode==="all")return true;
    const username=String(x.username||"").toLowerCase();
    return lowerBody.includes("@everyone")||lowerBody.includes("@here")||!!(username&&lowerBody.includes("@"+username));
  });
  // Sender blocks and recipient blocks suppress native mention / channel notifications.
  const permittedRecipients=[];
  for(const recipient of String(ch.type)==="voice"?[]:notifyRecipients){
    // Voice-text notifications remain disabled until effective per-channel
    // recipient permissions can be evaluated, avoiding message preview leaks.
    if(!(await isBlockedPair(pool,String(auth.user.id),String(recipient.user_id))))permittedRecipients.push(recipient);
  }
  if(permittedRecipients.length){
    const name=String(row.author_name||auth.user.displayName||auth.user.name||"Utilisateur");
    const preview=body||(attachments.length?"📎 Pièce jointe":"📊 Sondage");
    notifyUsers(permittedRecipients.map(x=>x.user_id),{
      kind:"message",title:name+" · #"+String(ch.name||"salon"),
      body:preview,href:"/dashboard?openNative="+encodeURIComponent(guildId)+"&openChannel="+encodeURIComponent(String(ch.id)),room:"channel:"+String(ch.id)
    });
  }
  let xpReward=null;try{if(!metadata.bot&&!metadata.webhook)xpReward=await awardMessageXp(pool,String(auth.user.id),body)}catch(e){console.error("level XP",e.message)}
  // Only explicit followers of root, public announcement channels receive text.
  // A relay failure never makes a committed original message appear unsent.
  if(ch.type==="announcement"&&body.trim()){
    try{await relayNativeAnnouncement(pool,{guildId,channelId:String(ch.id),body})}
    catch(error){console.error("[CMD Sphere] announcement relay failed:",error?.message||error)}
  }
  return {ok:true,xpReward,mode:"native",message:{id:String(row.id),channelId:String(ch.id),guildId,content:String(row.body||""),timestamp:row.created_at,author:{id:String(row.sender_user_id),username:String(row.metadata?.bot?.name||row.metadata?.webhook?.name||row.author_name||"Utilisateur"),avatar:row.metadata?.webhook?.avatar||row.author_avatar||null,bot:Boolean(row.metadata?.bot||row.metadata?.webhook)},attachments:Array.isArray(row.attachments)?row.attachments:[],metadata:row.metadata||{},embeds:[],stickers:[],reactions:[]}};
}

async function updateNativeOverview(auth,input){
  const id=String(input.nativeGuildId||"");await requireNativeAdmin(auth,id);
  const name=String(input.name||"").trim().slice(0,100);
  if(!name)throw new Error("Le nom du serveur est requis.");
  const description=String(input.description||"").trim().slice(0,300);
  const notifications=["all","mentions"].includes(String(input.defaultNotifications))?String(input.defaultNotifications):"mentions";
  const row=await pool.query(`UPDATE cmd_native_guilds SET name=$2,server_description=$3,default_notifications=$4,show_boost_bar=$5,welcome_message=$6,updated_at=NOW() WHERE id=$1 RETURNING id,name,server_description,default_notifications,show_boost_bar,welcome_message`,
    [id,name,description,notifications,Boolean(input.showBoostBar),Boolean(input.welcomeMessage)]);
  if(!row.rows.length)throw new Error("Serveur introuvable.");
  return {ok:true,guild:row.rows[0],scope:"cmd_sphere_only"};
}
// Server owner controls apply to CMD Sphere only. External Discord guilds and bots are never deleted here.
async function nativeGuildLifecycle(auth,input){
 const gid=String(input.guildId||"").trim(),kind=String(input.kind||"").trim(),uid=String(auth?.user?.id||"");
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(gid)||!["leave","delete","transfer"].includes(kind)||!uid)throw new Error("Opération de serveur invalide.");
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const result=await client.query("SELECT id,name,owner_user_id FROM cmd_native_guilds WHERE id=$1 FOR UPDATE",[gid]);
  const guild=result.rows[0];if(!guild)throw new Error("Serveur introuvable.");
  const membership=await client.query("SELECT membership_role FROM cmd_native_members WHERE guild_id=$1 AND user_id=$2 FOR UPDATE",[gid,uid]);
  if(!membership.rows.length)throw new Error("Tu n’es pas membre de ce serveur.");
  const owner=String(guild.owner_user_id)===uid;
  if(kind==="leave"){
   if(owner)throw new Error("Le propriétaire doit transférer son serveur ou le supprimer avant de pouvoir le quitter.");
   await client.query("DELETE FROM cmd_native_members WHERE guild_id=$1 AND user_id=$2",[gid,uid]);
   // Remove the leaving member's personal unread state, without removing shared messages.
   await client.query("DELETE FROM cmd_native_channel_reads WHERE guild_id=$1 AND user_id=$2",[gid,uid]);
  }else if(kind==="transfer"){
   if(!owner)throw new Error("Seul le propriétaire peut transférer son serveur.");
   const next=String(input.targetUserId||"").trim();
   if(!next||next===uid)throw new Error("Choisis un autre membre de ce serveur.");
   const target=await client.query("SELECT membership_role FROM cmd_native_members WHERE guild_id=$1 AND user_id=$2 FOR UPDATE",[gid,next]);
   if(!target.rows.length)throw new Error("Le nouveau propriétaire doit être membre de ce serveur.");
   if(String(input.confirmName||"")!==String(guild.name))throw new Error("Saisis exactement le nom du serveur pour confirmer.");
   await client.query("UPDATE cmd_native_members SET membership_role='member' WHERE guild_id=$1 AND user_id=$2",[gid,uid]);
   await client.query("UPDATE cmd_native_members SET membership_role='owner' WHERE guild_id=$1 AND user_id=$2",[gid,next]);
   await client.query("UPDATE cmd_native_guilds SET owner_user_id=$2,updated_at=NOW() WHERE id=$1",[gid,next]);
  }else{
   if(!owner)throw new Error("Seul le propriétaire peut supprimer son serveur.");
   if(String(input.confirmName||"")!==String(guild.name))throw new Error("Saisis exactement le nom du serveur pour confirmer sa suppression.");
   // Delete only this CMD Sphere guild. PostgreSQL CASCADE removes its local channels/roles/messages.
   // A failed foreign key constraint rolls back the entire transaction.
   await client.query("DELETE FROM cmd_native_guilds WHERE id=$1 AND owner_user_id=$2 RETURNING id",[gid,uid]);
   await client.query("DELETE FROM cmd_server_folder_items WHERE server_key=$1",["native:"+gid]);
  }
  await client.query("COMMIT");
  return {ok:true,kind,guildId:gid};
 }catch(error){try{await client.query("ROLLBACK")}catch{}throw error}
 finally{client.release()}
}

async function nativeMemberList(auth,guildId){
  await requireNativeMember(auth,guildId);
  const rows=await pool.query(`SELECT m.user_id,m.membership_role,m.profile_role_id,m.joined_at,
    COALESCE(NULLIF(m.profile_display_name,''),NULLIF(p.display_name,''),'Membre') AS display_name,
    COALESCE(NULLIF(m.profile_avatar_data_url,''),NULLIF(p.avatar_data_url,'')) AS avatar
    FROM cmd_native_members m LEFT JOIN cmd_global_profiles p ON p.user_id=m.user_id
    WHERE m.guild_id=$1 ORDER BY CASE m.membership_role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 ELSE 2 END,m.joined_at LIMIT 1000`,[String(guildId)]);
  const grants=await pool.query('SELECT user_id,role_id::text AS role_id FROM cmd_native_member_roles WHERE guild_id=$1',[String(guildId)]);
  const byUser=new Map();
  for(const grant of grants.rows){if(!byUser.has(grant.user_id))byUser.set(grant.user_id,[]);byUser.get(grant.user_id).push(grant.role_id)}
  return {members:rows.rows.map(row=>({...row,role_ids:byUser.get(row.user_id)||[]}))};
}
// Role assignment belongs only to the actual CMD Sphere guild owner.
async function ownerAssignNativeRole(auth,input){
 const gid=String(input.guildId||""),user=String(input.userId||""),requested=String(input.roleId||"").trim();
 const owner=await pool.query('SELECT 1 FROM cmd_native_guilds WHERE id=$1 AND owner_user_id=$2',[gid,String(auth.user.id)]);
 if(!owner.rows.length)throw new Error("Seul le propriétaire peut attribuer ou retirer des rôles.");
 if(!/^[a-z0-9-]{1,100}$/i.test(user))throw new Error("Membre incorrect");
 const member=await pool.query('SELECT 1 FROM cmd_native_members WHERE guild_id=$1 AND user_id=$2',[gid,user]);
 if(!member.rows.length)throw new Error("Ce membre n'appartient pas à ce serveur.");
 if(!requested){
   await pool.query('DELETE FROM cmd_native_member_roles WHERE guild_id=$1 AND user_id=$2',[gid,user]);
   await pool.query('UPDATE cmd_native_members SET profile_role_id=NULL WHERE guild_id=$1 AND user_id=$2',[gid,user]);
   return {saved:true,user:{user_id:user,role_ids:[]}};
 }
 const r=await pool.query('SELECT id,name FROM cmd_native_roles WHERE guild_id=$1 AND (id::text=$2 OR source_role_id=$2) LIMIT 1',[gid,requested]);
 if(!r.rows.length)throw new Error("Le rôle n'existe pas dans ce serveur.");
 if(r.rows[0].name==='@everyone')throw new Error('Tous les membres possèdent déjà @everyone automatiquement.');
 const roleId=String(r.rows[0].id),enabled=input.enabled!==false;
 if(enabled){
   await pool.query('INSERT INTO cmd_native_member_roles(guild_id,user_id,role_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[gid,user,roleId]);
 }else{
   await pool.query('DELETE FROM cmd_native_member_roles WHERE guild_id=$1 AND user_id=$2 AND role_id=$3',[gid,user,roleId]);
 }
 const roleRows=await pool.query('SELECT role_id::text AS role_id FROM cmd_native_member_roles WHERE guild_id=$1 AND user_id=$2 ORDER BY created_at',[gid,user]);
 const selected=roleRows.rows.map(x=>x.role_id);
 await pool.query('UPDATE cmd_native_members SET profile_role_id=$3 WHERE guild_id=$1 AND user_id=$2',[gid,user,selected[0]||null]);
 return {saved:true,user:{user_id:user,role_ids:selected,profile_role_id:selected[0]||null}};
}
// Assign one CMD Sphere role to up to 30 members in one owner-approved operation.
async function ownerAssignNativeRoleBatch(auth,input){
 const gid=String(input.guildId||""),requested=String(input.roleId||"");
 const ids=Array.isArray(input.userIds)?input.userIds:[];
 if(!Array.isArray(input.userIds)||ids.length>30||new Set(ids).size!==ids.length||ids.some(v=>typeof v!=="string"||!/^[a-z0-9-]{1,100}$/i.test(v)))throw new Error("Sélectionne au maximum 30 membres valides.");
 const own=await pool.query('SELECT 1 FROM cmd_native_guilds WHERE id=$1 AND owner_user_id=$2',[gid,String(auth.user.id)]);
 if(!own.rows.length)throw new Error("Seul le propriétaire peut attribuer des rôles.");
 const role=await pool.query("SELECT id,name FROM cmd_native_roles WHERE guild_id=$1 AND (id::text=$2 OR source_role_id=$2) LIMIT 1",[gid,requested]);
 if(!role.rows.length)throw new Error("Rôle introuvable dans ce serveur.");
 if(role.rows[0].name==="@everyone")throw new Error("@everyone est attribué automatiquement.");
 if(!ids.length)return {saved:true,count:0};
 const members=await pool.query("SELECT user_id FROM cmd_native_members WHERE guild_id=$1 AND user_id=ANY($2::text[])",[gid,ids]);
 if(members.rows.length!==ids.length)throw new Error("Certains membres ne font pas partie de ce serveur.");
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  await client.query("INSERT INTO cmd_native_member_roles(guild_id,user_id,role_id) SELECT $1,m.user_id,$3 FROM cmd_native_members m WHERE m.guild_id=$1 AND m.user_id=ANY($2::text[]) ON CONFLICT DO NOTHING",[gid,ids,role.rows[0].id]);
  await client.query("UPDATE cmd_native_members SET profile_role_id=COALESCE(profile_role_id,$3) WHERE guild_id=$1 AND user_id=ANY($2::text[])",[gid,ids,String(role.rows[0].id)]);
  await client.query("COMMIT");
  return {saved:true,count:ids.length,roleId:String(role.rows[0].id)};
 }catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}
}
// Repair a single imported server from the user's already stored mirror.
 // Does not call Discord, overwrite local messages, or change Discord.
async function ensureArchivedChannelsForNativeGuild(auth,nativeId){
  const uid=String(auth.user.id);
  const rg=await pool.query(
    "SELECT g.id,g.source_discord_id FROM cmd_native_guilds g WHERE g.id=$1 AND g.owner_user_id=$2 LIMIT 1",
    [String(nativeId),uid]
  );
  const g=rg.rows[0],sid=String(g?.source_discord_id||"");
  if(!g||!/^\d{15,22}$/.test(sid))return;
  const archived=await pool.query(
    "SELECT DISTINCT m.channel_id FROM cmd_discord_mirror_messages m "+
    "LEFT JOIN cmd_native_channels c ON c.guild_id=$3 AND c.source_channel_id=m.channel_id "+
    "WHERE m.user_id=$1 AND m.guild_id=$2 AND c.id IS NULL LIMIT 200",
    [uid,sid,String(nativeId)]
  );
  const local=await pool.query("SELECT COUNT(*)::int AS n FROM cmd_native_channels WHERE guild_id=$1",[String(nativeId)]);
  if(!archived.rows.length&&Number(local.rows[0]?.n||0)>0)return;
  const mirror=await pool.query("SELECT snapshot FROM cmd_discord_mirror_guilds WHERE user_id=$1 AND guild_id=$2",[uid,sid]);
  const snap=mirror.rows[0]?.snapshot||{};
  const structure=snap.structure||{};
  const maps=new Map();
  if(Number(local.rows[0]?.n||0)===0){
    for(const ch of (Array.isArray(structure.channels)?structure.channels:[])){
      if(/^\d{15,22}$/.test(String(ch?.id||"")))maps.set(String(ch.id),ch);
    }
    for(const ch of (Array.isArray(snap.extras?.threads)?snap.extras.threads:[])){
      if(/^\d{15,22}$/.test(String(ch?.id||"")))maps.set(String(ch.id),ch);
    }
  }
  for(const m of archived.rows){
    const id=String(m.channel_id||"");
    if(!/^\d{15,22}$/.test(id))continue;
    const original=(Array.isArray(structure.channels)?structure.channels:[]).find(c=>String(c.id)===id);
    maps.set(id,original||{id,name:"archive-"+id,type:"text"});
  }
  for(const ch of maps.values()){
    const cid=String(ch.id),raw=String(ch.type||"text").toLowerCase();
    const type=["thread","public_thread","private_thread"].includes(raw)?"text":raw==="news"?"announcement":["text","category","voice","announcement","forum"].includes(raw)?raw:"text";
    await pool.query(
      "INSERT INTO cmd_native_channels(id,guild_id,source_channel_id,source_parent_id,name,type,topic,position,permission_overwrites) "+
      "VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) ON CONFLICT(guild_id,source_channel_id) DO NOTHING",
      [crypto.randomUUID(),String(nativeId),cid,
       /^\d{15,22}$/.test(String(ch.parentId||ch.parent_id||""))?String(ch.parentId||ch.parent_id):null,
       safeText(ch.name||"archive-"+cid,100),type,ch.topic?safeText(ch.topic,1024):null,
       Number(ch.position||0),JSON.stringify(ch.permissionOverwrites||ch.permission_overwrites||[])]
    );
  }
  if(!Number(local.rows[0]?.n||0)&&Array.isArray(structure.roles)){
    for(const role of structure.roles){
      if(!/^\d{15,22}$/.test(String(role.id||"")))continue;
      await pool.query(
        "INSERT INTO cmd_native_roles(id,guild_id,source_role_id,name,color,permissions,position,hoist,mentionable) "+
        "VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9) ON CONFLICT(guild_id,source_role_id) DO NOTHING",
        [crypto.randomUUID(),String(nativeId),String(role.id),safeText(role.name||"Rôle",100),
         role.color==null?null:String(role.color),JSON.stringify(role.permissions||{}),
         Number(role.position||0),Boolean(role.hoist),Boolean(role.mentionable)]
      );
    }
  }
}

async function nativeGuildDetail(auth,id){
  const member=await requireNativeMember(auth,id);
  await ensureFounderBoosts(auth);
  const g=await pool.query(`SELECT g.*,(SELECT COUNT(*)::int FROM cmd_native_members mm WHERE mm.guild_id=g.id) member_count, ((SELECT COUNT(*)::int FROM cmd_server_boosts sb WHERE sb.guild_id=g.id AND sb.active=TRUE)+(SELECT COUNT(*)::int FROM cmd_star_boosts ss WHERE ss.guild_id=g.id AND ss.expires_at>NOW())+CASE WHEN g.founder_auto_boost THEN 7 ELSE 0 END) boost_count FROM cmd_native_guilds g WHERE id=$1 LIMIT 1`,[String(id)]);
  if(!g.rows[0])throw new Error("Serveur CMD introuvable.");
  const boostState=await cmdBoostCount(pool,id);g.rows[0].boost_level=cmdBoostLevel(boostState.levelBoosts);g.rows[0].boost_allocated=boostState.allocated;
  const [channels,roles]=await Promise.all([
    pool.query(`SELECT c.*,
      (SELECT COUNT(*)::int FROM cmd_native_channel_messages msg
        LEFT JOIN cmd_native_channel_reads rd ON rd.user_id=$2 AND rd.channel_id=msg.channel_id
        WHERE msg.channel_id=c.id AND msg.sender_user_id<>$2 AND msg.created_at>COALESCE(rd.last_read_at,'1970-01-01'::timestamptz)) AS unread_count
      FROM cmd_native_channels c WHERE c.guild_id=$1 ORDER BY c.position,c.name`,[String(id),String(auth.user.id)]),
    pool.query('SELECT * FROM cmd_native_roles WHERE guild_id=$1 ORDER BY position DESC,name',[String(id)])
  ]);

  if(String(member.membership_role)==="owner"&&/^\d{15,22}$/.test(String(g.rows[0].source_discord_id||""))){
    try{
      const archived=await pool.query(
        "SELECT channel_id,COUNT(*)::int AS total FROM cmd_discord_mirror_messages "+
        "WHERE user_id=$1 AND guild_id=$2 GROUP BY channel_id",
        [String(auth.user.id),String(g.rows[0].source_discord_id)]
      );
      const counts=new Map(archived.rows.map(row=>[String(row.channel_id),Number(row.total||0)]));
      for(const ch of channels.rows)ch.archived_count=counts.get(String(ch.source_channel_id||""))||0;
    }catch(error){console.warn("[archive-count] "+error.message)}
  }
  const activeCode=await activeInviteForGuild(pool,id);
  const permissions=await effectiveNativePermissions(String(auth.user.id),String(id));
  return {guild:g.rows[0],member,permissions:permissions||{},channels:channels.rows,roles:roles.rows,inviteUrl:activeCode?baseUrl+"/invite/"+encodeURIComponent(activeCode):""};
}
async function nativeSourceId(guildId,kind,id){
  const table=kind==="role"?"cmd_native_roles":"cmd_native_channels";
  const source=kind==="role"?"source_role_id":"source_channel_id";
  const r=await pool.query(`SELECT id::text AS id,${source} AS source FROM ${table} WHERE guild_id=$1 AND (id::text=$2 OR ${source}=$2) LIMIT 1`,[String(guildId),String(id||"")]);
  if(!r.rows[0])return String(id||"");
  return String(r.rows[0].source||r.rows[0].id);
}
async function syncNativeGuildById(auth,nativeGuildId){
  await requireNativeAdmin(auth,nativeGuildId);
  const r=await pool.query('SELECT source_discord_id FROM cmd_native_guilds WHERE id=$1 LIMIT 1',[String(nativeGuildId)]);
  const sourceId=String(r.rows[0]?.source_discord_id||"");
  if(!/^\d{15,22}$/.test(sourceId))throw new Error("Ce serveur n'est pas relié à une plateforme externe.");
  const bot=await resolveBot(auth,sourceId);
  return syncNativeFromDiscord(auth,sourceId,bot);
}
async function applyNativeLocalAction(auth,input){
  const gid=String(input.nativeGuildId||"");
  const action=String(input.action||"");
  if(["create_role","update_role","delete_role"].includes(action))await requireNativeOwner(auth,gid);
  else await requireNativePermission(auth,gid,"manageChannels");
  if(action==="create_category"){
    const name=safeText(input.name,100);if(!name)throw new Error("Nom requis.");
    const id=crypto.randomUUID(),pos=Number(input.position||0);
    await pool.query('INSERT INTO cmd_native_channels(id,guild_id,source_channel_id,name,type,position) VALUES($1,$2,$3,$4,$5,$6)',[id,gid,id,name,'category',pos]);
  }else if(action==="create_channel"){
    const name=safeText(input.name,100);if(!name)throw new Error("Nom requis.");
    const type=["text","voice","announcement","forum","media"].includes(String(input.type))?String(input.type):"text";
    const id=crypto.randomUUID();let parent=null;
    if(input.parentId)parent=await nativeSourceId(gid,"channel",input.parentId);
    await pool.query('INSERT INTO cmd_native_channels(id,guild_id,source_channel_id,source_parent_id,name,type,topic,position) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[id,gid,id,parent,name,type,safeText(input.topic,1024)||null,Number(input.position||0)]);
  }else if(action==="update_channel"){
    const id=String(input.channelId||"");if(!id)throw new Error("Salon requis.");
    const row=await pool.query('SELECT * FROM cmd_native_channels WHERE guild_id=$1 AND (id::text=$2 OR source_channel_id=$2) LIMIT 1',[gid,id]);if(!row.rows[0])throw new Error("Salon introuvable.");
    let parent=row.rows[0].source_parent_id;
    if("parentId" in input)parent=input.parentId?await nativeSourceId(gid,"channel",input.parentId):null;
    const slowmode="slowmodeSeconds" in input?parseSlowmodeSeconds(input.slowmodeSeconds):null;
    if(slowmode!==null&&row.rows[0].type==="category")throw Object.assign(new Error("Le mode lent est réservé aux salons texte."),{status:400});
    await pool.query('UPDATE cmd_native_channels SET name=$3,type=$4,topic=$5,position=$6,source_parent_id=$7,slowmode_seconds=COALESCE($8::integer,slowmode_seconds) WHERE guild_id=$1 AND id=$2',[gid,row.rows[0].id,safeText(input.name||row.rows[0].name,100),["text","voice","announcement","forum","media","category"].includes(String(input.type))?String(input.type):row.rows[0].type,safeText(input.topic??row.rows[0].topic,1024)||null,Number(input.position??row.rows[0].position??0),parent,slowmode]);
  }else if(action==="reorder_channels"){
    // Native CMD Sphere only. Move categories or move text/voice rooms between
    // categories, preserving channel IDs, existing permissions and other channel types.
    // Reject stale/incomplete lists. Each move is committed atomically.
    const mode=String(input.mode||"");
    if(!["category","text","voice"].includes(mode))throw new Error("Mode de réorganisation inconnu.");
    const order=Array.isArray(input.channelIds)?input.channelIds.map(String):[];
    if(order.length>1000||new Set(order).size!==order.length)throw new Error("Ordre invalide ou éléments répétés.");
    const placements=Array.isArray(input.placements)?input.placements:null;
    if(placements&&(placements.length!==order.length||placements.some((p,i)=>!p||typeof p!=="object"||String(p.id)!==order[i]||!("parentId" in p))))throw new Error("Destination de réorganisation invalide.");
    const dbTypes=mode==="category"?["category"]:mode==="voice"?["voice"]:["text","announcement","forum","media"];
    const client=await pool.connect();
    try{
      await client.query("BEGIN");
      const {rows}=await client.query(
        "SELECT id::text AS id,source_channel_id,type,source_parent_id FROM cmd_native_channels WHERE guild_id=$1 AND type=ANY($2::text[]) ORDER BY position,name,id FOR UPDATE",
        [gid,dbTypes]
      );
      const indexed=new Map();
      for(const row of rows){indexed.set(String(row.id),String(row.id));if(row.source_channel_id)indexed.set(String(row.source_channel_id),String(row.id))}
      const normalized=order.map(value=>indexed.get(value));
      if(normalized.some(value=>!value)||normalized.length!==rows.length||new Set(normalized).size!==rows.length)throw new Error("La liste des salons a changé. Actualise avant de réorganiser.");
      let categories=null;
      if(mode!=="category"&&placements){
        const result=await client.query(
          "SELECT id::text AS id,source_channel_id FROM cmd_native_channels WHERE guild_id=$1 AND type='category' FOR SHARE",
          [gid]
        );
        categories=new Map();
        for(const row of result.rows){
          const sourceId=String(row.source_channel_id||row.id);
          categories.set(String(row.id),sourceId);categories.set(sourceId,sourceId);
        }
      }
      for(let i=0;i<normalized.length;i++){
        if(mode==="category"||!placements){
          await client.query("UPDATE cmd_native_channels SET position=$3 WHERE guild_id=$1 AND id=$2::uuid",[gid,normalized[i],i*10]);
        }else{
          const value=placements[i].parentId;
          if(value!==null&&typeof value!=="string")throw new Error("Catégorie de destination incorrecte.");
          const parent=value===null||value===""?null:categories.get(value);
          if(value!==null&&value!==""&&!parent)throw new Error("La catégorie cible n'existe plus sur ce serveur.");
          await client.query(
            "UPDATE cmd_native_channels SET position=$3,source_parent_id=$4 WHERE guild_id=$1 AND id=$2::uuid",
            [gid,normalized[i],i*10,parent]
          );
        }
      }
      await client.query("COMMIT");
    }catch(error){try{await client.query("ROLLBACK")}catch{}throw error}
    finally{client.release()}
  }else if(action==="delete_channel"){
    const id=String(input.channelId||"");const row=await pool.query('SELECT * FROM cmd_native_channels WHERE guild_id=$1 AND (id::text=$2 OR source_channel_id=$2) LIMIT 1',[gid,id]);if(!row.rows[0])throw new Error("Salon introuvable.");
    const parentKey=String(row.rows[0].source_channel_id||row.rows[0].id);
    if(row.rows[0].type==="category")await pool.query('DELETE FROM cmd_native_channels WHERE guild_id=$1 AND source_parent_id=$2',[gid,parentKey]);
    await pool.query('DELETE FROM cmd_native_channels WHERE guild_id=$1 AND id=$2',[gid,row.rows[0].id]);
  }else if(action==="create_role"){
    const name=safeText(input.name,100);if(!name||name==="@everyone")throw new Error("Nom de rôle invalide ou réservé.");const id=crypto.randomUUID();input._createdRoleId=id;
    await pool.query('INSERT INTO cmd_native_roles(id,guild_id,source_role_id,name,color,permissions,position,hoist,mentionable) VALUES($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9)',[id,gid,id,name,safeText(input.color,20)||null,JSON.stringify(input.permissions||{}),Number(input.position||0),Boolean(input.hoist),Boolean(input.mentionable)]);
  }else if(action==="update_role"){
    const id=String(input.roleId||"");const row=await pool.query('SELECT * FROM cmd_native_roles WHERE guild_id=$1 AND (id::text=$2 OR source_role_id=$2) LIMIT 1',[gid,id]);if(!row.rows[0])throw new Error("Rôle introuvable.");
    const proposedName=safeText(input.name||row.rows[0].name,100);
    if((proposedName==="@everyone")!==(row.rows[0].name==="@everyone"))throw new Error("Le rôle @everyone ne peut pas être renommé ni recréé.");
    await pool.query('UPDATE cmd_native_roles SET name=$3,color=$4,permissions=$5::jsonb,position=$6,hoist=$7,mentionable=$8 WHERE guild_id=$1 AND id=$2',[gid,row.rows[0].id,safeText(input.name||row.rows[0].name,100),safeText(input.color||row.rows[0].color,20)||null,JSON.stringify(input.permissions||row.rows[0].permissions||{}),Number(input.position??row.rows[0].position??0),input.hoist==null?Boolean(row.rows[0].hoist):Boolean(input.hoist),input.mentionable==null?Boolean(row.rows[0].mentionable):Boolean(input.mentionable)]);
  }else if(action==="delete_role"){
    const id=String(input.roleId||"");await pool.query("DELETE FROM cmd_native_roles WHERE guild_id=$1 AND (id::text=$2 OR source_role_id=$2) AND name<>\'@everyone\'",[gid,id]);
  }else if(action==="set_channel_permissions"){
    const id=String(input.channelId||"");const perms=Array.isArray(input.permissionOverwrites)?input.permissionOverwrites:[];
    await pool.query('UPDATE cmd_native_channels SET permission_overwrites=$3::jsonb WHERE guild_id=$1 AND (id::text=$2 OR source_channel_id=$2)',[gid,id,JSON.stringify(perms)]);
  }else throw new Error("Action non autorisée.");
  await pool.query('UPDATE cmd_native_guilds SET updated_at=NOW() WHERE id=$1',[gid]);
  return {ok:true,synced:false,roleId:input._createdRoleId||null};
}
async function applyNativeStructureAction(auth,input){
  // Native CMD Sphere guild management is always local, including imported guilds.
  // Import/sync routes may read a linked Discord server with authorization,
  // but editing a CMD Sphere structure must never mutate that external server.
  // applyNativeLocalAction enforces owner rights for roles and effective
  // manageChannels rights for channels before touching the local database.
  const updated=await applyNativeLocalAction(auth,input);
  // Record successful changes only. Logging failure must not make clients retry an
  // already committed (possibly destructive) action; report it to server operators.
  try{
    await appendCmdNativeAudit(pool,auth,{
      guildId:String(input.nativeGuildId||''),
      action:String(input.action||''),
      targetId:nativeAuditTarget(String(input.action||''),input)
    });
  }catch(auditError){console.error('[CMD Sphere] native audit insert failed:',auditError?.message||auditError)}
  return updated;
}
async function updateNativeProfile(auth,input){
  const guildId=String(input.guildId||"");const previous=await requireNativeMember(auth,guildId);
  const displayName=safeText(input.displayName||previous.profile_display_name||auth.user.displayName||auth.user.name,80),bio=safeText(input.bio??previous.profile_bio,500),status=safeText(input.status??previous.profile_status,80),pronouns=safeText(input.pronouns??previous.profile_pronouns,60);
  const avatar=input.avatarDataUrl?safeAvatar(input.avatarDataUrl):null,banner=input.bannerDataUrl?safeBanner(input.bannerDataUrl):null;
  const accent=/^#[0-9A-Fa-f]{6}$/.test(String(input.accentColor??previous.profile_accent_color))?String(input.accentColor??previous.profile_accent_color):"#5865f2";
  const theme=["purple","midnight","dark","blue"].includes(String(input.theme??previous.profile_theme))?String(input.theme??previous.profile_theme):"purple";
  const nameStyle=["plain","journal","prism","glow","gradient","neon","cartoon","pop","gelatine"].includes(String(input.nameStyle??previous.profile_name_style))?String(input.nameStyle??previous.profile_name_style):"prism";
  const badges=normalizeBadges(input.badges??previous.profile_badges),avatarDecoration=normalizeDecoration(input.avatarDecoration??previous.avatar_decoration),profileEffect=normalizeEffect(input.profileEffect??previous.profile_effect),profileFrame=normalizeFrame(input.profileFrame??previous.profile_frame),nameplateStyle=normalizeNameplate(input.nameplateStyle??previous.nameplate_style);
  if(CMD_ART_FRAMES[profileFrame]||CMD_ART_AVATARS[avatarDecoration]){const premium=await getPremiumState(auth),unlocks=premium.active?null:await getDiamondUnlocks(auth);if(!premium.active&&((CMD_ART_FRAMES[profileFrame]&&!unlocks.has("frame:"+profileFrame))||(CMD_ART_AVATARS[avatarDecoration]&&!unlocks.has("decoration:"+avatarDecoration))))throw new Error("Cette décoration nécessite Premium ou un achat avec des diamants.");}
  // Never accept profile-submitted roles. Only the guild owner may assign roles.
  const roleId=previous.profile_role_id||null;
  const r=await pool.query(`UPDATE cmd_native_members SET profile_display_name=$3,profile_avatar_data_url=COALESCE($4,profile_avatar_data_url),profile_banner_data_url=COALESCE($5,profile_banner_data_url),profile_bio=$6,profile_status=$7,profile_accent_color=$8,profile_theme=$9,profile_pronouns=$10,profile_name_style=$11,profile_role_id=$12,profile_badges=$13::jsonb,avatar_decoration=$14,profile_effect=$15,profile_frame=$16,nameplate_style=$17
    WHERE guild_id=$1 AND user_id=$2 RETURNING membership_role,profile_display_name,profile_avatar_data_url,profile_banner_data_url,profile_bio,profile_status,profile_accent_color,profile_theme,profile_pronouns,profile_name_style,profile_role_id,profile_badges,avatar_decoration,profile_effect,profile_frame,nameplate_style`,
    [guildId,String(auth.user.id),displayName,avatar,banner,bio,status,accent,theme,pronouns,nameStyle,roleId,JSON.stringify(badges),avatarDecoration,profileEffect,profileFrame,nameplateStyle]);
  return r.rows[0];
}
async function updateNativeServerIdentity(auth,input){
  const guildId=String(input.guildId||"");
  await requireNativeOwner(auth,guildId);
  const name=safeText(input.name,100);
  if(!name)throw new Error("Nom du serveur requis.");
  const description=safeText(input.description||"",1000);
  const image=input.iconDataUrl?safeImageData(input.iconDataUrl,2800000,"Icône"):null;
  const banner=input.bannerDataUrl?safeImageData(input.bannerDataUrl,2800000,"Bannière"):null;
  if(image&&/^data:image\/gif/i.test(image))await requireCmdBoosts(pool,guildId,2);
  const notifications=["all","mentions"].includes(String(input.defaultNotifications))?String(input.defaultNotifications):null;
  const isPublic=input.isPublic===undefined?null:Boolean(input.isPublic);
  const welcomeMessage=input.welcomeMessage===undefined?null:Boolean(input.welcomeMessage);
  const showBoostBar=input.showBoostBar===undefined?null:Boolean(input.showBoostBar);
  const r=await pool.query(
    "UPDATE cmd_native_guilds SET name=$2,server_description=$3,is_public=COALESCE($4::boolean,is_public),discovery_opt_in=CASE WHEN $4::boolean=FALSE THEN FALSE ELSE discovery_opt_in END,icon=COALESCE($5,icon),default_notifications=COALESCE($6::text,default_notifications),welcome_message=COALESCE($7::boolean,welcome_message),show_boost_bar=COALESCE($8::boolean,show_boost_bar),server_banner=COALESCE($9,server_banner),updated_at=NOW() WHERE id=$1 RETURNING id,name,icon,server_description,is_public,default_notifications,welcome_message,show_boost_bar,source_discord_id,server_banner",
    [guildId,name,description,isPublic,image,notifications,welcomeMessage,showBoostBar,banner]
  );
  if(!r.rows[0])throw new Error("Serveur CMD Sphere introuvable.");
  return {server:r.rows[0],synced:false};
}

async function updateNativeServerStyle(auth,input){
  const guildId=String(input.guildId||"");await requireNativeOwner(auth,guildId);
  const tag=safeText(input.serverTag,12).replace(/[\r\n]/g,"");
  const boosts=await cmdBoostCount(pool,guildId);
  if(tag&&!boosts.extras.tag)throw new Error("Active l’avantage Tag du serveur avec 3 boosts supplémentaires.");
  const packs={star:"★",viking:"🪓",heart:"💗",goat:"🐐",radioactive:"☢️"};
  const pack=Object.hasOwn(packs,String(input.badgePack||""))?String(input.badgePack):"star";
  if(pack!=="star"&&boosts.levelBoosts<2)throw new Error("Les packs de badges sont débloqués à partir de 2 boosts.");
  const icon=safeText(input.serverTagIcon,8)||packs[pack]||"✦";
  const style=["plain","prism","glow"].includes(String(input.serverTagStyle||""))?String(input.serverTagStyle):"prism";
  const r=await pool.query('UPDATE cmd_native_guilds SET server_tag=$2,server_tag_icon=$3,server_tag_style=$4,badge_pack=$5,updated_at=NOW() WHERE id=$1 RETURNING id,name,server_tag,server_tag_icon,server_tag_style,badge_pack',[guildId,tag||null,icon,style,pack]);
  if(!r.rows[0])throw new Error("Serveur CMD introuvable.");
  return r.rows[0];
}
async function updateNativeRoleStyle(auth,input){
  const guildId=String(input.guildId||"");await requireNativeAdmin(auth,guildId);
  const roleId=String(input.roleId||"");if(!roleId)throw new Error("Rôle requis.");
  const visualStyle=["solid","gradient","glow","prism"].includes(String(input.visualStyle||""))?String(input.visualStyle):"solid";
  const a=/^#[0-9A-Fa-f]{6}$/.test(String(input.gradientStart||""))?String(input.gradientStart):"#8b5cf6";
  const b=/^#[0-9A-Fa-f]{6}$/.test(String(input.gradientEnd||""))?String(input.gradientEnd):"#ec4899";
  const icon=safeText(input.roleIcon,8)||null;
  if(visualStyle!=="solid")await requireCmdExtraPerk(pool,guildId,"roleStyles");
  if(icon)await requireCmdBoosts(pool,guildId,5);
  const r=await pool.query('UPDATE cmd_native_roles SET visual_style=$3,gradient_start=$4,gradient_end=$5,role_icon=$6 WHERE guild_id=$1 AND (id::text=$2 OR source_role_id=$2) RETURNING id,name,visual_style,gradient_start,gradient_end,role_icon',[guildId,roleId,visualStyle,a,b,icon]);
  if(!r.rows[0])throw new Error("Rôle introuvable.");
  return r.rows[0];
}
async function discoverNativeGuilds(){
  // Invitation-only visibility: membership is required to see any server or its channels.
  // Public discovery is deliberately disabled until explicitly joined.
  return [];
}
async function joinNativeByCode(auth,code){
  return joinNativeInvite(pool,auth,code,{beforeJoin:guardNativeRaidAdmission});
}

async function backend(bot,kind,{guildId,channelId,before,limit,body}={}){
  const cfg=bots[bot];if(!cfg)throw new Error("Bot inconnu");
  let url=cfg.base;
  if(bot==="extinction"){
    if(kind==="guilds")url+="?op=guilds";
    else if(kind==="structure")url+="?op=structure&guildId="+encodeURIComponent(guildId);
    else if(kind==="messages"){url+="?op=messages&guildId="+encodeURIComponent(guildId)+"&channelId="+encodeURIComponent(channelId)+"&limit="+encodeURIComponent(limit||100);if(before)url+="&before="+encodeURIComponent(before)}
    else if(kind==="webhooks")url+="?op=webhooks&guildId="+encodeURIComponent(guildId);
    else if(kind==="extras")url+="?op=extras&guildId="+encodeURIComponent(guildId);
    else if(kind==="invite")url+="?op=invite";
  }else{
    if(kind==="guilds")url+="/guilds";
    else if(kind==="structure")url+="/structure?guildId="+encodeURIComponent(guildId);
    else if(kind==="messages"){url+="/messages?guildId="+encodeURIComponent(guildId)+"&channelId="+encodeURIComponent(channelId)+"&limit="+encodeURIComponent(limit||100);if(before)url+="&before="+encodeURIComponent(before)}
    else if(kind==="webhooks")url+="/webhooks?guildId="+encodeURIComponent(guildId);
    else if(kind==="extras")url+="/extras?guildId="+encodeURIComponent(guildId);
    else if(kind==="invite")url+="/invite";
    else if(kind==="action")url+="/action";
  }
  let lastError=null;
  for(let attempt=0;attempt<4;attempt++){
    const method=kind==="action"?"POST":"GET";
    const res=await fetch(url,{method,headers:{"x-cmd-mcp-secret":backendSecret,"content-type":"application/json"},body:kind==="action"?JSON.stringify(body||{}):undefined,signal:AbortSignal.timeout(kind==="messages"?30000:20000),cache:"no-store"});
    const data=await res.json().catch(()=>({error:"Réponse backend invalide"}));
    if(res.ok)return data;
    const msg=String(data.error||("HTTP "+res.status));lastError=new Error(cfg.label+" : "+msg);
    const retryable=res.status===429||res.status>=500||/rate limit|too many requests|temporaire/i.test(msg);
    if(!retryable||attempt===3)throw lastError;
    await new Promise(r=>setTimeout(r,Math.min(7000,900*(attempt+1))));
  }
  throw lastError||new Error(cfg.label+" indisponible");
}
async function installedEverywhere(auth){
  const allowed=new Set(auth.guildIds.map(String));
  const entries=await Promise.all(Object.keys(bots).map(async bot=>{
    try{return [bot,await backend(bot,"guilds")]}catch(e){return [bot,{error:e.message}]}
  }));
  const map=new Map(),errors=[];
  for(const [bot,value] of entries){
    if(!Array.isArray(value)){errors.push({bot,error:value.error||"indisponible"});continue}
    for(const g of value){
      const id=String(g.id);if(!allowed.has(id))continue;
      const row=map.get(id)||{id,name:g.name||id,icon:g.icon||null,memberCount:g.memberCount??null,availableBots:[]};
      row.name=g.name||row.name;row.icon=g.icon||row.icon;if(g.memberCount!=null)row.memberCount=g.memberCount;
      row.availableBots.push({id:bot,name:bots[bot].label});map.set(id,row);
    }
  }
  return {guilds:[...map.values()].sort((a,b)=>a.name.localeCompare(b.name,"fr")),errors};
}
async function resolveBot(auth,guildId,preferred){
  requireGuild(auth,guildId);
  if(preferred){
    const rows=await backend(preferred,"guilds");
    if(!rows.some(g=>String(g.id)===String(guildId)))throw new Error(bots[preferred].label+" n'est pas installé sur ce Discord.");
    return preferred;
  }
  const all=await installedEverywhere(auth);const g=all.guilds.find(x=>String(x.id)===String(guildId));
  if(!g)throw new Error("Aucun des trois bots CMD n'est installé sur ce Discord.");
  return g.availableBots[0].id;
}



function genericBotInviteUrl(clientId,permissions="0"){
  const id=String(clientId||"").trim();
  if(!/^\d{15,22}$/.test(id))throw new Error("Application / Client ID Discord invalide.");
  const p=/^\d{1,20}$/.test(String(permissions||"0"))?String(permissions):"0";
  const q=new URLSearchParams({client_id:id,permissions:p,integration_type:"0",scope:"bot applications.commands"});
  return "https://discord.com/oauth2/authorize?"+q.toString();
}
async function knownBotInvites(){
  const out=[],errors=[];
  for(const id of Object.keys(bots)){
    try{const r=await backend(id,"invite");if(r?.url)out.push({id,name:bots[id].label,clientId:String(r.clientId||""),url:String(r.url)})}
    catch(e){errors.push({id,name:bots[id].label,error:e.message})}
  }
  return {bots:out,errors};
}
async function dashboardBots(auth,guildId=""){
  const allowed=new Set(auth.guildIds.map(String)),targets=guildId?[String(guildId)]:[...allowed];
  if(guildId)requireGuild(auth,guildId);
  const installed=await installedEverywhere(auth),guildMap=new Map((installed.guilds||[]).map(g=>[String(g.id),g]));
  const results=[],errors=[];
  for(const gid of targets){
    const meta=authGuildMeta(auth,gid),g=guildMap.get(gid);
    if(!g){results.push({guildId:gid,guildName:meta.name,bots:[],integrations:[],availableBots:[]});continue}
    const mergedBots=new Map(),mergedIntegrations=new Map(),used=[];
    for(const via of g.availableBots||[]){
      try{
        const ex=await backend(via.id,"extras",{guildId:gid});used.push(via.id);
        for(const b of ex.bots||[]){
          const id=String(b.id||"");if(!id)continue;
          const prev=mergedBots.get(id)||{};
          mergedBots.set(id,{...prev,...b,id,seenVia:[...new Set([...(prev.seenVia||[]),via.id])],inviteUrl:genericBotInviteUrl(id)});
        }
        for(const it of ex.integrations||[]){
          const key=String(it.id||it.application?.id||it.user?.id||crypto.randomUUID()),prev=mergedIntegrations.get(key)||{};
          mergedIntegrations.set(key,{...prev,...it,id:String(it.id||key),seenVia:[...new Set([...(prev.seenVia||[]),via.id])]});
        }
      }catch(e){errors.push({guildId:gid,guildName:g.name,bot:via.id,error:e.message})}
    }
    results.push({guildId:gid,guildName:g.name||meta.name,guildIcon:g.icon||meta.icon||null,bots:[...mergedBots.values()].sort((a,b)=>String(a.username||a.name||"").localeCompare(String(b.username||b.name||""),"fr")),integrations:[...mergedIntegrations.values()],availableBots:g.availableBots||[],seenVia:used});
  }
  return {guilds:results,totalBots:results.reduce((n,g)=>n+g.bots.length,0),totalIntegrations:results.reduce((n,g)=>n+g.integrations.length,0),errors};
}

async function dashboardSendMessage(auth,raw){
  const guildId=String(raw.guildId||"");requireGuild(auth,guildId);
  const all=await installedEverywhere(auth);
  const guild=all.guilds.find(g=>String(g.id)===guildId);
  if(!guild)throw new Error("Aucun bot CMD n'est installé sur ce Discord.");
  const available=(guild.availableBots||[]).map(x=>x.id);
  const order=[...new Set([raw.bot,...available].filter(Boolean))];
  const errors=[];
  for(const bot of order){
    try{
      const rows=await backend(bot,"guilds");
      if(!Array.isArray(rows)||!rows.some(g=>String(g.id)===guildId))continue;
      const out=await backend(bot,"action",{body:{...raw,bot:undefined}});
      return {bot,botName:bots[bot].label,...out};
    }catch(e){
      errors.push({bot,botName:bots[bot]?.label||bot,error:String(e.message||e)});
    }
  }
  const detail=errors.map(x=>x.botName+" : "+x.error).join(" · ");
  throw new Error("Impossible d'envoyer dans ce salon avec les bots CMD disponibles. "+(detail||"Vérifie Voir le salon + Envoyer des messages pour au moins un bot."));
}

async function dashboardWebhooks(auth,guildId,preferred){
  requireGuild(auth,guildId);
  const all=await installedEverywhere(auth);
  const guild=all.guilds.find(g=>String(g.id)===String(guildId));
  if(!guild)throw new Error("Aucun bot CMD n'est installé sur ce Discord.");
  const available=(guild.availableBots||[]).map(x=>x.id);
  const order=[...new Set([preferred,...available].filter(Boolean))];
  const merged=new Map(),errors=[];let structure=null,used=[];
  for(const bot of order){
    try{
      const [wh,st]=await Promise.all([backend(bot,"webhooks",{guildId}),structure?Promise.resolve(null):backend(bot,"structure",{guildId}).catch(()=>null)]);
      if(st&&!structure)structure=st;
      used.push(bot);
      for(const w of wh.webhooks||[]){
        const id=String(w.id||'');if(!id)continue;
        const prev=merged.get(id)||{};
        merged.set(id,{...prev,...w,id,seenVia:[...new Set([...(prev.seenVia||[]),bot])]});
      }
    }catch(e){errors.push({bot,botName:bots[bot]?.label||bot,error:e.message})}
  }
  if(!used.length)throw new Error(errors.map(x=>x.botName+": "+x.error).join(" · ")||"Webhooks inaccessibles.");
  if(!structure){
    for(const bot of used){try{structure=await backend(bot,"structure",{guildId});break}catch{}}
  }
  const channelMap=new Map((structure?.channels||[]).map(c=>[String(c.id),c.name]));
  const linkedDiscordId=String(auth.user?.discordId||auth.user?.id||'');
  const discordUserId=/^\d{15,22}$/.test(linkedDiscordId)?linkedDiscordId:null;
  const webhooks=[...merged.values()].map(w=>({
    id:String(w.id||''),guildId:String(w.guildId||guildId),channelId:w.channelId?String(w.channelId):null,
    channelName:channelMap.get(String(w.channelId||''))||null,name:String(w.name||'Webhook'),avatar:w.avatar||null,
    type:Number(w.type||1),applicationId:w.applicationId?String(w.applicationId):null,
    creator:w.creator?{id:String(w.creator.id||''),username:String(w.creator.username||'Service lié'),avatar:w.creator.avatar||null}:null,
    mine:Boolean(discordUserId&&w.creator?.id&&String(w.creator.id)===discordUserId),seenVia:w.seenVia||[]
  })).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  return {guildId:String(guildId),guildName:structure?.name||guild.name||String(guildId),guildIcon:guild.icon||null,bot:used[0],botName:used.map(b=>bots[b]?.label||b).join(' + '),botsUsed:used,webhooks,errors};
}
async function importNativeIntegrations(auth,nativeGuildId){
  await requireNativeAdmin(auth,nativeGuildId);
  const detail=await nativeGuildDetail(auth,nativeGuildId),sourceId=String(detail.guild.source_discord_id||"");
  requireGuild(auth,sourceId);
  const [botData,webhookData]=await Promise.all([dashboardBots(auth,sourceId),dashboardWebhooks(auth,sourceId)]);
  const old=await pool.query('SELECT snapshot FROM cmd_discord_mirror_guilds WHERE user_id=$1 AND guild_id=$2 LIMIT 1',[String(auth.user.id),sourceId]);
  const previous=old.rows[0]?.snapshot||{},guild=botData.guilds.find(g=>String(g.guildId)===sourceId)||{};
  const channelIds=new Map(detail.channels.map(c=>[String(c.source_channel_id||c.id),String(c.id)]));
  const mapped=webhookData.webhooks.map(w=>({...w,nativeChannelId:channelIds.get(String(w.channelId))||null}));
  // Only replace a successfully read catalog. Keep previous entries when a source is unavailable.
  const merge=(before,after)=>[...new Map([...(before||[]),...(after||[])].map(x=>[String(x.id),x])).values()];
  const snapshot={...previous,bots:merge(previous.bots,guild.bots),integrations:merge(previous.integrations,guild.integrations),webhooks:merge(previous.webhooks,mapped)};
  await mirrorStoreGuild(auth,sourceId,webhookData.bot,snapshot);
  return {ok:true,bots:(guild.bots||[]).length,webhooks:mapped.length,unmapped:mapped.filter(w=>!w.nativeChannelId).length,errors:[...(botData.errors||[]),...(webhookData.errors||[])]};
}

async function dashboardAllWebhooks(auth){
  const all=await installedEverywhere(auth),guilds=all.guilds||[],out=[],errors=[...(all.errors||[])];
  let index=0;
  async function worker(){
    while(index<guilds.length){
      const g=guilds[index++];try{
        const d=await dashboardWebhooks(auth,g.id);
        out.push({...d,guildName:g.name||d.guildName,guildIcon:g.icon||d.guildIcon||null});
        for(const e of d.errors||[])errors.push({guildId:g.id,guildName:g.name,...e});
      }catch(e){errors.push({guildId:g.id,guildName:g.name,error:e.message})}
    }
  }
  await Promise.all(Array.from({length:Math.min(4,guilds.length||1)},()=>worker()));
  out.sort((a,b)=>String(a.guildName||'').localeCompare(String(b.guildName||''),'fr'));
  return {guilds:out,total:out.reduce((n,g)=>n+(g.webhooks||[]).length,0),mine:out.reduce((n,g)=>n+(g.webhooks||[]).filter(w=>w.mine).length,0),errors};
}


const mirrorRunning=new Set();
function mirrorAuthSnapshot(auth){
  return {user:{id:String(auth.user.id),name:String(auth.user.name||''),displayName:String(auth.user.displayName||''),avatar:auth.user.avatar||null,banner:auth.user.banner||null,accentColor:auth.user.accentColor??null,discordId:auth.user.discordId||null},
    guildIds:(auth.guildIds||[]).map(String),guilds:Array.isArray(auth.guilds)?auth.guilds:[]};
}
async function mirrorIdentityProfile(auth){
  const userId=String(auth.user.id);
  let identity=null;
  try{
    const r=await pool.query("SELECT provider_user_id,profile,guilds FROM cmd_account_identities WHERE account_id=$1 AND provider='discord' LIMIT 1",[userId]);
    identity=r.rows[0]||null;
  }catch{}
  const profile={...auth.user,discordProfile:identity?.profile||null};
  await pool.query(`INSERT INTO cmd_discord_mirror_profile(user_id,discord_user_id,profile,guilds,synced_at)
    VALUES($1,$2,$3::jsonb,$4::jsonb,NOW())
    ON CONFLICT(user_id) DO UPDATE SET discord_user_id=EXCLUDED.discord_user_id,profile=EXCLUDED.profile,guilds=EXCLUDED.guilds,synced_at=NOW()`,
    [userId,String(identity?.provider_user_id||auth.user.discordId||''),JSON.stringify(profile),JSON.stringify(identity?.guilds||auth.guilds||[])]);
  const dp=identity?.profile||{};
  const accent=dp.accentColor!=null?("#"+Number(dp.accentColor).toString(16).padStart(6,"0")):null;
  await pool.query(`INSERT INTO cmd_global_profiles(user_id,display_name,avatar_data_url,banner_data_url,accent_color)
    VALUES($1,$2,$3,$4,$5)
    ON CONFLICT(user_id) DO UPDATE SET display_name=COALESCE(EXCLUDED.display_name,cmd_global_profiles.display_name),
      avatar_data_url=COALESCE(EXCLUDED.avatar_data_url,cmd_global_profiles.avatar_data_url),
      banner_data_url=COALESCE(EXCLUDED.banner_data_url,cmd_global_profiles.banner_data_url),
      accent_color=COALESCE(EXCLUDED.accent_color,cmd_global_profiles.accent_color),updated_at=NOW()`,
    [userId,safeText(dp.displayName||auth.user.displayName||auth.user.name,80)||null,dp.avatar||auth.user.avatar||null,dp.banner||auth.user.banner||null,accent]);
}
async function mirrorStoreGuild(auth,guildId,bot,snapshot){
  const previous=await pool.query('SELECT snapshot FROM cmd_discord_mirror_guilds WHERE user_id=$1 AND guild_id=$2 LIMIT 1',[String(auth.user.id),String(guildId)]);
  const old=previous.rows[0]?.snapshot||{};
  const merge=(a,b)=>[...new Map([...(a||[]),...(b||[])].map(x=>[String(x.id),x])).values()];
  snapshot={...old,...snapshot,extras:{...(old.extras||{}),...(snapshot.extras||{}),bots:merge(old.extras?.bots,snapshot.extras?.bots),integrations:merge(old.extras?.integrations,snapshot.extras?.integrations)},webhooks:merge(old.webhooks,snapshot.webhooks)};
  await pool.query(`INSERT INTO cmd_discord_mirror_guilds(user_id,guild_id,bot,snapshot,synced_at)
    VALUES($1,$2,$3,$4::jsonb,NOW())
    ON CONFLICT(user_id,guild_id) DO UPDATE SET bot=EXCLUDED.bot,snapshot=EXCLUDED.snapshot,synced_at=NOW()`,
    [String(auth.user.id),String(guildId),bot||null,JSON.stringify(snapshot||{})]);
}
// Bounded, deduplicated Discord media cache. Never fetch arbitrary embed URLs.
async function mirrorCacheAttachment(a){
  const u=new URL(String(a.url||""));
  if(u.protocol!=="https:"||!["cdn.discordapp.com","media.discordapp.net"].includes(u.hostname)||!u.pathname.startsWith("/attachments/")||u.username||u.password||u.port)return;
  const key=u.pathname;
  const old=await pool.query("SELECT mime,bytes FROM cmd_discord_media_cache WHERE media_key=$1",[key]);
  if(old.rows[0])return "data:"+old.rows[0].mime+";base64,"+old.rows[0].bytes.toString("base64");
  const max=2*1024*1024;
  if(Number(a.size)>max)return;
  const response=await fetch(u,{redirect:"error",signal:AbortSignal.timeout(8000)});
  if(!response.ok||Number(response.headers.get("content-length"))>max)return;
  const mime=(response.headers.get("content-type")||"").split(";")[0].toLowerCase();
  if(!["image/png","image/jpeg","image/webp","image/gif","audio/webm","audio/mpeg","audio/mp4","video/mp4","video/webm","video/quicktime","application/pdf","text/plain"].includes(mime))return;
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)return;chunks.push(Buffer.from(value));}}finally{await reader.cancel().catch(()=>{});}
  const bytes=Buffer.concat(chunks);
  const client=await pool.connect();
  try{await client.query("BEGIN");await client.query("SELECT pg_advisory_xact_lock(71503921)");
    const used=await client.query("SELECT COALESCE(SUM(octet_length(bytes)),0) AS total FROM cmd_discord_media_cache");
    if(Number(used.rows[0].total)+size>100*1024*1024){await client.query("ROLLBACK");return;}
    await client.query("INSERT INTO cmd_discord_media_cache(media_key,mime,bytes) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",[key,mime,bytes]);await client.query("COMMIT");
  }catch(e){await client.query("ROLLBACK").catch(()=>{});throw e;}finally{client.release();}
  return "data:"+mime+";base64,"+bytes.toString("base64");
}
async function mirrorCachePage(messages){
  {await pool.query("CREATE TABLE IF NOT EXISTS cmd_discord_media_cache(media_key text PRIMARY KEY,mime text NOT NULL,bytes bytea NOT NULL)");
    for(const m of messages)for(const a of (m.attachments||[]))try{await mirrorCacheAttachment(a)}catch{}
  }
}
async function mirrorHydrateMedia(messages){
  let budget=8*1024*1024;
  for(const m of messages||[])for(const a of m.attachments||[]){
    if(budget<=0) return messages;
    try{
      const u=new URL(String(a.url||""));
      if(u.protocol!=="https:"||!["cdn.discordapp.com","media.discordapp.net"].includes(u.hostname)||!u.pathname.startsWith("/attachments/"))continue;
      const r=await pool.query("SELECT mime,bytes FROM cmd_discord_media_cache WHERE media_key=$1 AND octet_length(bytes)<=$2",[u.pathname,budget]);
      if(r.rows[0]){const {mime,bytes}=r.rows[0];budget-=bytes.length;a.originalUrl=a.url;a.url="data:"+mime+";base64,"+bytes.toString("base64");}
    }catch{}
  }
  return messages;
}
async function mirrorStoreMessagePage(auth,guildId,channelId,messages){
  if(!messages?.length)return 0;
  await mirrorCachePage(messages).catch(e=>console.warn('Mirror media cache:',e.message));
  const vals=[],args=[];let n=1;
  for(const m of messages){
    vals.push(`($${n++},$${n++},$${n++},$${n++},$${n++},$${n++}::jsonb,NOW())`);
    args.push(String(auth.user.id),String(guildId),String(channelId),String(m.id),m.timestamp||null,JSON.stringify(m));
  }
  await pool.query(`INSERT INTO cmd_discord_mirror_messages(user_id,guild_id,channel_id,message_id,message_timestamp,data,synced_at)
    VALUES ${vals.join(",")}
    ON CONFLICT(user_id,message_id) DO UPDATE SET guild_id=EXCLUDED.guild_id,channel_id=EXCLUDED.channel_id,message_timestamp=EXCLUDED.message_timestamp,
      data=CASE WHEN
        COALESCE(EXCLUDED.data->>'content','')=''
        AND COALESCE(EXCLUDED.data->'attachments','[]'::jsonb)='[]'::jsonb
        AND COALESCE(EXCLUDED.data->'embeds','[]'::jsonb)='[]'::jsonb
        AND COALESCE(EXCLUDED.data->'stickers','[]'::jsonb)='[]'::jsonb
        AND COALESCE(EXCLUDED.data->'components','[]'::jsonb)='[]'::jsonb
        AND COALESCE(EXCLUDED.data->'poll','null'::jsonb)='null'::jsonb
        AND (
          COALESCE(cmd_discord_mirror_messages.data->>'content','')<>''
          OR COALESCE(cmd_discord_mirror_messages.data->'attachments','[]'::jsonb)<>'[]'::jsonb
          OR COALESCE(cmd_discord_mirror_messages.data->'embeds','[]'::jsonb)<>'[]'::jsonb
          OR COALESCE(cmd_discord_mirror_messages.data->'stickers','[]'::jsonb)<>'[]'::jsonb
          OR COALESCE(cmd_discord_mirror_messages.data->'components','[]'::jsonb)<>'[]'::jsonb
          OR COALESCE(cmd_discord_mirror_messages.data->'poll','null'::jsonb)<>'null'::jsonb
        )
        THEN cmd_discord_mirror_messages.data ELSE EXCLUDED.data END,synced_at=NOW()`,args);
  return messages.length;
}
async function mirrorJobUpdate(id,patch){
  const fields=[],args=[];let n=1;
  for(const [k,v] of Object.entries(patch)){
    if(!["status","progress","summary","error","completed_at"].includes(k))continue;
    fields.push(k+"="+(k==="progress"?"COALESCE(progress,'{}'::jsonb)||":"")+"$"+(n++)+(["progress","summary"].includes(k)?"::jsonb":""));
    args.push(["progress","summary"].includes(k)?JSON.stringify(v):v);
  }
  if(!fields.length)return;
  fields.push("updated_at=NOW()");args.push(String(id));
  await pool.query("UPDATE cmd_discord_mirror_jobs SET "+fields.join(",")+" WHERE id=$"+n,args);
}
async function runMirrorJob(jobId,auth){
  if(mirrorRunning.has(jobId))return;mirrorRunning.add(jobId);
  const summary={guilds:0,fullGuilds:0,shellGuilds:0,channels:0,messages:0,bots:0,integrations:0,webhooks:0,errors:[]};
  try{
  const savedJob=await pool.query("SELECT progress FROM cmd_discord_mirror_jobs WHERE id=$1",[jobId]);
  const cleanChannels={...(savedJob.rows[0]?.progress?.cleanChannels||{})};
  const resumePages={...(savedJob.rows[0]?.progress?.resumePages||{})};
    await mirrorJobUpdate(jobId,{status:"running",progress:{stage:"profile",label:"Synchronisation du profil lié"}});
    await mirrorIdentityProfile(auth);
    const managed=await allManagedGuilds(auth),guilds=managed.guilds||[];summary.guilds=guilds.length;
    for(let gi=0;gi<guilds.length;gi++){
      const g=guilds[gi],gid=String(g.id);
      await mirrorJobUpdate(jobId,{progress:{stage:"guild",guildIndex:gi+1,guildCount:guilds.length,guildId:gid,guildName:g.name,messages:summary.messages,label:"Récupération de "+g.name}});
      if(!g.installed||!(g.availableBots||[]).length){
        summary.shellGuilds++;
        await mirrorStoreGuild(auth,gid,null,{meta:g,coverage:{full:false,reason:"Aucun bot CMD installé sur ce Discord"}});
        try{await restoreNativeMirrorSnapshot(auth,gid,{meta:g})}
        catch(e){summary.errors.push({guildId:gid,guildName:g.name,error:"Restauration CMD : "+e.message})}
        continue;
      }
      const bot=g.availableBots[0].id;
      try{
        const candidates=[...new Set([bot,...(g.availableBots||[]).map(x=>x.id)])];
        async function readAvailable(kind){
          let last;
          for(const candidate of candidates){
            try{
              const result=await backend(candidate,kind,{guildId:gid});
              if(result.error)throw Error(result.error);
              if(kind==="extras"&&Object.keys(result.errors||{}).length){last=result;continue}
              return result;
            }catch(e){if(!last)last={error:e.message}}
          }
          if(last&&!last.error)return last;
          throw Error(last?.error||"Aucun bot autorisé");
        }
        const [structure,extras,webhooks]=await Promise.all([
          readAvailable("structure"),
          readAvailable("extras").catch(e=>({errors:{extras:e.message},threads:[],bots:[],integrations:[]})),
          dashboardWebhooks(auth,gid,bot).catch(e=>({webhooks:[],errors:[{error:e.message}]}))
        ]);
        for(const error of webhooks.errors||[])summary.errors.push({guildId:gid,guildName:g.name,error:error.error||"Webhooks inaccessibles"});
        for(const error of Object.values(extras.errors||{}))summary.errors.push({guildId:gid,guildName:g.name,error:String(error)});
        const snapshot={meta:g,structure,extras,webhooks:webhooks.webhooks||[],coverage:{full:true,bot,botName:bots[bot].label,syncedAt:new Date().toISOString()}};
        await mirrorStoreGuild(auth,gid,bot,snapshot);
        try{await restoreNativeMirrorSnapshot(auth,gid,snapshot)}
        catch(e){summary.errors.push({guildId:gid,guildName:g.name,error:"Restauration CMD : "+e.message})}
        summary.fullGuilds++;summary.bots+=(extras.bots||[]).length;summary.integrations+=(extras.integrations||[]).length;summary.webhooks+=(webhooks.webhooks||[]).length;
        const channelMap=new Map();
        for(const ch of structure.channels||[]){
          const t=String(ch.type||"").toLowerCase();
          if(["text","announcement","thread","public_thread","private_thread","announcement_thread","publicthread","privatethread","announcementthread","0","5","10","11","12"].includes(t))channelMap.set(String(ch.id),ch);
        }
        for(const th of extras.threads||[])channelMap.set(String(th.id),th);
        const channels=[...channelMap.values()];summary.channels+=channels.length;
        for(let ci=0;ci<channels.length;ci++){
          const ch=channels[ci];let before="",lastBefore=null,pages=0,contentWarning=false;
          // Skip historical pages after a completed scan; inaccessible content is reported separately.
          const checkpoint=await pool.query("SELECT progress FROM cmd_discord_mirror_jobs WHERE user_id=$1 AND status='complete' AND id<>$2 AND progress->'cleanChannels' ? $3 ORDER BY completed_at DESC LIMIT 1",[String(auth.user.id),jobId,String(ch.id)]);
          const prior=checkpoint.rows[0]?.progress?.cleanChannels?.[String(ch.id)];
          const cutoff=typeof prior==="string"&&/^\d{15,22}$/.test(prior)?BigInt(prior):null;
          let newest=null,finished=false;
          if(cleanChannels[String(ch.id)])continue;
          const resume=resumePages[String(ch.id)];
          if(resume&&/^\d{15,22}$/.test(String(resume.before))){before=String(resume.before);lastBefore=before;newest=resume.newest||null;contentWarning=Boolean(resume.contentWarning);}
          while(true){
            const params={guildId:gid,channelId:String(ch.id),before,limit:100};
            const readable=m=>Boolean(String(m.content||"").trim()||[m.attachments,m.embeds,m.stickers,m.components].some(a=>a?.length)||m.poll);
            const missing=m=>Number(m.type||0)===0&&!readable(m);
            let d=await backend(bot,"messages",params).catch(e=>({error:e.message,messages:[],hasMore:false}));
            for(const candidate of g.availableBots||[]){
              if(candidate.id===bot)continue;
              if(!d.error&&(d.messages||[]).length&&!(d.messages||[]).some(missing))break;
              try{
                const alt=await backend(candidate.id,"messages",params);
                if(alt.error)continue;
                if(d.error||!(d.messages||[]).length){d=alt;continue}
                const byId=new Map((alt.messages||[]).map(m=>[String(m.id),m]));
                d={...d,messages:(d.messages||[]).map(m=>missing(m)&&readable(byId.get(String(m.id))||{})?{...m,...byId.get(String(m.id))}:m)};
              }catch{}
            }
            if(d.error){summary.errors.push({guildId:gid,channelId:String(ch.id),error:d.error});break}
            if(!contentWarning&&(d.messages||[]).some(m=>Number(m.type||0)===0&&!String(m.content||"").trim()&&![m.attachments,m.embeds,m.stickers,m.components].some(a=>a?.length)&&!m.poll)){
              contentWarning=true;summary.errors.push({guildId:gid,guildName:g.name,channelId:String(ch.id),error:"Certains messages sont fournis sans contenu par Discord ; vérifier les autorisations du bot."});
            }
            for(const m of d.messages||[]){if(/^\d{15,22}$/.test(String(m.id))&&(!newest||BigInt(m.id)>BigInt(newest)))newest=String(m.id)}
            summary.messages+=await mirrorStoreMessagePage(auth,gid,String(ch.id),d.messages||[]);
            if(cutoff&&(d.messages||[]).some(m=>/^\d{15,22}$/.test(String(m.id))&&BigInt(m.id)<=cutoff)){finished=true;break}
            pages++;
            await mirrorJobUpdate(jobId,{progress:{stage:"messages",guildIndex:gi+1,guildCount:guilds.length,guildId:gid,guildName:g.name,channelIndex:ci+1,channelCount:channels.length,channelName:ch.name||ch.id,messages:summary.messages,label:"Archivage des messages"}});
            const next=String(d.nextBefore||"");if(!d.hasMore){finished=true;break}if(!next||next===lastBefore)break;lastBefore=next;before=next;
            resumePages[String(ch.id)]={before,newest,contentWarning};
            await pool.query("UPDATE cmd_discord_mirror_jobs SET progress=progress||$2::jsonb WHERE id=$1",[jobId,JSON.stringify({cleanChannels,resumePages})]);
            await new Promise(r=>setTimeout(r,80));
          }
          if(finished&&(newest||prior))cleanChannels[String(ch.id)]=newest||prior;
          delete resumePages[String(ch.id)];
          await pool.query("UPDATE cmd_discord_mirror_jobs SET progress=progress||$2::jsonb WHERE id=$1",[jobId,JSON.stringify({cleanChannels,resumePages})]);
        }
      }catch(e){
        summary.errors.push({guildId:gid,guildName:g.name,error:e.message});
        await mirrorStoreGuild(auth,gid,bot,{meta:g,coverage:{full:false,bot,error:e.message}});
      }
    }
    await mirrorJobUpdate(jobId,{status:"complete",progress:{stage:"complete",label:"Sauvegarde des serveurs liés terminée",messages:summary.messages,cleanChannels},summary,completed_at:new Date()});
  }catch(e){
    summary.errors.push({error:e.message});
    await mirrorJobUpdate(jobId,{status:"failed",progress:{stage:"failed",label:"Échec de la sauvegarde"},summary,error:e.message,completed_at:new Date()}).catch(()=>{});
  }finally{mirrorRunning.delete(jobId)}
}
async function startMirrorJob(auth){
  const userId=String(auth.user.id);
  const existing=await pool.query("SELECT * FROM cmd_discord_mirror_jobs WHERE user_id=$1 AND status IN ('queued','running') ORDER BY started_at DESC LIMIT 1",[userId]);
  if(existing.rows[0]){
    const j=existing.rows[0];if(!mirrorRunning.has(String(j.id)))setTimeout(()=>runMirrorJob(String(j.id),j.auth_snapshot||mirrorAuthSnapshot(auth)),20);
    return {jobId:String(j.id),status:j.status,reused:true};
  }
  const id=crypto.randomUUID(),snap=mirrorAuthSnapshot(auth);
  await pool.query("INSERT INTO cmd_discord_mirror_jobs(id,user_id,auth_snapshot,status,progress) VALUES($1,$2,$3::jsonb,'queued',$4::jsonb)",[id,userId,JSON.stringify(snap),JSON.stringify({stage:"queued",label:"Préparation de la sauvegarde Discord"})]);
  setTimeout(()=>runMirrorJob(id,snap),20);
  return {jobId:id,status:"queued",reused:false};
}
async function mirrorStatus(auth,jobId){
  const userId=String(auth.user.id);
  const args=[userId],where=["user_id=$1"];if(jobId){args.push(String(jobId));where.push("id=$2")}
  const r=await pool.query("SELECT id,status,progress,summary,error,started_at,updated_at,completed_at FROM cmd_discord_mirror_jobs WHERE "+where.join(" AND ")+" ORDER BY started_at DESC LIMIT 1",args);
  const counts=await pool.query(`SELECT
    (SELECT COUNT(*)::int FROM cmd_discord_mirror_guilds WHERE user_id=$1) guilds,
    (SELECT COUNT(*)::bigint FROM cmd_discord_mirror_messages WHERE user_id=$1) messages,
    (SELECT MAX(synced_at) FROM cmd_discord_mirror_guilds WHERE user_id=$1) last_sync`,[userId]);
  return {job:r.rows[0]||null,mirror:counts.rows[0]||{guilds:0,messages:0,last_sync:null}};
}
async function resumeMirrorJobs(){
  const r=await pool.query("SELECT id,auth_snapshot FROM cmd_discord_mirror_jobs WHERE status IN ('queued','running') ORDER BY started_at ASC LIMIT 5");
  for(const row of r.rows)setTimeout(()=>runMirrorJob(String(row.id),row.auth_snapshot),100);
}

async function actionTool(auth,args,action){
  requireScope(auth,writeScope);requireGuild(auth,args.guildId);
  const bot=await resolveBot(auth,args.guildId,args.bot);
  const data=await backend(bot,"action",{body:{...args,action}});
  return ok(bots[bot].label+" a exécuté "+action+".",{bot,botName:bots[bot].label,...data});
}

const botEnum=z.enum(["dayz","ark","extinction"]);
const guildId=z.string().regex(/^\d{15,22}$/);
const discordId=z.string().regex(/^\d{15,22}$/);
const channelType=z.enum(["text","voice","category","announcement","forum"]);
const permissionName=z.string().min(1).max(80);

function createCmdServer(auth){
  const server=new McpServer({name:"cmd-sphere",version:"2.0.0"});

  server.registerTool("discord_profile",{
    title:"Profil Discord connecté",
    description:"Affiche le compte Discord autorisé pour cette connexion CMD.",
    inputSchema:{},
    securitySchemes:readSecurity,
    annotations:{readOnlyHint:true,destructiveHint:false},
    _meta:{"openai/profile":true}
  },async()=>{try{requireScope(auth,readScope);return ok("Compte externe connecté.",{id:auth.user.id,name:auth.user.name,authorizedGuilds:auth.guildIds.length})}catch(e){return failResult(e)}});

  server.registerTool("list_discord_servers",{
    title:"Lister mes CMD Sphere",
    description:"Liste uniquement les serveurs Discord que le compte connecté peut gérer et auxquels DAYZ GATE, BOT ARK ou EXTINCTION ++ RSS ont accès.",
    inputSchema:{},
    securitySchemes:readSecurity,
    annotations:{readOnlyHint:true,destructiveHint:false}
  },async()=>{try{requireScope(auth,readScope);const data=await installedEverywhere(auth);return ok("Discord autorisés et accessibles par les bots CMD.",data)}catch(e){return failResult(e)}});

  server.registerTool("get_discord_structure",{
    title:"Voir catégories, salons et rôles",
    description:"Retourne les catégories, salons, rôles, positions et permissions d'un serveur autorisé. À utiliser avant toute modification.",
    inputSchema:{guildId,bot:botEnum.optional()},
    securitySchemes:readSecurity,
    annotations:{readOnlyHint:true,destructiveHint:false}
  },async({guildId,bot})=>{try{requireScope(auth,readScope);requireGuild(auth,guildId);const chosen=await resolveBot(auth,guildId,bot);const data=await backend(chosen,"structure",{guildId});return ok("Structure Discord chargée via "+bots[chosen].label+".",{bot:chosen,botName:bots[chosen].label,...data})}catch(e){return failResult(e)}});

  server.registerTool("create_discord_category",{
    title:"Créer une catégorie Discord",
    description:"Crée une catégorie sur un Discord autorisé via un bot CMD installé.",
    inputSchema:{guildId,bot:botEnum.optional(),name:z.string().min(1).max(100),position:z.number().int().min(0).optional()},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:false}
  },async args=>{try{return await actionTool(auth,args,"create_category")}catch(e){return failResult(e)}});

  server.registerTool("create_discord_channel",{
    title:"Créer un salon Discord",
    description:"Crée un salon texte, vocal, annonce, forum ou catégorie. parentId place le salon dans une catégorie.",
    inputSchema:{guildId,bot:botEnum.optional(),name:z.string().min(1).max(100),type:channelType.default("text"),parentId:discordId.optional(),topic:z.string().max(1024).optional(),position:z.number().int().min(0).optional()},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:false}
  },async args=>{try{return await actionTool(auth,args,"create_channel")}catch(e){return failResult(e)}});

  server.registerTool("update_discord_channel",{
    title:"Modifier un salon Discord",
    description:"Renomme ou déplace un salon autorisé, change son sujet ou sa position.",
    inputSchema:{guildId,bot:botEnum.optional(),channelId:discordId,name:z.string().min(1).max(100).optional(),parentId:z.union([discordId,z.literal("")]).optional(),topic:z.string().max(1024).optional(),position:z.number().int().min(0).optional()},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:false}
  },async args=>{try{return await actionTool(auth,args,"update_channel")}catch(e){return failResult(e)}});

  server.registerTool("delete_discord_channel",{
    title:"Supprimer un salon ou une catégorie Discord",
    description:"Supprime définitivement un salon ou une catégorie. À utiliser seulement sur demande explicite.",
    inputSchema:{guildId,bot:botEnum.optional(),channelId:discordId},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:true}
  },async args=>{try{return await actionTool(auth,args,"delete_channel")}catch(e){return failResult(e)}});

  server.registerTool("create_discord_role",{
    title:"Créer un rôle Discord",
    description:"Crée un rôle Discord. permissions peut être le bitfield Discord en chaîne; omettre pour aucune permission spéciale.",
    inputSchema:{guildId,bot:botEnum.optional(),name:z.string().min(1).max(100),color:z.string().regex(/^#?[0-9A-Fa-f]{6}$/).optional(),hoist:z.boolean().optional(),mentionable:z.boolean().optional(),permissions:z.string().regex(/^\d+$/).optional(),position:z.number().int().min(1).optional()},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:false}
  },async args=>{try{return await actionTool(auth,args,"create_role")}catch(e){return failResult(e)}});

  server.registerTool("update_discord_role",{
    title:"Modifier un rôle Discord",
    description:"Renomme, recolore, repositionne ou modifie les permissions d'un rôle que le bot peut gérer.",
    inputSchema:{guildId,bot:botEnum.optional(),roleId:discordId,name:z.string().min(1).max(100).optional(),color:z.string().regex(/^#?[0-9A-Fa-f]{6}$/).optional(),hoist:z.boolean().optional(),mentionable:z.boolean().optional(),permissions:z.string().regex(/^\d+$/).optional(),position:z.number().int().min(1).optional()},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:false}
  },async args=>{try{return await actionTool(auth,args,"update_role")}catch(e){return failResult(e)}});

  server.registerTool("delete_discord_role",{
    title:"Supprimer un rôle Discord",
    description:"Supprime définitivement un rôle gérable par le bot. @everyone est protégé.",
    inputSchema:{guildId,bot:botEnum.optional(),roleId:discordId},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:true}
  },async args=>{try{return await actionTool(auth,args,"delete_role")}catch(e){return failResult(e)}});

  server.registerTool("set_discord_channel_permissions",{
    title:"Régler les permissions d'un salon",
    description:"Modifie les permissions d'un rôle ou membre sur un salon. Noms courants: ViewChannel, SendMessages, ReadMessageHistory, ManageChannels, ManageMessages, Connect, Speak.",
    inputSchema:{guildId,bot:botEnum.optional(),channelId:discordId,targetId:discordId,targetType:z.enum(["role","member"]).default("role"),allow:z.array(permissionName).default([]),deny:z.array(permissionName).default([])},
    securitySchemes:writeSecurity,
    annotations:{readOnlyHint:false,destructiveHint:false}
  },async args=>{try{return await actionTool(auth,args,"set_channel_permissions")}catch(e){return failResult(e)}});

  return server;
}

const httpServer=createServer(async(req,res)=>{
  try{
    if(!req.url){res.writeHead(400).end("Missing URL");return}
    const url=new URL(req.url,baseUrl);
    assertApiOrigin(req,url,baseUrl);
    if(await cmdEmailRoute(req,res,url,{pool,readBody:readFormBodyJson,resetPassword:async(id,pass)=>{const pw=passwordParts(pass);await pool.query("UPDATE cmd_accounts SET password_salt=$1,password_hash=$2,updated_at=NOW() WHERE id=$3",[pw.salt,pw.hash,id]);}}))return;
    // Private, authenticated wallpaper settings (global or per server; never per channel).
    if(url.pathname==="/api/cmd/personal-wallpaper"){
      const session=dashboardAuth(req);
      if(!session){sendJson(res,401,{error:"Connexion requise"});return}
      if(!["GET","PUT","DELETE"].includes(req.method)){sendJson(res,405,{error:"Méthode non autorisée"});return}
      const userId=String(session.user.id);
      const key=String(url.searchParams.get("scope")||"global");
      if(key!=="global"&&!/^server:[a-zA-Z0-9_-]{1,100}$/.test(key)){sendJson(res,400,{error:"Portée invalide"});return}
      await pool.query("CREATE TABLE IF NOT EXISTS cmd_personal_wallpapers (user_id TEXT NOT NULL, scope TEXT NOT NULL, image_data TEXT NOT NULL, updated_at TIMESTAMPTZ DEFAULT NOW(), PRIMARY KEY(user_id,scope))");
      if(req.method==="GET"){
        const result=await pool.query("SELECT image_data FROM cmd_personal_wallpapers WHERE user_id=$1 AND scope=$2",[userId,key]);
        sendJson(res,200,{image:result.rows[0]?.image_data||null});return;
      }
      if(req.method==="DELETE"){
        await pool.query("DELETE FROM cmd_personal_wallpapers WHERE user_id=$1 AND scope=$2",[userId,key]);sendJson(res,200,{ok:true});return;
      }
      const body=await readFormBodyJson(req);
      const image=String(body.image||"");
      const isPreset=/^preset:(aurora|violet|ocean|forest|sunset|midnight|rose)$/.test(image)||/^gallery:(prairie-fleurie|fourrure-sauvage|coeur-obsidienne|emeraudes|nebuleuse-violette|ville-neon|diamant|portail-violet|voie-lactee|navire-fantome)$/.test(image);
      if(!isPreset&&(image.length>850000||!image.startsWith('data:image/webp;base64,'))){sendJson(res,400,{error:"Image WebP invalide ou trop volumineuse (625 Ko max)"});return}
      await pool.query("INSERT INTO cmd_personal_wallpapers(user_id,scope,image_data) VALUES($1,$2,$3) ON CONFLICT(user_id,scope) DO UPDATE SET image_data=EXCLUDED.image_data,updated_at=NOW()",[userId,key,image]);
      sendJson(res,200,{ok:true});return;
    }
    const emojiAuth=dashboardAuth(req);
    const emojiFounder=Boolean(emojiAuth&&isCmdOwner(emojiAuth));
    if(await handleCmdEmojiLibrary(req,res,url,{pool,auth:emojiAuth,founder:emojiFounder}))return;
    if(await handleCmdGifSearch(req,res,url,{auth:emojiAuth}))return;
    if(await handleCmdPromos(req,res,url,{pool,auth:emojiAuth,baseUrl}))return;
    if(await handleCmdProfileScene(req,res,url,{pool,auth:emojiAuth}))return;
    if(await handleCmdProfile3D(req,res,url,{pool,auth:emojiAuth}))return;
    if(await handleCmdProfilePremium(req,res,url,{pool,auth:emojiAuth}))return;
    if(await handleCmdHostingBridge(req,res,url,{pool,auth:emojiAuth,baseUrl}))return;
    if(await handleCmdStudioMusic(req,res,url,{auth:emojiAuth}))return;
    if(await cmdBubbleColorsRoute(req,res,url,{pool,auth:emojiAuth}))return;

    if(req.method==="GET"&&url.pathname==="/cmd-chat-navigation.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-chat-navigation.js",import.meta.url),"utf8"));return}
    if(url.pathname==="/api/cmd/parity/status"){
      if(req.method!=="GET"){sendJson(res,405,{error:"Méthode non autorisée"});return}
      const session=dashboardAuth(req);
      if(!session){sendJson(res,401,{error:"Connexion requise"});return}
      sendJson(res,200,{catalogue:"CMD Sphere vs Discord",auditDate:"2026-10-16",status:parityStatus(),breakdown:parityBreakdown(),features:parityAuditRows(),note:"Préinstallé signifie uniquement contrat préparatoire; non activé, non vérifié."});return;
    }
    if(await handleNativeAfk(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeOwner}))return;
    if(await handleCmdNativeVoiceConfig(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativePermission}))return;
    if(await handleCmdNativeAutoMod(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeOwner}))return;
    if(await handleNativeAnnouncementFollows(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeAdmin}))return;
    if(await handleNativeRaidProtection(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeOwner}))return;
    if(await handleCmdNativeRules(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeMember,requireNativeOwner}))return;
    if(await handleNativeOnboarding(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeMember,requireNativeOwner}))return;
    if(await handleCmdAccountExport(req,res,url,{pool,auth:dashboardAuth(req),sendJson}))return;
    if(await handleCmdNativeAudit(req,res,url,{pool,auth:dashboardAuth(req),sendJson,requireNativeAdmin}))return;
    if(await handleCommunityInsights(req,res,url,{pool,auth:dashboardAuth(req),sendJson,requireNativeAdmin}))return;
    if(await handleCmdDiscovery(req,res,url,{pool,auth:dashboardAuth(req),sendJson,readBody:readFormBodyJson,requireNativeOwner}))return;
    if(await handleCmdHistorySearch(req,res,url,{pool,auth:dashboardAuth(req),sendJson,checkGuildPermissions:effectiveNativePermissions}))return;
    if(url.pathname==="/cmd-language-auto.js"){
      if(req.method!=="GET"){sendJson(res,405,{error:"Méthode non autorisée"});return}
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store",
        "x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-language-auto.js",import.meta.url),"utf8"));return;
    }
    if(url.pathname==="/cmd-country-language-catalog.json"){
      if(req.method!=="GET"&&req.method!=="HEAD"){sendJson(res,405,{error:"Méthode non autorisée"});return}
      cmdCountryLanguageCatalogAsset(req,res);return;
    }
    if(url.pathname==="/cmd-language-catalog.json"){
      if(req.method!=="GET"){sendJson(res,405,{error:"Méthode non autorisée"});return}
      res.writeHead(200,{"content-type":"application/json; charset=utf-8","cache-control":"public, max-age=86400",
        "x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-language-catalog.json",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-chat-history-ui.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-chat-history-ui.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-chat-search.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-chat-search.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-productivity.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-productivity.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/api/cmd/app-version"){
      sendJson(res,200,{release:CMD_APP_RELEASE});return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-app-update.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-app-update.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname.startsWith("/cmd-wallpapers/")){
      const match=/^\/cmd-wallpapers\/([a-z0-9-]{2,60})\.webp$/.exec(url.pathname);
      const known=new Set(["prairie-fleurie","fourrure-sauvage","coeur-obsidienne","emeraudes","nebuleuse-violette","ville-neon","diamant","portail-violet","voie-lactee","navire-fantome"]);
      if(!match||!known.has(match[1])){res.writeHead(404).end("Wallpaper not found");return}
      try{
        const data=readFileSync(new URL("./assets/wallpapers/"+match[1]+".webp",import.meta.url));
        res.writeHead(200,{"content-type":"image/webp","cache-control":"public,max-age=86400","x-content-type-options":"nosniff"});
        res.end(data);
      }catch(e){console.error("[CMD_WALLPAPER_ASSET]",e.message);res.writeHead(404).end("Wallpaper unavailable")}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-personal-backgrounds.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-personal-backgrounds.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-dm-nameplate.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"public,max-age=300","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-dm-nameplate.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-conversation-frames.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-conversation-frames.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-shop-motion.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"public,max-age=300","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-shop-motion.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-shop-3d.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"public,max-age=300","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-shop-3d.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&/^\/vendor\/three\.(module|core)\.js$/.test(url.pathname)){const name=url.pathname.split("/").pop();res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"public,max-age=31536000,immutable","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./node_modules/three/build/"+name,import.meta.url),"utf8"));return}
    if(req.method==="GET"&&["/cmd-ui-depth.css","/cmd-ui-depth.js"].includes(url.pathname)){
      res.writeHead(200,{"content-type":url.pathname.endsWith('.css')?"text/css; charset=utf-8":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL('.'+url.pathname,import.meta.url),'utf8'));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-premium-art.css"){res.writeHead(200,{"content-type":"text/css; charset=utf-8","cache-control":"public, max-age=3600"});res.end(CMD_PREMIUM_ART_CSS);return}
    if(req.method==="GET"&&(url.pathname==="/cmd-message-compose.js"||url.pathname==="/cmd-message-compose.css")){
      const js=url.pathname.endsWith(".js");
      res.writeHead(200,{"content-type":js?"application/javascript; charset=utf-8":"text/css; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(js?"./cmd-message-compose.js":"./cmd-message-compose.css","utf8"));return;
    }
    if(req.method==="GET"&&(url.pathname==="/cmd-world-languages.json"||url.pathname==="/cmd-world-language-picker.js")){
      const json=url.pathname.endsWith(".json");
      res.writeHead(200,{"content-type":json?"application/json; charset=utf-8":"application/javascript; charset=utf-8","cache-control":"public, max-age=300","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL(json?"./cmd-world-languages.json":"./cmd-world-language-picker.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-invite-ui.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"public, max-age=300"});res.end(readFileSync("./cmd-invite-ui.js","utf8"));return}
    if(req.method==="GET"&&url.pathname.startsWith("/cmd-art/")){const bits=url.pathname.split("/");const match=bits.length===4?bits[3].match(/^([a-z0-9-]{2,60})\.(svg|webp|avif)$/):null;const key=match?match[1]:"";const format=match?match[2]:"";const photo=realisticArtworkPath(bits[2],key,url.searchParams.get("quality")==="4k");if(photo){res.writeHead(302,{location:photo,"cache-control":"public,max-age=300"});res.end();return}const img=key?renderCmdPremiumSvg(bits[2],key):null;if(!img){res.writeHead(404).end("Artwork not found");return}if(format==="webp"||format==="avif"){try{const width=bits[2]==="avatar"?1024:bits[2]==="frame"?1600:1280;const raster=sharp(Buffer.from(img),{density:192}).resize({width,withoutEnlargement:false}).ensureAlpha();const output=await (format==="webp"?raster.webp({quality:92,effort:4}):raster.avif({quality:82,effort:4})).toBuffer();res.writeHead(200,{"content-type":format==="webp"?"image/webp":"image/avif","cache-control":"public,max-age=86400","x-content-type-options":"nosniff"});res.end(output)}catch(e){console.error("CMD artwork raster error",e);res.writeHead(500).end("Artwork conversion failed")}return}res.writeHead(200,{"content-type":"image/svg+xml; charset=utf-8","cache-control":"public, max-age=86400","x-content-type-options":"nosniff"});res.end(img);return}
    if(req.method==="GET"&&url.pathname.startsWith("/cmd-realistic/v1/")){const m=url.pathname.match(/^\/cmd-realistic\/v1\/([a-z-]+)-(preview|4k)\.webp$/);if(!m||!CMD_REALISTIC_IDS.has(m[1])){res.writeHead(404).end("Unknown artwork");return}try{const bytes=readFileSync(new URL("./public"+url.pathname,import.meta.url));res.writeHead(200,{"content-type":"image/webp","cache-control":"public,max-age=31536000,immutable","x-content-type-options":"nosniff"});res.end(bytes)}catch{res.writeHead(404).end("Photographic artwork not found")}return}
    if(req.method==="GET"&&url.pathname==="/cmd-profile-draft.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-profile-draft.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/robots.txt"){
      res.writeHead(200,{"content-type":"text/plain; charset=utf-8","cache-control":"max-age=3600"});
      res.end("User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /dashboard\nDisallow: /dashboard-login\nDisallow: /oauth/\nDisallow: /native/\nDisallow: /profile\nDisallow: /developers\nDisallow: /apps/invite\nSitemap: "+baseUrl+"/sitemap.xml\n");return;
    }
    if(req.method==="GET"&&url.pathname==="/sitemap.xml"){
      const urls=["/cmd-sphere","/cmd-sphere-developpeur"].map(path=>"<url><loc>"+baseUrl+path+"</loc><changefreq>weekly</changefreq><priority>"+(path==="/cmd-sphere"?"1.0":"0.8")+"</priority></url>").join("");
      res.writeHead(200,{"content-type":"application/xml; charset=utf-8","cache-control":"max-age=3600"});
      res.end('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls+'</urlset>');return;
    }
    if(req.method==="GET"&&(url.pathname==="/cmd-sphere"||url.pathname==="/cmd-sphere-developpeur")){
      const dev=url.pathname==="/cmd-sphere-developpeur";
      const path=dev?"/cmd-sphere-developpeur":"/cmd-sphere";
      const title=dev?"CMD Sphere Développeur — Créer des bots et applications":"CMD Sphere — Serveurs, salons et messages";
      const description=dev?"CMD Sphere Développeur : créez des bots et applications pour vos communautés CMD Sphere, avec clés API et permissions par serveur, sans compte de service externe obligatoire.":"CMD Sphere est une plateforme communautaire indépendante : serveurs, salons, messagerie, profils et applications CMD.";
      const t=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
      const features=dev?"Créez et gérez vos applications, obtenez une clé API CMD Sphere et choisissez les permissions nécessaires pour installer vos bots.":"Échangez des messages, créez des catégories et salons, rejoignez des communautés et personnalisez vos profils.";
      const ld=JSON.stringify({"@context":"https://schema.org","@type":"SoftwareApplication",name:dev?"CMD Sphere Développeur":"CMD Sphere",applicationCategory:dev?"DeveloperApplication":"CommunicationApplication",operatingSystem:"Web, Android, iOS, Windows, macOS",url:baseUrl+path,description});
      html(res,'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+t(title)+'</title><meta name="description" content="'+t(description)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+baseUrl+path+'"><meta property="og:title" content="'+t(title)+'"><meta property="og:description" content="'+t(description)+'"><meta property="og:url" content="'+baseUrl+path+'"><meta property="og:type" content="website"><meta name="theme-color" content="#291849"><script type="application/ld+json">'+ld+'</script><style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 10% 0,#2c1752,#0c0b15 67%);color:white;font:16px system-ui}main{width:min(980px,92vw);margin:7vh auto;padding-bottom:80px}h1{font-size:clamp(32px,6vw,62px);line-height:1.1}p{color:#d2c5df;line-height:1.6;font-size:18px}.actions{display:flex;gap:12px;flex-wrap:wrap;margin:28px 0}a{color:#e4cbff}.actions a{padding:14px 20px;border-radius:12px;background:#6c4fb7;color:white;text-decoration:none;font-weight:750}.card{padding:25px;background:#241b36;border:1px solid #ffffff33;border-radius:17px}nav{display:flex;gap:20px;flex-wrap:wrap}nav a{font-weight:750}</style></head><body><main><nav><a href="/cmd-sphere">CMD Sphere</a><a href="/cmd-sphere-developpeur">CMD Sphere Développeur</a></nav><h1>'+t(dev?"Développeur CMD Sphere":"CMD Sphere")+'</h1><p>'+t(description)+'</p><div class="card"><h2>'+t(dev?"Développez vos bots CMD Sphere":"Votre communauté sur CMD Sphere")+'</h2><p>'+t(features)+'</p><div class="actions"><a href="'+(dev?"/developers":"/dashboard")+'">'+t(dev?"Accéder au portail Développeur":"Ouvrir CMD Sphere")+'</a><a href="/apps/directory">Voir les applications</a></div></div></main></body></html>');
      return;
    }
    if(await handleCmdOAuth(req,res,url,{pool,auth:dashboardAuth(req),html,sendJson,readBody:readFormBodyJson}))return;
    if(await handleCmdStars(req,res,url,{pool,baseUrl,auth:dashboardAuth(req),html,sendJson,redirect,readBodyJson:readFormBodyJson,isFounder:isCmdOwner,getPremiumState,listNativeGuilds}))return;
    if(await handleCmdServerBoosts(req,res,url,{pool,baseUrl,auth:dashboardAuth(req),html,sendJson,redirect,readBodyJson:readFormBodyJson,requireNativeOwner,requireNativeMember}))return;
    if(await developerRoute(req,res,url,{pool,auth:dashboardAuth(req),baseUrl,sendJson,html,readBody:readFormBodyJson,requireNativeAdmin,requireNativeMember}))return;
    if(req.method==="GET"&&(url.pathname==="/"||url.pathname==="/dashboard")){
      const auth=dashboardAuth(req);
      if(url.pathname==="/"&&auth){redirect(res,baseUrl+"/dashboard");return}
      if(!auth){html(res,dashboardPage(null));return}
      try{await cmdSeasonVisit(auth,cmdSeasonInfo())}catch(e){console.warn("CMD season attendance",e.message)}
      try{html(res,dashboardPage(auth,await listNativeGuilds(auth)).replace("</body>",'<script src="/cmd-invite-ui.js?v=20261010slugfix1" defer></script><script src="/cmd-streamer-mode-ui.js?v=20261018streamer" defer></script></body>'))}catch{html(res,dashboardPage(auth,[]).replace("</body>",'<script src="/cmd-invite-ui.js?v=20261010slugfix1" defer></script><script src="/cmd-streamer-mode-ui.js?v=20261018streamer" defer></script></body>'))}
      return;
    }
    if(req.method==="GET"&&url.pathname.startsWith("/native/")){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent(url.pathname+url.search));return}
      try{
        const nativeId=url.pathname.split("/").pop();
        let detail=await nativeGuildDetail(auth,nativeId);
        if((detail.channels||[]).length===0&&/^\d{15,22}$/.test(String(detail.guild?.source_discord_id||""))){
          // Keep imported CMD servers usable even if Discord is unavailable.
          // Restore saved channels locally instead of blocking navigation on an external bot.
          try{
            await ensureArchivedChannelsForNativeGuild(auth,nativeId);
            detail=await nativeGuildDetail(auth,nativeId);
            console.log("[native-local-restore] "+nativeId+" channels="+detail.channels.length+" roles="+detail.roles.length);
          }catch(restoreErr){console.warn("[native-local-restore] "+nativeId+": "+restoreErr.message)}
        }
        const next=new URL(baseUrl+"/dashboard");next.searchParams.set("openNative",String(detail.guild.id));
        if(url.searchParams.get("channel"))next.searchParams.set("openChannel",url.searchParams.get("channel"));
        redirect(res,next.toString());
      }catch(e){html(res,'<body style="background:#09070d;color:white;font-family:system-ui;padding:30px"><h1>Serveur indisponible</h1><p>'+escHtml(e.message)+'</p><a style="color:#a78bfa" href="/dashboard">Retour</a></body>',404)}return;
    }
    if(req.method==="GET"&&url.pathname==="/servers/add"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/servers/add"));return}
      redirect(res,baseUrl+"/dashboard?createServer=1");return;
    }
    if(req.method==="POST"&&url.pathname==="/servers/create"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/servers/add"));return}
      try{
        const form=await readForm(req);
        const g=await createNativeGuild(auth,{name:form.get("name"),isPublic:form.get("isPublic")==="1"});
        redirect(res,baseUrl+"/native/"+encodeURIComponent(g.id));
      }catch(e){html(res,serverFormError(e.message),400)}return;
    }
    if(req.method==="POST"&&url.pathname==="/servers/join"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/servers/add"));return}
      try{
        const form=await readForm(req);let v=String(form.get("invite")||"").trim();
        try{if(v.includes("/invite/"))v=new URL(v).pathname.split("/").filter(Boolean).pop()}catch{}
        const g=await joinNativeByCode(auth,v);
        redirect(res,baseUrl+"/native/"+encodeURIComponent(g.id));
      }catch(e){html(res,serverFormError(e.message),400)}return;
    }
    if(req.method==="POST"&&url.pathname==="/servers/import"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/servers/add"));return}
      try{await importOwnedDiscordGuilds(auth);redirect(res,baseUrl+"/dashboard")}catch(e){html(res,serverFormError(e.message),500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/profile"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/profile"));return}
      try{
        const profile=await getGlobalProfile(auth);profile.socialLinks=await getConnections(pool,auth.user.id);
        const experience=await getProfileExperience(auth,url.searchParams.get("server")||"");
        html(res,profilePage(auth,profile,experience));
      }catch(e){html(res,"<h1>Profil indisponible</h1><p>"+escHtml(e.message)+"</p>",500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/server-layout"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{itemKeys:await getServerLayout(auth)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/server-layout"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await saveServerLayout(auth,body))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/folders"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{folders:await getServerFolders(auth)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/folders/save"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await saveServerFolder(auth,body))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/folders/delete"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await deleteServerFolder(auth,body.id))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/folders/collapse"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await setServerFolderCollapsed(auth,body.id,body.collapsed))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/favorite"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await setDiamondFavorite(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/diamonds/account"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/diamonds/account"));return}
      try{const [diamond,premium]=await Promise.all([getDiamondState(auth),getPremiumState(auth)]);html(res,diamondAccountPage(auth,diamond,premium))}catch(e){html(res,"<h1>Compte Diamants indisponible</h1><p>"+escHtml(e.message)+"</p>",500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/diamonds"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/diamonds"));return}
      try{
        const [installed,unlocks,diamond,premium,offers,favorites]=await Promise.all([installedShopItems(auth),getDiamondUnlocks(auth),getDiamondState(auth),getPremiumState(auth),listRewardOffers(auth,true),getDiamondFavorites(auth)]);
        html(res,diamondsPage(auth,installed,unlocks,diamond,premium,offers,favorites));
      }catch(e){html(res,"<h1>Boutique Diamants indisponible</h1><p>"+escHtml(e.message)+"</p>",500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/founder/cmdpad-login"){
      const auth=dashboardAuth(req);
      if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/founder/cmdpad-login"));return}
      try{
        const ticket=await issueFounderAppTicket(auth,"cmdpad"),action=CMDPAD_PRIV_ORIGIN+"/auth/cmd-sphere";
        html(res,'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Connexion sécurisée CMDPad++</title></head><body style="font:16px system-ui;background:#100e18;color:white;text-align:center;padding:50px"><form id="handoff" method="POST" action="'+action+'"><input type="hidden" name="ticket" value="'+ticket+'"><button style="padding:15px;border:0;border-radius:12px;background:#7c3aed;color:white">Continuer vers CMDPad++</button></form><p>Connexion de ton compte fondateur CMD…</p><script>document.getElementById("handoff").submit()</script></body></html>',200,{"referrer-policy":"no-referrer","cache-control":"no-store"});
      }catch(e){html(res,"<h1>Accès refusé</h1><p>"+escHtml(e.message)+"</p>",403)}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/founder/cmdpad/redeem"){
      try{sendJson(res,200,await redeemFounderAppTicket(await readFormBodyJson(req),"cmdpad"))}catch(e){sendJson(res,401,{error:e.message})}return;
    }
    if(url.pathname==="/mon-univers"&&req.method==="GET"){const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next=%2Fmon-univers");return}html(res,cmdUniverseEditorPage());return;}
    if(url.pathname==="/avatar-dressing"&&req.method==="GET"){
      redirect(res,baseUrl+"/mon-univers");return;
    }
    if(url.pathname==="/api/avatar-dressing"&&(req.method==="GET"||req.method==="POST")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        await pool.query("CREATE TABLE IF NOT EXISTS cmd_avatar_dressing (user_id TEXT PRIMARY KEY, dress JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
        const uid=String(auth.user.id);
        if(req.method==="GET"){
          const result=await pool.query("SELECT dress FROM cmd_avatar_dressing WHERE user_id=$1",[uid]);
          sendJson(res,200,{dress:validDress(result.rows[0]?.dress||{})});return;
        }
        const input=await readFormBodyJson(req),dress=validDress(input);
        await pool.query("INSERT INTO cmd_avatar_dressing(user_id,dress) VALUES($1,$2::jsonb) ON CONFLICT(user_id) DO UPDATE SET dress=EXCLUDED.dress,updated_at=NOW()",[uid,JSON.stringify(dress)]);
        sendJson(res,200,{ok:true,dress});return;
      }catch(e){sendJson(res,500,{error:"Dressing indisponible"});return}
    }
    if(req.method==="GET"&&url.pathname==="/api/levels/me"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await levelStatus(pool,String(auth.user.id)))}catch(e){sendJson(res,500,{error:"Niveaux indisponibles"})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/levels/chest/open"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const input=await readFormBodyJson(req);sendJson(res,200,await openLevelChest(pool,String(auth.user.id),input.level))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/season-pass/buy"){const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}try{sendJson(res,200,await cmdBuySeasonPass(auth))}catch(e){sendJson(res,400,{error:e.message})}return}
    if(req.method==="GET"&&url.pathname==="/api/season-pass/status"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{await pool.query("CREATE TABLE IF NOT EXISTS cmd_season_daily_claims(user_id TEXT NOT NULL,season INTEGER NOT NULL,day INTEGER NOT NULL,tier TEXT NOT NULL,item_type TEXT NOT NULL,item_key TEXT NOT NULL,claimed_at TIMESTAMPTZ DEFAULT NOW(),PRIMARY KEY(user_id,season,day,tier))");const season=cmdSeasonInfo();season.day=await cmdSeasonVisit(auth,season);const purchased=await cmdSeasonPurchaseStatus(auth,season);const rows=await pool.query("SELECT day,tier FROM cmd_season_daily_claims WHERE user_id=$1 AND season=$2",[String(auth.user.id),season.season]);sendJson(res,200,{...season,purchased,claimed:rows.rows})}catch(e){sendJson(res,500,{error:"Passe de saison indisponible"})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/season-pass/claim"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req),day=Number(body.day),tier=String(body.tier||""),season=cmdSeasonInfo();season.day=await cmdSeasonVisit(auth,season);const entry=season.rewards.find(x=>x.day===day),reward=entry&&entry[tier];if(!reward||!["free","premium"].includes(tier)||day>season.day){sendJson(res,400,{error:"Récompense pas encore disponible"});return}
        if(tier==="premium"&&!(await cmdSeasonPurchaseStatus(auth,season))){sendJson(res,403,{error:"Acheter le passe Premium de la saison pour 9 000 étoiles"});return}
        await pool.query("CREATE TABLE IF NOT EXISTS cmd_season_daily_claims(user_id TEXT NOT NULL,season INTEGER NOT NULL,day INTEGER NOT NULL,tier TEXT NOT NULL,item_type TEXT NOT NULL,item_key TEXT NOT NULL,claimed_at TIMESTAMPTZ DEFAULT NOW(),PRIMARY KEY(user_id,season,day,tier))");
        const client=await pool.connect();try{await client.query("BEGIN");const result=await client.query("INSERT INTO cmd_season_daily_claims(user_id,season,day,tier,item_type,item_key) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING day",[String(auth.user.id),season.season,day,tier,reward.type,reward.key]);if(!result.rowCount){await client.query("ROLLBACK");sendJson(res,409,{error:"Récompense déjà récupérée"});return}if(reward.type==="stars"){await client.query("INSERT INTO cmd_diamond_wallets(user_id,balance) VALUES($1,0) ON CONFLICT(user_id) DO NOTHING",[String(auth.user.id)]);await client.query("UPDATE cmd_diamond_wallets SET balance=balance+$2,updated_at=NOW() WHERE user_id=$1",[String(auth.user.id),reward.amount]);await client.query("INSERT INTO cmd_diamond_ledger(id,user_id,amount,reason,ref_type,ref_id) VALUES($1,$2,$3,$4,$5,$6)",[crypto.randomUUID(),String(auth.user.id),reward.amount,"Passe de saison : étoiles cyan","season_pass",season.season+":"+day+":"+tier])}else{await client.query("INSERT INTO cmd_shop_unlocks(user_id,item_type,item_key,source) VALUES($1,$2,$3,'season_pass') ON CONFLICT DO NOTHING",[String(auth.user.id),reward.type,reward.key]);}await client.query("COMMIT")}catch(e){await client.query("ROLLBACK");throw e}finally{client.release()}sendJson(res,200,{ok:true,reward})}catch(e){sendJson(res,500,{error:"Impossible de récupérer cette récompense"})}return;
    }
    if(req.method==="GET"&&url.pathname==="/shop"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/shop"));return}
      try{
        const [installed,premium,guilds,unlocks]=await Promise.all([installedShopItems(auth),getPremiumState(auth),listNativeGuilds(auth),getDiamondUnlocks(auth)]);
        const pending=premium.owner?await listPendingPremium(auth):[],codes=premium.owner?await listPremiumCodes(auth):[];
        html(res,shopPage(auth,installed,premium,guilds,pending,codes,unlocks));
      }catch(e){html(res,"<h1>Boutique indisponible</h1><p>"+escHtml(e.message)+"</p>",500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/premium/status"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await getPremiumState(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/claim"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await claimManualPremium(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/approve"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await approveManualPremium(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/reject"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await rejectManualPremium(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/boost"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await addServerBoost(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/boost/remove"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await removeServerBoost(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/code/generate"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await generatePremiumCode(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/code/redeem"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await redeemPremiumCode(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/premium/code/disable"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await disablePremiumCode(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/diamonds/status"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await getDiamondState(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/buy-item"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await buyDiamondCosmetic(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/buy-pack"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await buyDiamondPack(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/buy-premium"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await buyPremiumWithDiamonds(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/quest/start"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await startRewardSession(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/quest/heartbeat"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await heartbeatRewardSession(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/quest/human-challenge"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await rewardHumanChallenge(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/quest/claim"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await claimRewardSession(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/offer/create"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await createRewardOffer(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/diamonds/offer/active"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await setRewardOfferActive(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/shop/install"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await installShopItem(auth,body))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/groups/create"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,201,{group:await createGroupDm(auth,await readFormBodyJson(req))})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/groups"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{groups:await listGroupDms(auth)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname.startsWith("/api/groups/thread/")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await getGroupDmMessages(auth,url.pathname.split("/").pop()))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/groups/send"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{message:await sendGroupDmMessage(auth,await readNativeMessageBodyJson(req))})}catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/groups/add"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await addGroupDmMember(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname.startsWith("/api/notifications/avatar/")){
      const auth=dashboardAuth(req);if(!auth){res.writeHead(401).end();return}
      try{
        const senderId=String(url.pathname.split("/").pop()||"");
        if(!/^[a-f0-9-]{36}$/i.test(senderId)){res.writeHead(404).end();return}
        const r=await pool.query("SELECT p.avatar_data_url,i.profile->>'avatar' AS discord_avatar FROM cmd_accounts a LEFT JOIN cmd_global_profiles p ON p.user_id=a.id::text LEFT JOIN cmd_account_identities i ON i.account_id=a.id AND i.provider='discord' WHERE a.id::text=$1 LIMIT 1",[senderId]);
        const avatar=String(r.rows[0]?.avatar_data_url||r.rows[0]?.discord_avatar||"");
        if(/^data:image\/(png|jpeg|gif|webp);base64,/i.test(avatar)){
          const match=/^data:image\/(png|jpeg|gif|webp);base64,/i.exec(avatar),buf=Buffer.from(avatar.slice(match[0].length),"base64");
          res.writeHead(200,{"content-type":"image/"+match[1].toLowerCase(),"cache-control":"private,max-age=300"}).end(buf);return;
        }
        if(/^https:\/\//i.test(avatar)){redirect(res,avatar);return}
        redirect(res,baseUrl+"/app-icon.webp?v=5");
      }catch(e){res.writeHead(404).end()}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/push/key"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      sendJson(res,200,{publicKey:pushPublicKey()});return;
    }
    if(req.method==="POST"&&url.pathname==="/api/push/subscribe"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await subscribePush(auth.user.id,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/push/test"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const input=await readFormBodyJson(req);
        const uid=String(auth.user.id);
        const r=await pool.query("SELECT subscription FROM cmd_push_subscriptions WHERE user_id=$1 AND endpoint=$2",[uid,String(input.endpoint||"")]);
        if(!r.rows.length)throw Error("Appareil non enregistré.");
        const recent=await pool.query("SELECT 1 FROM cmd_notification_events WHERE user_id=$1 AND kind='test' AND created_at>NOW()-INTERVAL '30 seconds' LIMIT 1",[uid]);
        if(recent.rows.length){sendJson(res,429,{error:"Attends 30 secondes entre deux tests."});return}
        await pool.query("INSERT INTO cmd_notification_events(user_id,kind,title,body,href) VALUES($1,'test','CMD Sphere','Notification de test','/dashboard')",[uid]);
        setTimeout(async()=>{try{const {default:webpush}=await import("web-push");await webpush.sendNotification(r.rows[0].subscription,JSON.stringify({kind:"test",title:"CMD SPHERE",body:"Tes notifications fonctionnent !",href:"/dashboard"}),{TTL:60,urgency:"high"})}catch(e){console.warn("[notifications] test failed",e.statusCode||e.message)}},5000);
        sendJson(res,200,{ok:true});
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/push/unsubscribe"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await unsubscribePush(auth.user.id,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/notifications/poll"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await pollNotifications(auth.user.id,url.searchParams.get("after")||0))}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/calls/active"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await activeCallRooms(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/calls/join"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await joinCallRoom(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/calls/poll"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await pollCallRoom(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/calls/signal"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await signalCallRoom(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/calls/leave"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await leaveCallRoom(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/call"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/call?room="+(url.searchParams.get("room")||"")));return}
      try{const room=await requireCallRoom(auth,url.searchParams.get("room"));html(res,callPage(auth,room))}catch(e){html(res,"<h1>Appel indisponible</h1><p>"+escHtml(e.message)+"</p>",400)}return;
    }
    if(req.method==="GET"&&url.pathname==="/messages"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/messages"));return}
      try{
        const [threads,prefs,native,discord,folders,layout,friends,profile,groups]=await Promise.all([listDmThreads(auth),getDmPreferences(auth),listNativeGuilds(auth),linkedDiscordGuilds(auth),getServerFolders(auth),getServerLayout(auth),listFriends(auth),getGlobalProfile(auth),listGroupDms(auth)]);
        html(res,messagesPage(auth,threads,prefs,{native,discord,folders,layout},friends,profile,groups).replace("</head>",'<link rel="stylesheet" href="/cmd-message-compose.css?v=20261010dm2"></head>').replace("</body>",'<script src="/cmd-invite-ui.js?v=20261010slugfix1" defer></script><script src="/cmd-message-compose.js?v=20261010dm2" defer></script><script src="/cmd-social-message-actions.js?v=20261019avatar-character-fix" defer></script><script src="/cmd-social-privacy-ui.js?v=20261018privacy" defer></script><script src="/cmd-streamer-mode-ui.js?v=20261018streamer" defer></script></body>'));
      }catch(e){html(res,"<h1>Messages indisponibles</h1><p>"+escHtml(e.message)+"</p>",500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/person/profile"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{profile:await publicPersonCard(pool,auth,{userId:url.searchParams.get("userId"),username:url.searchParams.get("username"),guildId:url.searchParams.get("guildId"),includeScene:url.searchParams.get("includeScene")==="1"})})}
      catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(url.pathname==="/api/account/sensitive-media"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const userId=String(auth.user.id);
        if(req.method==="GET"){sendJson(res,200,await getCmdSensitiveMedia(pool,userId));return}
        sendJson(res,200,await saveCmdSensitiveMedia(pool,userId,await readFormBodyJson(req)));
      }catch(error){sendJson(res,error.status||400,{error:error.message})}return;
    }
    if(url.pathname==="/api/account/streamer-mode"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const userId=String(auth.user.id);
        if(req.method==="GET"){sendJson(res,200,await readCmdStreamerMode(pool,userId));return}
        sendJson(res,200,await writeCmdStreamerMode(pool,userId,await readFormBodyJson(req)));
      }catch(error){sendJson(res,error.status||400,{error:error.message})}
      return;
    }
    if(url.pathname==="/api/account/blocked"&&(req.method==="GET"||req.method==="POST")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        if(req.method==="GET"){sendJson(res,200,{users:await listAccountBlocks(pool,String(auth.user.id))});return}
        const input=await readFormBodyJson(req);
        sendJson(res,200,await setAccountBlock(pool,String(auth.user.id),input.targetUserId,input.action));
      }catch(error){sendJson(res,error.status||400,{error:error.message})}return;
    }
    if(url.pathname==="/api/account/privacy/friend-requests"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        if(req.method==="GET"){sendJson(res,200,await getFriendRequestPrivacy(pool,String(auth.user.id)));return}
        sendJson(res,200,await updateFriendRequestPrivacy(pool,String(auth.user.id),await readFormBodyJson(req)));
      }catch(error){sendJson(res,error.status||400,{error:error.message})}return;
    }
    if(url.pathname==="/api/account/privacy/dm-guilds"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        if(req.method==="GET"){sendJson(res,200,{servers:await listDmGuildPrivacy(pool,String(auth.user.id))});return}
        sendJson(res,200,await updateDmGuildPrivacy(pool,String(auth.user.id),await readFormBodyJson(req)));
      }catch(error){sendJson(res,error.status||400,{error:error.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/friends"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await listFriends(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/friends/request"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await sendFriendRequest(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/friends/respond"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await respondFriendRequest(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/friends/remove"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await removeFriend(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/unread-summary"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await getUnreadSummary(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dm/search"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{users:await searchDmUsers(auth,url.searchParams.get("q")||"")})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/dm/start"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{thread:await startDmThread(auth,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname.startsWith("/api/dm/thread/")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await getDmMessages(auth,url.pathname.split("/").pop()))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/dm/send"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readNativeMessageBodyJson(req);sendJson(res,200,{message:await sendDmMessage(auth,body)})}catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dm/preferences"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await getDmPreferences(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/dm/preferences"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await updateDmPreferences(auth,body))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/connections"){
      const auth=dashboardAuth(req);if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/connections"));return}
      try{html(res,connectionsPage(auth,await getConnections(pool,auth.user.id)))}catch(e){html(res,"<h1>Connexions indisponibles</h1><p>"+escHtml(e.message)+"</p>",500)}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/connections"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{connections:await getConnections(pool,auth.user.id)})}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/connections"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{connections:await saveConnection(pool,auth.user.id,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="DELETE"&&url.pathname.startsWith("/api/connections/")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{connections:await removeConnection(pool,auth.user.id,url.pathname.split("/").pop())})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/profile"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{sendJson(res,200,{profile:await getGlobalProfile(auth)})}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/profile/presence"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{profile:await updateProfilePresence(auth,await readFormBodyJson(req))})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/profile/media/remove"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await removeProfileMedia(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/profile"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{profile:await updateGlobalProfile(auth,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/account/signup"){
      try{
        const body=await readFormBodyJson(req);
        body.email=normalizeEmail(body.email);
        const authData=await createNativeAccount(body);
        const account=await accountById(authData.user.id);
        try{await sendCmdAccountMail(pool,account,"verify");sendJson(res,201,{ok:true,needsVerification:true,message:"Compte créé ! Consulte tes e-mails pour activer CMD Sphere."})}
        catch(e){sendJson(res,202,{ok:true,needsVerification:true,message:"Compte créé, mais le mail n'a pas pu être envoyé : "+e.message+". Tu peux demander un nouveau lien."})}
      }catch(e){sendJson(res,400,{error:e.message})}
      return;
    }
    if(req.method==="POST"&&url.pathname==="/api/account/login"){
      try{
        const body=await readFormBodyJson(req),authData=await loginNativeAccount(body),session=sessionPayload(authData);
        sendJson(res,200,{ok:true,user:authData.user},{"set-cookie":dashboardCookie(session)});
      }catch(e){sendJson(res,401,{error:e.message})}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/dashboard-login"){
      const next=safeText(url.searchParams.get("next")||"/dashboard",220);
      const current=dashboardAuth(req),link=url.searchParams.get("link")==="1";
      const tx=signPayload({typ:"dashboard_tx",exp:0,next,linkAccountId:(link&&current?.user?.id)?String(current.user.id):null});
      const bridge=new URL(bridgeLoginUrl);bridge.searchParams.set("bridge",baseUrl);bridge.searchParams.set("bridge_state",tx);redirect(res,bridge);return;
    }
    if(req.method==="GET"&&url.pathname==="/dashboard-logout"){
      html(res,'<!doctype html><meta charset="utf-8"><script>location.replace("/")</script>',200,{"set-cookie":clearDashboardCookies()});return;
    }
    if(req.method==="GET"&&url.pathname==="/api/discord/sync-status"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const fresh=await currentLinkedDiscordAuth(auth),metas=await linkedDiscordGuilds(fresh);
        sendJson(res,200,{linked:Boolean(fresh.user.discordId),discordCount:metas.length,
          ownerCount:metas.filter(g=>g.owner).length,discordId:fresh.user.discordId||null});
      }catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/discord/sync-job"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{job:await discordSyncJobStatus(auth)})}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/discord/sync"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const result=await startDiscordSyncJob(auth);sendJson(res,result.needsLink?409:202,result)}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dashboard/guilds"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{sendJson(res,200,await allManagedGuilds(auth))}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/import-diagnostics"){
      const auth=dashboardAuth(req);
      if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{sendJson(res,200,await getImportDiagnostics(pool,auth))}
      catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/restore-mirror"){
      const auth=dashboardAuth(req);
      if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{sendJson(res,200,await restoreAllMirrors(pool,auth,importDiscordShell))}
      catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(url.pathname==="/api/native/invites"||url.pathname==="/api/native/invites/revoke"){
      const auth=dashboardAuth(req);
      if(await handleCmdNativeInvites(req,res,url,{pool,auth,baseUrl,sendJson,readBody:readFormBodyJson,requireNativeMember,requireNativeAdmin}))return;
    }
    
    if(url.pathname==="/api/native/events/rsvp"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        if(req.method!=="POST"){sendJson(res,405,{error:"Méthode non autorisée"});return}
        const input=await readFormBodyJson(req),guildId=String(input.guildId||""),eventId=String(input.eventId||"");
        if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(guildId)||!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(eventId)){sendJson(res,400,{error:"Événement ou serveur invalide"});return}
        await requireNativeMember(auth,guildId);
        const exists=await pool.query("SELECT id FROM cmd_native_events WHERE id=$1 AND guild_id=$2 AND starts_at>NOW()",[eventId,guildId]);
        if(!exists.rows.length){sendJson(res,404,{error:"Événement introuvable ou terminé"});return}
        await pool.query("CREATE TABLE IF NOT EXISTS cmd_native_event_rsvps (event_id UUID NOT NULL REFERENCES cmd_native_events(id) ON DELETE CASCADE,user_id TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('going','interested')),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(event_id,user_id))");
        const status=String(input.status||"");
        if(status==="none"){await pool.query("DELETE FROM cmd_native_event_rsvps WHERE event_id=$1 AND user_id=$2",[eventId,String(auth.user.id)])}
        else if(status==="going"||status==="interested"){await pool.query("INSERT INTO cmd_native_event_rsvps(event_id,user_id,status) VALUES($1,$2,$3) ON CONFLICT(event_id,user_id) DO UPDATE SET status=EXCLUDED.status,updated_at=NOW()",[eventId,String(auth.user.id),status])}
        else{sendJson(res,400,{error:"Réponse autorisée : going, interested ou none"});return}
        const counts=await pool.query("SELECT status,COUNT(*)::int AS count FROM cmd_native_event_rsvps WHERE event_id=$1 GROUP BY status",[eventId]);
        sendJson(res,200,{ok:true,eventId,status,counts:counts.rows});return;
      }catch(e){sendJson(res,/membre|Permission/i.test(e.message)?403:400,{error:e.message});return}
    }
    if(url.pathname==="/api/native/events"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        let input=req.method==="POST"?await readFormBodyJson(req):{};
        const guildId=String(input.guildId||url.searchParams.get("guildId")||"");
        if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(guildId)){sendJson(res,400,{error:"Serveur invalide"});return}
        await requireNativeMember(auth,guildId);
        if(req.method==="GET"){
          const rows=await pool.query("SELECT id,title,description,starts_at,created_at FROM cmd_native_events WHERE guild_id=$1 AND starts_at>NOW()-INTERVAL '1 day' ORDER BY starts_at ASC LIMIT 40",[guildId]);
          sendJson(res,200,{events:rows.rows});return;
        }
        if(req.method==="POST"){
          await requireNativeAdmin(auth,guildId);
          const title=safeText(input.title,100),description=safeText(input.description||"",800),date=new Date(String(input.startsAt||""));
          if(!title||!Number.isFinite(date.getTime())||date.getTime()<Date.now()-60000||date.getTime()>Date.now()+365*86400000){sendJson(res,400,{error:"Indique un titre et une date future dans les 12 prochains mois."});return}
          const uuid=crypto.randomUUID();
          await pool.query("INSERT INTO cmd_native_events(id,guild_id,creator_user_id,title,description,starts_at) VALUES($1,$2,$3,$4,$5,$6)",[uuid,guildId,String(auth.user.id),title,description,date]);
          sendJson(res,201,{ok:true,id:uuid});return;
        }
        sendJson(res,405,{error:"Méthode non autorisée"});return;
      }catch(e){sendJson(res,/membre|Permission/i.test(e.message)?403:400,{error:e.message});return}
    }
    if(url.pathname==="/api/native/notifications"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const input=req.method==="POST"?await readFormBodyJson(req):{};
        const guildId=String(input.guildId||url.searchParams.get("guildId")||"");
        if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(guildId)){sendJson(res,400,{error:"Serveur invalide"});return}
        await requireNativeMember(auth,guildId);
        if(req.method==="GET"){
          const data=await pool.query("SELECT mode FROM cmd_native_notification_prefs WHERE guild_id=$1 AND user_id=$2",[guildId,String(auth.user.id)]);
          sendJson(res,200,{mode:data.rows[0]?.mode||"mentions"});return;
        }
        if(req.method==="POST"){
          const mode=String(input.mode||"");
          if(!["all","mentions","none"].includes(mode)){sendJson(res,400,{error:"Choisis toutes, mentions ou aucune notification."});return}
          await pool.query(`INSERT INTO cmd_native_notification_prefs(guild_id,user_id,mode) VALUES($1,$2,$3)
             ON CONFLICT(guild_id,user_id) DO UPDATE SET mode=EXCLUDED.mode,updated_at=NOW()`,[guildId,String(auth.user.id),mode]);
          sendJson(res,200,{ok:true,mode});return;
        }
        sendJson(res,405,{error:"Méthode non autorisée"});return;
      }catch(e){sendJson(res,/membre/i.test(e.message)?403:400,{error:e.message});return}
    }
    if(req.method==="POST"&&url.pathname==="/api/native/mark-all-read"){
      const auth=dashboardAuth(req);
      if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{
        const data=await readFormBodyJson(req),guildId=String(data.guildId||"");
        if(!/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(guildId)){sendJson(res,400,{error:"Serveur invalide"});return}
        await requireNativeMember(auth,guildId);
        const marked=await pool.query(`INSERT INTO cmd_native_channel_reads(user_id,guild_id,channel_id,last_read_at,updated_at)
        SELECT $1,c.guild_id,c.id,NOW(),NOW() FROM cmd_native_channels c WHERE c.guild_id=$2
        ON CONFLICT(user_id,channel_id) DO UPDATE SET guild_id=EXCLUDED.guild_id,last_read_at=NOW(),updated_at=NOW()
        RETURNING channel_id`,[String(auth.user.id),guildId]);
        sendJson(res,200,{ok:true,marked:marked.rows.length});
      }catch(e){sendJson(res,/membre/i.test(e.message)?403:400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/guilds"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{sendJson(res,200,{guilds:await listNativeGuilds(auth)})}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/guilds"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,201,{guild:await createNativeGuild(auth,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(url.pathname==="/api/native/templates"&&(req.method==="GET"||req.method==="POST")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      const templates=[
        {id:"gaming",label:"Gaming"},{id:"school",label:"Club scolaire"},
        {id:"study",label:"Groupe d'étude"},{id:"friends",label:"Entre amis"},
        {id:"art",label:"Créations"},{id:"community",label:"Communauté"}
      ];
      if(req.method==="GET"){sendJson(res,200,{templates});return}
      try{
        const input=await readFormBodyJson(req);
        const requested=String(input.template||"");
        if(!templates.some(t=>t.id===requested))throw Object.assign(new Error("Modèle de serveur inconnu."),{status:400});
        const guild=await createNativeGuild(auth,{name:input.name,template:requested,isPublic:input.isPublic===true});
        sendJson(res,201,{ok:true,guild,template:requested});
      }catch(error){sendJson(res,error.status||400,{error:error.message})}
      return;
    }

    if(req.method==="GET"&&url.pathname==="/api/native/discover"){
      try{sendJson(res,200,{guilds:await discoverNativeGuilds()})}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/import"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{guild:await syncNativeFromDiscord(auth,String(body.sourceGuildId||""),body.bot||undefined)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/import-owned"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{sendJson(res,200,await importOwnedDiscordGuilds(auth))}catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/mirror-import-status"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{sendJson(res,200,await nativeMirrorImportStatus(auth))}
      catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/restore-from-mirror"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await restoreNativeServersFromMirror(auth,{offset:body.offset,limit:body.limit}))}
      catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/import-all"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{
        const out=await importOwnedDiscordGuilds(auth);
        sendJson(res,200,{imported:out.imported,skipped:out.failed,ownedCount:out.ownedCount});
      }catch(e){sendJson(res,500,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/roles/assign-batch"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await ownerAssignNativeRoleBatch(auth,body))}
      catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/roles/assign"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await ownerAssignNativeRole(auth,body))}
      catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/guild-lifecycle"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await nativeGuildLifecycle(auth,body))}
      catch(e){sendJson(res,403,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/members"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await nativeMemberList(auth,url.searchParams.get("guildId")))}
      catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/server-overview"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await updateNativeOverview(auth,body))}
      catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname.startsWith("/api/native/guild/")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{const id=url.pathname.split("/").pop();sendJson(res,200,await nativeGuildDetail(auth,id))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&/^\/api\/webhooks\/[^/]+\/[^/]+$/.test(url.pathname)){
      try{const parts=url.pathname.split('/');const message=await receiveNativeWebhook(pool,parts[3],parts[4],await readFormBodyJson(req));sendJson(res,200,message)}catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/webhooks/delete"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req),guildId=String(body.guildId||"");await requireNativeAdmin(auth,guildId);sendJson(res,200,await deleteNativeWebhook(pool,guildId,String(body.id||"")))}catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if((req.method==="GET"||req.method==="POST")&&url.pathname==="/api/native/webhooks"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const body=req.method==="POST"?await readFormBodyJson(req):null,guildId=String(body?.guildId||url.searchParams.get("guildId")||"");await requireNativeAdmin(auth,guildId);
        const result=body?await createNativeWebhook(pool,{guildId,channelId:String(body.channelId||""),name:body.name,userId:String(auth.user.id),baseUrl}):await listNativeWebhooks(pool,guildId);
        sendJson(res,body?201:200,result);
      }catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/restore-mirror"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{sendJson(res,200,await restoreNativeMirrorBackups(auth))}
      catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/cmd/translate-message"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion CMD Sphere requise"});return}
      try{
        const body=await readFormBodyJson(req);
        const translated=await freeMessageTranslation({
          userId:String(auth.user.id),text:String(body.text||""),
          target:String(body.target||"fr"),source:String(body.source||"auto")
        });
        sendJson(res,200,translated);
      }catch(error){sendJson(res,error.status||503,{error:error.message})}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/history"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const guildId=String(url.searchParams.get("guildId")||""),channelId=String(url.searchParams.get("channelId")||""),
          before=String(url.searchParams.get("before")||""),limit=Math.max(1,Math.min(100,Number(url.searchParams.get("limit")||100)));
        sendJson(res,200,await importedDiscordHistory(auth,guildId,channelId,{before,limit}));
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }

    if(req.method==="GET"&&url.pathname==="/api/native/message-controls"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await nativeMessageActionAccess(auth,url.searchParams.get("guildId")||""))}
      catch(e){sendJson(res,e.status||403,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/member-profile"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,{profile:await nativeMemberPublicCard(auth,url.searchParams.get("guildId")||"",url.searchParams.get("userId")||"")})}
      catch(e){sendJson(res,e.status||403,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/messages/edit"){const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}try{sendJson(res,200,await editOwnNativeMessage(auth,await readFormBodyJson(req)))}catch(e){sendJson(res,e.status||400,{error:e.message})}return;}
    if(req.method==="POST"&&url.pathname==="/api/native/messages/delete"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await deleteOwnOrOwnerNativeMessage(auth,await readFormBodyJson(req)))}
      catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(url.pathname==="/api/native/forum-thread"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const input=req.method==="GET"?{
          guildId:url.searchParams.get("guildId"),channelId:url.searchParams.get("channelId"),messageId:url.searchParams.get("messageId")
        }:await readFormBodyJson(req);
        const guildId=String(input.guildId||""),channelId=String(input.channelId||""),messageId=String(input.messageId||"");
        const channel=await nativeTextChannel(auth,guildId,channelId);
        if(req.method==="GET"){
          sendJson(res,200,await getForumThreadState(pool,guildId,channel,messageId));return;
        }
        await requireNativePermission(auth,guildId,"manageChannels");
        sendJson(res,200,await setForumThreadState(pool,guildId,channel,messageId,input));
      }catch(error){sendJson(res,error.status||403,{error:error.message})}
      return;
    }
    if(url.pathname==="/api/forums/tags"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const lookup=async(guildId,channelId)=>{
          const found=await pool.query("SELECT id,type,guild_id FROM cmd_native_channels WHERE guild_id=$1 AND (id::text=$2 OR source_channel_id=$2) LIMIT 1",[guildId,channelId]);
          return found.rows[0]||null;
        };
        if(req.method==="GET"){
          const gid=String(url.searchParams.get("guildId")||""),cid=String(url.searchParams.get("channelId")||"");
          sendJson(res,200,await getCmdForumSettings(pool,auth,gid,cid,lookup,requireNativeMember));return;
        }
        sendJson(res,200,await setCmdForumSettings(pool,auth,await readFormBodyJson(req),lookup,requireNativePermission));
      }catch(error){sendJson(res,error.status||400,{error:error.message})}return;
    }
    if(url.pathname==="/api/messages/reminders"&&["GET","POST","DELETE"].includes(req.method)){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        if(req.method==="GET"){sendJson(res,200,await listCmdMessageReminders(pool,auth));return}
        const input=await readFormBodyJson(req);
        if(req.method==="POST"){sendJson(res,201,await createCmdMessageReminder(pool,auth,input,nativeTextChannel));return}
        sendJson(res,200,await cancelCmdMessageReminder(pool,auth,input.id));
      }catch(e){sendJson(res,e.status||400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/messages"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const guildId=String(url.searchParams.get("guildId")||""),channelId=String(url.searchParams.get("channelId")||""),before=String(url.searchParams.get("before")||""),limit=Math.max(1,Math.min(100,Number(url.searchParams.get("limit")||100)));
        const native=await nativeChannelMessages(auth,guildId,channelId,{before,limit});
        if(!before&&url.searchParams.get("includeArchive")==="1"){
          try{
            const archived=await importedDiscordHistory(auth,guildId,channelId,{limit});
            const merged=[...native.messages,...archived.messages.map(m=>({
              ...m,id:String(m.id),content:String(m.content||""),timestamp:m.timestamp||m.created_at||null,
              author:m.author||{id:String(m.author_id||""),username:String(m.username||"Discord"),avatar:null},
              attachments:Array.isArray(m.attachments)?m.attachments:[],archived:true
            }))];
            const seen=new Set();
            native.messages=merged.filter(m=>{if(seen.has(String(m.id)))return false;seen.add(String(m.id));return true})
              .sort((a,b)=>Date.parse(b.timestamp||0)-Date.parse(a.timestamp||0)).slice(0,limit);
            native.hasMore=native.hasMore||archived.hasMore;
            native.importedArchive=true;
          }catch(error){native.archiveNotice=error.message}
        }
        sendJson(res,200,native);
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/messages/forward"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,201,await forwardNativeTextMessage(auth,await readFormBodyJson(req)))}
      catch(error){sendJson(res,error.status||400,{error:error.message,retryAfter:error.retryAfter||undefined})}
      return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/messages"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readNativeMessageBodyJson(req);sendJson(res,201,await sendNativeChannelMessage(auth,body))}catch(e){sendJson(res,e.status||400,{error:e.message,retryAfter:e.retryAfter||undefined})}return;
    }
    if(url.pathname==="/api/native/verification"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const input=req.method==="GET"?null:await readFormBodyJson(req);
        const guildId=String(input?.guildId||url.searchParams.get("guildId")||"");
        await requireNativeMember(auth,guildId);
        if(req.method==="GET"){sendJson(res,200,await getCmdServerVerification(pool,guildId));return}
        await requireNativeOwner(auth,guildId);
        sendJson(res,200,await setCmdServerVerification(pool,guildId,input?.level));
      }catch(error){sendJson(res,error.status||403,{error:error.message})}return;
    }
    if(url.pathname==="/api/native/slowmode"&&(req.method==="GET"||req.method==="PATCH")){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        if(req.method==="GET"){
          const guildId=String(url.searchParams.get("guildId")||""),channelId=String(url.searchParams.get("channelId")||"");
          const ch=await nativeTextChannel(auth,guildId,channelId);
          sendJson(res,200,{guildId,channelId:String(ch.id),cooldownSeconds:Number(ch.slowmode_seconds||0)});return;
        }
        const input=await readFormBodyJson(req),guildId=String(input.guildId||""),channelId=String(input.channelId||"");
        await requireNativePermission(auth,guildId,"manageChannels");
        const seconds=parseSlowmodeSeconds(input.cooldownSeconds);
        const updated=await pool.query("UPDATE cmd_native_channels SET slowmode_seconds=$3 WHERE guild_id=$1 AND (id::text=$2 OR source_channel_id=$2) AND type IN ('text','announcement','forum','media') RETURNING id,slowmode_seconds",[guildId,channelId,seconds]);
        if(!updated.rows[0]){sendJson(res,404,{error:"Salon texte introuvable."});return}
        sendJson(res,200,{ok:true,guildId,channelId:String(updated.rows[0].id),cooldownSeconds:Number(updated.rows[0].slowmode_seconds)});
      }catch(error){sendJson(res,error.status||403,{error:error.message})}
      return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/action"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await applyNativeStructureAction(auth,body))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/sync"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{guild:await syncNativeGuildById(auth,String(body.nativeGuildId||""))})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/profile"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{profile:await updateNativeProfile(auth,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/server-identity"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await updateNativeServerIdentity(auth,body))}
      catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/server-style"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{server:await updateNativeServerStyle(auth,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/role-style"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{role:await updateNativeRoleStyle(auth,body)})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dashboard/structure"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{const guildId=url.searchParams.get("guildId"),bot=url.searchParams.get("bot")||undefined;requireGuild(auth,guildId);const chosen=await resolveBot(auth,guildId,bot);sendJson(res,200,{bot:chosen,botName:bots[chosen].label,...await backend(chosen,"structure",{guildId})})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/bot-invites"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await knownBotInvites())}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/bots/invite-url"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,{url:genericBotInviteUrl(body.clientId,body.permissions||"0")})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dashboard/extras"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const guildId=String(url.searchParams.get("guildId")||""),preferred=String(url.searchParams.get("bot")||"")||undefined;requireGuild(auth,guildId);const bot=await resolveBot(auth,guildId,preferred);const data=await backend(bot,"extras",{guildId});sendJson(res,200,{bot,botName:bots[bot].label,...data})}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dashboard/bots"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{sendJson(res,200,await dashboardBots(auth,String(url.searchParams.get("guildId")||"")))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/native/integrations"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const guildId=String(url.searchParams.get("guildId")||"");await requireNativeAdmin(auth,guildId);
        const detail=await nativeGuildDetail(auth,guildId),stored=await pool.query('SELECT snapshot,synced_at FROM cmd_discord_mirror_guilds WHERE user_id=$1 AND guild_id=$2 LIMIT 1',[String(auth.user.id),String(detail.guild.source_discord_id||"")]);
        sendJson(res,200,{snapshot:stored.rows[0]?.snapshot||{},syncedAt:stored.rows[0]?.synced_at||null});
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/native/integrations/import"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{const body=await readFormBodyJson(req);sendJson(res,200,await importNativeIntegrations(auth,String(body.nativeGuildId||"")))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dashboard/webhooks"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const all=url.searchParams.get("all")==="1";
        if(all){sendJson(res,200,await dashboardAllWebhooks(auth));return}
        const guildId=String(url.searchParams.get("guildId")||""),preferred=String(url.searchParams.get("bot")||"")||undefined;
        sendJson(res,200,await dashboardWebhooks(auth,guildId,preferred));
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/mirror/start"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{sendJson(res,202,await startMirrorJob(auth))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/mirror/status"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{sendJson(res,200,await mirrorStatus(auth,url.searchParams.get("jobId")||""))}catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="GET"&&url.pathname==="/api/dashboard/messages"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      try{
        const guildId=String(url.searchParams.get("guildId")||""),channelId=String(url.searchParams.get("channelId")||""),before=String(url.searchParams.get("before")||""),preferred=String(url.searchParams.get("bot")||"")||undefined,limit=Math.max(1,Math.min(100,Number(url.searchParams.get("limit")||100)));
        requireGuild(auth,guildId);
        const first=await resolveBot(auth,guildId,preferred),args={guildId,channelId,before,limit};
        let chosen=first, data=await backend(first,"messages",args);
        // Try another already-installed CMD bot only when the selected bot returns redacted message bodies.
        // No credentials are changed and the same user's guild authorization still applies.
        const readable=m=>Boolean(String(m?.content||"").trim()||(m?.embeds||[]).length||(m?.attachments||[]).length||(m?.stickers||[]).length||(m?.components||[]).length||m?.poll);
        const empty=(data.messages||[]).length>0&&!(data.messages||[]).some(readable);
        const cacheKey=String(auth.user.id)+":"+guildId+":"+channelId;
        const cache=discordMessageFallbackCache.get(cacheKey);
        if(empty&&(!cache||cache.until<Date.now())){
          const installed=await installedEverywhere(auth);
          const guild=(installed.guilds||[]).find(g=>String(g.id)===String(guildId));
          for(const candidate of (guild?.availableBots||[])){
            if(candidate.id===first)continue;
            try{
              const alternative=await backend(candidate.id,"messages",args);
              if((alternative.messages||[]).some(readable)){
                const extra=new Map((alternative.messages||[]).map(m=>[String(m.id),m]));
                data={...data,messages:(data.messages||[]).map(m=>{
                  const n=extra.get(String(m.id));return n&&readable(n)&&!readable(m)?n:m;
                })};
                chosen=candidate.id;break;
              }
            }catch{} // Another bot may lack View Channel or Read Message History permission.
          }
          discordMessageFallbackCache.set(cacheKey,{until:Date.now()+(chosen===first?120000:600000)});
          if(discordMessageFallbackCache.size>1000)discordMessageFallbackCache.clear();
        }
        // Restore readable archived content when a bot returns redacted messages.
        // Read only the requesting user's saved copy, and never change the Discord source.
        let recoveredFromArchive=0,archiveWarning=null;
        if(pool)try{
          const ids=(data.messages||[]).map(m=>String(m.id||"")).filter(x=>/^\d{15,22}$/.test(x));
          if(ids.length){
            const saved=await pool.query(
              "SELECT message_id,data FROM cmd_discord_mirror_messages WHERE user_id=$1 AND guild_id=$2 AND channel_id=$3 AND message_id=ANY($4::text[])",
              [String(auth.user.id),guildId,channelId,ids]
            );
            const archived=new Map(saved.rows.map(r=>[String(r.message_id),r.data]));
            data.messages=(data.messages||[]).map(m=>{
              const old=archived.get(String(m.id));
              if(!readable(m)&&old&&readable(old)){recoveredFromArchive++;return {...m,...old,id:String(m.id)}}
              return m;
            });
          }
          // If the bot sees no messages but an archive exists, show the saved page
          // instead of a blank view. This applies only to the first page.
          if(!before&&!(data.messages||[]).length){
            const saved=await pool.query(
              "SELECT data,message_id FROM cmd_discord_mirror_messages WHERE user_id=$1 AND guild_id=$2 AND channel_id=$3 ORDER BY message_timestamp DESC NULLS LAST,message_id DESC LIMIT $4",
              [String(auth.user.id),guildId,channelId,limit+1]
            );
            if(saved.rows.length){
              const page=saved.rows.slice(0,limit);
              data={...data,messages:page.map(r=>({...r.data,id:String(r.message_id)})),hasMore:saved.rows.length>limit,nextBefore:page.length?String(page[page.length-1].message_id):null,archiveFallback:true};
              recoveredFromArchive=page.filter(r=>readable(r.data)).length;
            }
          }
        }catch(e){archiveWarning="Archive Discord impossible à consulter : "+e.message}
        if(pool)try{await mirrorStoreMessagePage(auth,guildId,channelId,data.messages||[])}catch(e){archiveWarning="Messages affichés, mais sauvegarde CMD Sphere indisponible."}
        await mirrorHydrateMedia(data.messages||[]);
        sendJson(res,200,{bot:chosen,botName:bots[chosen].label,contentRestrictionSuspected:empty&&!(data.messages||[]).some(readable),archiveWarning,recoveredFromArchive,...data});
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }
    if(req.method==="POST"&&url.pathname==="/api/dashboard/action"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion au service externe requise"});return}
      try{
        const raw=await readFormBodyJson(req),guildId=String(raw.guildId||"");requireGuild(auth,guildId);
        const allowed=new Set(["create_category","create_channel","update_channel","delete_channel","create_role","update_role","delete_role","set_channel_permissions","send_message","create_webhook"]);
        if(!allowed.has(String(raw.action||"")))throw new Error("Action non autorisée.");
        if(String(raw.action)==="send_message"){sendJson(res,200,await dashboardSendMessage(auth,raw));return}
        const chosen=await resolveBot(auth,guildId,raw.bot),out=await backend(chosen,"action",{body:raw});
        sendJson(res,200,{bot:chosen,botName:bots[chosen].label,...out});
      }catch(e){sendJson(res,400,{error:e.message})}return;
    }

    if(req.method==="GET"&&url.pathname.startsWith("/invite/")){
      const code=safeText(url.pathname.split("/").pop(),80),auth=dashboardAuth(req);
      if(!auth){redirect(res,baseUrl+"/dashboard-login?next="+encodeURIComponent("/invite/"+code));return}
      try{
        const g=await previewNativeInvite(pool,code);
        const title=escHtml(String(g.name||"Serveur CMD Sphere"));
        const escapedCode=escHtml(code),total=Math.max(0,Number(g.member_count||0));
        // Never join on GET or expose other communities. Only the invited guild is shown.
        html(res,'<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no"><title>Rejoindre '+title+' · CMD Sphere</title><style>*{box-sizing:border-box}body{min-height:100dvh;margin:0;background:linear-gradient(150deg,#170925,#241534,#080914);color:#f6f2f9;display:flex;align-items:center;justify-content:center;padding:22px;font-family:system-ui}main{width:min(440px,100%);border-radius:23px;border:1px solid #aa76da55;background:#261832;padding:28px 23px;text-align:center;box-shadow:0 24px 90px #0006}h1{font-size:25px;overflow-wrap:anywhere}p{color:#c9bbd4;line-height:1.6}button{width:100%;min-height:53px;border:0;border-radius:13px;background:#9147ce;color:#fff;font-size:16px;font-weight:850;cursor:pointer}a{color:#d5b4f1;display:block;margin-top:22px;text-decoration:none}.icon{font-size:42px}.muted{font-size:12px;color:#a99fb1}</style></head><body><main><div class="icon">👥</div><h1>Rejoindre '+title+'</h1><p>'+total+' membre(s) · Invitation CMD Sphere</p><p>En rejoignant ce serveur, tu accèdes uniquement à ses salons. Les autres serveurs restent privés.</p><form method="post" action="/servers/join"><input type="hidden" name="invite" value="'+escapedCode+'"><button type="submit">Rejoindre ce serveur</button></form><a href="/dashboard">Annuler</a><p class="muted">Aucune inscription aux autres serveurs ne sera effectuée.</p></main></body></html>');
      }catch(e){html(res,'<!doctype html><meta charset="utf-8"><title>Invitation CMD Sphere</title><body style="font-family:system-ui;background:#090b12;color:white;padding:40px"><h1>Invitation CMD Sphere</h1><p>'+escHtml(String(e.message||"Invitation invalide."))+'</p><a href="/dashboard" style="color:#a78bfa">Retour</a></body>',e.status||400)}
      return;
    }
        if(req.method==="GET"&&url.pathname==="/manifest.webmanifest"){
      sendJson(res,200,{id:"/dashboard",name:"CMD Sphere",short_name:"CMD Sphere",description:"Communautés CMD",start_url:"/dashboard",scope:"/",display:"standalone",orientation:"any",background_color:"#070910",theme_color:"#12051f",icons:[{src:"/pwa-icon-192.png?v="+cmdPwaRuntimeVersion,sizes:"192x192",type:"image/png",purpose:"any"},{src:"/pwa-icon-512.png?v="+cmdPwaRuntimeVersion,sizes:"512x512",type:"image/png",purpose:"any"},{src:"/pwa-icon-512.png?v="+cmdPwaRuntimeVersion,sizes:"512x512",type:"image/png",purpose:"maskable"},{src:"/pwa-icon-512.png?v="+cmdPwaRuntimeVersion,sizes:"512x512",type:"image/png",purpose:"any"}]},{"content-type":"application/manifest+json","cache-control":"no-cache"});return;
    }
    if(req.method==="GET"&&url.pathname==="/api/pwa/version"){
      sendJson(res,200,{version:cmdPwaRuntimeVersion});return;
    }
    if((req.method==="GET"||req.method==="HEAD")&&url.pathname==="/cmd-pwa-update.js"){
      cmdPwaUpdaterAsset(req,res);return;
    }
    if(req.method==="GET"&&/^\/pwa-icon-(180|192|512)\.png$/.test(url.pathname)){
      if(!cmdPwaSourceB64){res.writeHead(404).end("CMD Sphere icon not configured");return}
      const size=Number(url.pathname.match(/-(180|192|512)\./)?.[1]||192);
      try{
        if(!cmdPwaPngCache.has(size))cmdPwaPngCache.set(size,cmdSphereRoundPwaIcon(Buffer.from(cmdPwaSourceB64,"base64"),size));
        const data=await cmdPwaPngCache.get(size);
        res.writeHead(200,{"content-type":"image/png","cache-control":"public,max-age=3600,must-revalidate","x-content-type-options":"nosniff"});res.end(data);
      }catch(error){cmdPwaPngCache.delete(size);res.writeHead(500).end("CMD Sphere icon conversion unavailable");}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/favicon.ico"){
      const input=cmdPwaSourceB64;
      if(!input){res.writeHead(404,{"content-type":"text/plain"}).end("CMD Sphere icon not configured");return}
      try{
        const png=await cmdSphereRoundPwaIcon(Buffer.from(input,"base64"),48);
        const ico=Buffer.alloc(22);ico.writeUInt16LE(1,2);ico.writeUInt16LE(1,4);ico[6]=48;ico[7]=48;ico.writeUInt16LE(1,10);ico.writeUInt16LE(32,12);ico.writeUInt32LE(png.length,14);ico.writeUInt32LE(22,18);
        res.writeHead(200,{"content-type":"image/x-icon","cache-control":"public,max-age=3600","x-content-type-options":"nosniff"});res.end(Buffer.concat([ico,png]));
      }catch(error){res.writeHead(500).end("CMD Sphere ICO generation error")}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/app-icon.webp"){
      if(!iconB64){res.writeHead(404).end("icon missing");return}res.writeHead(200,{"content-type":"image/webp","cache-control":"public,max-age=86400"});res.end(Buffer.from(iconB64,"base64"));return;
    }
    if(req.method==="GET"&&url.pathname==="/brand-logo.webp"){
      if(!logoB64){res.writeHead(404).end("logo missing");return}res.writeHead(200,{"content-type":"image/webp","cache-control":"public,max-age=86400"});res.end(Buffer.from(logoB64,"base64"));return;
    }
    if(req.method==="GET"&&url.pathname==="/app-icon.png"){
      if(!cmdPwaSourceB64){res.writeHead(404).end("icon missing");return}
      try{const png=await cmdSphereRoundPwaIcon(Buffer.from(cmdPwaSourceB64,"base64"),192);res.writeHead(200,{"content-type":"image/png","cache-control":"public,max-age=3600"});res.end(png)}catch{res.writeHead(500).end("Icon conversion error")}return;
    }
    if(req.method==="GET"&&url.pathname==="/brand-logo.png"){
      if(!logoB64){res.writeHead(404).end("logo missing");return}res.writeHead(200,{"content-type":"image/webp","cache-control":"public,max-age=86400"});res.end(Buffer.from(logoB64,"base64"));return;
    }
    if(req.method==="GET"&&url.pathname==="/sw.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store"});res.end(readFileSync(new URL("./notification-sw.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-ai-ui.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-ai-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/api/cmd-ai/status"){
      if(!dashboardAuth(req)){sendJson(res,401,{error:"Connexion requise"});return}
      sendJson(res,200,{ok:true,mode:aiMode(),free:true,features:["blagues","aide CMD Sphere","recettes","heure","météo","définitions","génération d’images (selon fournisseur)","lecture des photos","correction de fichiers texte et code","retouches photo de base"],advancedAvailable:aiMode()!=="local",imageAvailable:cmdImageGenerationConfigured()});return;
    }
    if(req.method==="POST"&&url.pathname==="/api/cmd-ai"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      if(!allowRequest(auth.user.id)){sendJson(res,429,{error:"Trop de messages. Attends une minute avant de réessayer."});return}
      try{
        let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>16000){sendJson(res,413,{error:"Message trop long"});return}chunks.push(chunk)}
        const body=JSON.parse(Buffer.concat(chunks).toString("utf8")||"{}");
        if(typeof body.message!=="string"||!body.message.trim()){sendJson(res,400,{error:"Écris une question."});return}
        const result=await answerCMD(body.message,body.history);
        sendJson(res,200,result);
      }catch(e){sendJson(res,400,{error:"La demande n’a pas pu être traitée."})}
      return;
    }
    if(req.method==="POST"&&url.pathname==="/api/cmd-ai/image"){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      if(!allowRequest(auth.user.id)){sendJson(res,429,{error:"Trop de demandes. Réessaie dans une minute."});return}
      try{
        let total=0;const chunks=[];for await(const chunk of req){total+=chunk.length;if(total>4096){sendJson(res,413,{error:"Description trop longue."});return}chunks.push(chunk)}
        const body=JSON.parse(Buffer.concat(chunks).toString("utf8")||"{}");
        const generated=await cmdGenerateSharedImage(auth.user.id,body.prompt);
        sendJson(res,200,{ok:true,...generated});
      }catch(e){sendJson(res,e.status||503,{error:e.message||"Génération indisponible"})}return;
    }
    // The signed-in member explicitly supplies each ephemeral file/photo.
    if(req.method==="POST"&&["/api/cmd-ai/file","/api/cmd-ai/photo","/api/cmd-ai/photo/edit"].includes(url.pathname)){
      const auth=dashboardAuth(req);if(!auth){sendJson(res,401,{error:"Connexion requise"});return}
      if(!allowRequest(auth.user.id)){sendJson(res,429,{error:"Trop de demandes. Attends un moment."});return}
      const isPhoto=url.pathname.includes("/photo"),limit=isPhoto?4200000:46000;
      try{
        const chunks=[];let total=0;
        for await(const chunk of req){total+=chunk.length;if(total>limit){sendJson(res,413,{error:isPhoto?"Photo trop volumineuse (3 Mo maximum).":"Fichier texte trop volumineux."});return}chunks.push(chunk)}
        const body=JSON.parse(Buffer.concat(chunks).toString("utf8")||"{}");
        const result=url.pathname==="/api/cmd-ai/file"
          ?await cmdReviewAttachment({filename:body.filename,content:body.content,instruction:body.instruction})
          :url.pathname==="/api/cmd-ai/photo/edit"
          ?await cmdRetouchPhoto({imageData:body.imageData,instruction:body.instruction})
          :await cmdAnalyzePhoto({imageData:body.imageData,instruction:body.instruction});
        sendJson(res,200,{ok:true,...result});
      }catch(error){sendJson(res,error?.status||503,{error:String(error?.message||"Fichier indisponible").slice(0,400)})}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/bulk-sync.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store"});res.end(readFileSync(new URL("./bulk-sync.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-developer-portal-client.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-developer-portal-client.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-developer-portal.css"){
      res.writeHead(200,{"content-type":"text/css; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-developer-portal.css",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-developer.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-developer.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-message-translate.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-message-translate.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-unicode-emojis.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-unicode-emojis.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&(url.pathname==="/cmd-chat-polish.js"||url.pathname==="/cmd-chat-polish.css")){
      const css=url.pathname.endsWith(".css");
      res.writeHead(200,{"content-type":css?"text/css; charset=utf-8":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL(css?"./cmd-chat-polish.css":"./cmd-chat-polish.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-touch-organizer.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-touch-organizer.js",import.meta.url),"utf8"));return;}

    if(req.method==="GET"&&url.pathname==="/cmd-streamer-mode-ui.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-streamer-mode-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-sensitive-media-ui.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-sensitive-media-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-message-forward-ui.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-message-forward-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-social-privacy-ui.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-social-privacy-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-message-reminders-ui.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-message-reminders-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-social-message-actions.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-social-message-actions.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-message-polish.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-message-polish.js",import.meta.url),"utf8"));return;}
    if(req.method==="GET"&&url.pathname==="/cmd-profile-premium.css"){res.writeHead(200,{"content-type":"text/css; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-profile-premium.css",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-page-position.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-page-position.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-profile-live-preview.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-profile-live-preview.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-profile-premium.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-profile-premium.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-profile/crystals.svg"){res.writeHead(200,{"content-type":"image/svg+xml","cache-control":"public, max-age=86400","x-content-type-options":"nosniff","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'"});res.end(readFileSync(new URL("./cmd-premium-crystals.svg",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&url.pathname==="/cmd-profile-3d.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-profile-3d.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&(url.pathname==="/cmd-promo-studio.js"||url.pathname==="/cmd-promo-studio.css"||url.pathname==="/cmd-gif-encoder.js"||url.pathname==="/cmd-profile-scene.js"||url.pathname==="/cmd-profile-scene.css")){
      const css=url.pathname.endsWith(".css");res.writeHead(200,{"content-type":css?"text/css; charset=utf-8":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL(url.pathname.startsWith("/cmd-profile-scene.")?(css?"./cmd-profile-scene.css":"./cmd-profile-scene.js"):css?"./cmd-promo-studio.css":url.pathname==="/cmd-gif-encoder.js"?"./cmd-gif-encoder.js":"./cmd-promo-studio.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-emoji-uploader.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-emoji-uploader.js",import.meta.url),"utf8"));return}
    if(req.method==="GET"&&(url.pathname==="/cmd-emoji-picker-v2.js"||url.pathname==="/cmd-emoji-picker-v2.css")){
      const css=url.pathname.endsWith(".css");
      res.writeHead(200,{"content-type":css?"text/css; charset=utf-8":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL(css?"./cmd-emoji-picker-v2.css":"./cmd-emoji-picker-v2.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-pull-refresh.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-pull-refresh.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-hosting-panel.js"){res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./cmd-hosting-panel.js",import.meta.url),"utf8"));return;}
    if(req.method==="GET"&&url.pathname==="/cmd-role-wizard.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-role-wizard.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-server-manager.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-server-manager.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-server-manager.css"){
      res.writeHead(200,{"content-type":"text/css; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./cmd-server-manager.css",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/discord-native-layout.css"){
      res.writeHead(200,{"content-type":"text/css; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
      res.end(readFileSync(new URL("./discord-native-layout.css",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-settings.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./settings-ui.js",import.meta.url),"utf8"));return;
    }
    if(req.method==="GET"&&url.pathname==="/notification-client.js"){
      res.writeHead(200,{"content-type":"application/javascript; charset=utf-8","cache-control":"no-store"});res.end(readFileSync(new URL("./notification-client.js",import.meta.url),"utf8"));return;
    }

    // Individually authored CMD Sphere high-definition vector backgrounds (1080×1920).
    if(req.method==="GET"&&/^\/universe\/v1\/hd-[a-z0-9-]+\.svg$/.test(url.pathname)){
      try{const art=readFileSync(new URL("./public"+url.pathname,import.meta.url));res.writeHead(200,{"content-type":"image/svg+xml","cache-control":"public,max-age=86400","content-security-policy":"default-src 'none'; style-src 'unsafe-inline'","x-content-type-options":"nosniff"});res.end(art)}catch{res.writeHead(404).end("Fond introuvable")}return;
    }
    // CMD Sphere restored landscape catalogue — separate from existing v1 imagery.
    if(req.method==="GET"&&/^\/cmd-restored-fonds\/[a-z0-9_]+\.webp$/.test(url.pathname)){
      try{const img=readFileSync(new URL("./public"+url.pathname,import.meta.url));
        res.writeHead(200,{"content-type":"image/webp","cache-control":"public,max-age=31536000,immutable","x-content-type-options":"nosniff"});res.end(img);
      }catch(error){sendJson(res,404,{error:"Fond supplémentaire introuvable"});}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-restored-fonds/manifest.json"){
      try{const data=readFileSync(new URL("./public/cmd-restored-fonds/manifest.json",import.meta.url),"utf8");
        res.writeHead(200,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(data);
      }catch(error){sendJson(res,404,{error:"Catalogue de fonds indisponible"});}
      return;
    }
    // Enhanced display assets are separate from all original v1/v3 files.
    // Strict path patterns and safe fallback mean an original can never be deleted by this route.
    if(req.method==="GET"&&(
      /^\/universe\/v2\/(?:thumbs\/)?(pet|vehicle|home|scene)-[0-9]{3}\.webp$/.test(url.pathname)||
      /^\/avatars\/v4\/(?:thumbs\/)?avatar-(0[1-9]|[1-5][0-9]|6[0-8])\.webp$/.test(url.pathname)
    )){
      try{
        const picture=readFileSync(new URL("./public"+url.pathname,import.meta.url));
        res.writeHead(200,{"content-type":"image/webp","cache-control":"public, max-age=31536000, immutable","x-content-type-options":"nosniff"});
        res.end(picture);
      }catch(error){sendJson(res,404,{error:"Version d'affichage indisponible"});}
      return;
    }
    if(req.method==="GET"&&url.pathname==="/cmd-display-quality-report.json"){
      try{const result=readFileSync(new URL("./public/cmd-display-quality-report.json",import.meta.url),"utf8");
          res.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});res.end(result);
      }catch{sendJson(res,404,{error:"Rapport indisponible"});}
      return;
    }
    // Versioned individual avatar assets: strict filenames prevent traversal.
    if(req.method==="GET"&&/^\/universe\/v1\/(pet|vehicle|home|scene)-[0-9]{3}\.(png|webp)$/.test(url.pathname)){
      try{const image=readFileSync(new URL("./public"+url.pathname,import.meta.url));res.writeHead(200,{"content-type":url.pathname.endsWith(".webp")?"image/webp":"image/png","cache-control":"public, max-age=31536000, immutable","x-content-type-options":"nosniff"});res.end(image)}catch(e){sendJson(res,404,{error:"Image introuvable"})}return;
    }
    if(req.method==="GET"&&/^\/avatars\/v3\/avatar-(0[1-9]|[1-5][0-9]|6[0-8])\.png$/.test(url.pathname)){
      try{
        const image=readFileSync(new URL("./public"+url.pathname,import.meta.url));
        res.writeHead(200,{"content-type":url.pathname.endsWith(".webp")?"image/webp":"image/png","cache-control":"public, max-age=31536000, immutable","x-content-type-options":"nosniff"});res.end(image);
      }catch(e){sendJson(res,404,{error:"Avatar introuvable"})}
      return;
    }
    if(req.method==="GET"&&/^\/catalogue\/(avatar|hair|beard|top|bottom|coat|hat|glasses|piercing-ear|piercing-nose|piercing-brow|piercing-lip|scenes|pets|vehicles|homes|catalogue-vestes|catalogue-chapeaux|catalogue-lunettes|catalogue-cheveux|catalogue-barbes|catalogue-piercings|avatar-collection-212|avatar-68-final)\.b64\.txt$/.test(url.pathname)){try{res.writeHead(200,{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=86400","x-content-type-options":"nosniff"});res.end(readFileSync(new URL("./public"+url.pathname,import.meta.url),"utf8"))}catch(e){sendJson(res,404,{error:"Image introuvable"})}return;}
    if(req.method==="GET"&&url.pathname==="/health"){
      sendJson(res,200,{ok:true,name:"CMD Sphere MCP",oauth:true,bots:Object.values(bots).map(x=>x.label)});return;
    }

    if(req.method==="GET"&&url.pathname==="/.well-known/oauth-protected-resource"){
      sendJson(res,200,{resource,authorization_servers:[issuer],scopes_supported:[readScope,writeScope],resource_documentation:baseUrl+"/"});return;
    }
    if(req.method==="GET"&&(url.pathname==="/.well-known/oauth-authorization-server"||url.pathname==="/.well-known/openid-configuration")){
      sendJson(res,200,{
        issuer,
        authorization_endpoint:issuer+"/oauth/authorize",
        token_endpoint:issuer+"/oauth/token",
        response_types_supported:["code"],
        grant_types_supported:["authorization_code","refresh_token"],
        code_challenge_methods_supported:["S256"],
        token_endpoint_auth_methods_supported:["none"],
        scopes_supported:[readScope,writeScope],
        client_id_metadata_document_supported:true,
        authorization_response_iss_parameter_supported:true
      });return;
    }

    if(req.method==="GET"&&url.pathname==="/oauth/authorize"){
      const responseType=url.searchParams.get("response_type"),clientId=url.searchParams.get("client_id"),redirectUri=url.searchParams.get("redirect_uri"),state=url.searchParams.get("state")||"",challenge=url.searchParams.get("code_challenge"),method=url.searchParams.get("code_challenge_method"),requestedResource=url.searchParams.get("resource")||resource;
      if(responseType!=="code"||!clientId||!redirectUri||!challenge||method!=="S256"){if(redirectUri)oauthErrorRedirect(res,redirectUri,state,"invalid_request","Paramètres OAuth incomplets.");else sendJson(res,400,{error:"invalid_request"});return}
      try{validateChatGPTClient(clientId,redirectUri)}catch(e){sendJson(res,400,{error:"invalid_client",error_description:e.message});return}
      if(requestedResource!==resource){oauthErrorRedirect(res,redirectUri,state,"invalid_target","Ressource OAuth invalide.");return}
      const scope=parseScopes(url.searchParams.get("scope"));
      const tx=signPayload({typ:"oauth_tx",exp:0,clientId,redirectUri,oauthState:state,codeChallenge:challenge,scope,resource});
      const bridge=new URL(bridgeLoginUrl);bridge.searchParams.set("bridge",baseUrl);bridge.searchParams.set("bridge_state",tx);redirect(res,bridge);return;
    }

    if(req.method==="GET"&&url.pathname==="/auth/discord-bridge"){
      try{
        const tx=verifySigned(url.searchParams.get("state"));
        const identity=verifyDiscordBridge(url.searchParams.get("token"));
        if(tx.typ==="dashboard_tx"){
          const authData=await resolveDiscordAccount(identity,tx.linkAccountId||null);
          // Le tableau de bord déclenche l'import en arrière-plan avec son retour visible.
          // Ne jamais bloquer le callback OAuth pendant l'import des dizaines de serveurs.
          const session=sessionPayload(authData);
          res.writeHead(302,{Location:(String(tx.next||"/dashboard").startsWith("/")?baseUrl+String(tx.next):baseUrl+"/dashboard"),"set-cookie":dashboardCookie(session),"cache-control":"no-store, no-cache, must-revalidate","pragma":"no-cache","expires":"0"});res.end();return;
        }
        if(tx.typ!=="oauth_tx")throw new Error("Transaction OAuth invalide.");
        const authData=await resolveDiscordAccount(identity,null);
        const code=signPayload({typ:"auth_code",exp:Date.now()+90*1000,clientId:tx.clientId,redirectUri:tx.redirectUri,codeChallenge:tx.codeChallenge,scope:tx.scope,resource:tx.resource,user:authData.user,guildIds:authData.guildIds});
        const callback=new URL(tx.redirectUri);callback.searchParams.set("code",code);if(tx.oauthState)callback.searchParams.set("state",tx.oauthState);callback.searchParams.set("iss",issuer);redirect(res,callback);
      }catch(e){sendJson(res,400,{error:"oauth_bridge_failed",error_description:e.message})}
      return;
    }

    if(req.method==="POST"&&url.pathname==="/oauth/token"){
      const form=await readForm(req),grant=form.get("grant_type"),clientId=form.get("client_id"),requestedResource=form.get("resource")||resource;
      if(requestedResource!==resource){sendJson(res,400,{error:"invalid_target"});return}
      if(grant==="authorization_code"){
        try{
          const data=verifySigned(form.get("code"));if(data.typ!=="auth_code")throw new Error("Code OAuth invalide.");
          if(clientId&&clientId!==data.clientId)throw new Error("Client OAuth différent.");
          if(form.get("redirect_uri")!==data.redirectUri)throw new Error("Redirect OAuth différent.");
          if(pkceS256(form.get("code_verifier"))!==data.codeChallenge)throw new Error("PKCE invalide.");
          sendJson(res,200,issueTokens(data));
        }catch(e){sendJson(res,400,{error:"invalid_grant",error_description:e.message})}
        return;
      }
      if(grant==="refresh_token"){
        try{
          const data=verifySigned(form.get("refresh_token"));if(data.typ!=="refresh")throw new Error("Refresh token invalide.");
          if(clientId&&clientId!==data.clientId)throw new Error("Client OAuth différent.");
          sendJson(res,200,issueTokens(data));
        }catch(e){sendJson(res,400,{error:"invalid_grant",error_description:e.message})}
        return;
      }
      sendJson(res,400,{error:"unsupported_grant_type"});return;
    }

    if(req.method==="OPTIONS"&&url.pathname===MCP_PATH){
      res.writeHead(204,{"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, GET, DELETE, OPTIONS","Access-Control-Allow-Headers":"content-type, authorization, mcp-session-id","Access-Control-Expose-Headers":"Mcp-Session-Id, WWW-Authenticate"});res.end();return;
    }

    if(url.pathname===MCP_PATH){
      const auth=bearerAuth(req);
      if(!auth){
        res.writeHead(401,{"content-type":"application/json","cache-control":"no-store","WWW-Authenticate":'Bearer resource_metadata="'+baseUrl+'/.well-known/oauth-protected-resource", scope="'+readScope+' '+writeScope+'"',"Access-Control-Allow-Origin":"*","Access-Control-Expose-Headers":"Mcp-Session-Id, WWW-Authenticate"});
        res.end(JSON.stringify({error:"unauthorized"}));return;
      }
      if(!["POST","GET","DELETE"].includes(req.method||"")){res.writeHead(405).end("Method Not Allowed");return}
      res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Expose-Headers","Mcp-Session-Id, WWW-Authenticate");
      const server=createCmdServer(auth);
      const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
      res.on("close",()=>{transport.close();server.close()});
      try{await server.connect(transport);await transport.handleRequest(req,res)}
      catch(e){console.error("MCP request failed",e);if(!res.headersSent)res.writeHead(500).end("Internal server error")}
      return;
    }

    if(req.method==="GET"&&url.pathname==="/"){
      res.writeHead(200,{"content-type":"text/plain","cache-control":"no-store"}).end("CMD Sphere MCP - OAuth protected");return;
    }
    res.writeHead(404,{"content-type":"text/plain"}).end("Not Found");
  }catch(e){
    const status=[400,403,413].includes(e.status)?e.status:500;
    if(status===500)console.error("HTTP request failed",e);
    if(!res.headersSent)sendJson(res,status,{error:status===500?"server_error":e.message});
  }
});

httpServer.listen(port,"0.0.0.0",async()=>{
  try{await initNativeDb();await initCmdSlowmode(pool);await initCmdSocialPrivacy(pool);await initCmdDmGuildPrivacy(pool);await initCmdStreamerMode(pool);await initCmdSensitiveMedia(pool);await initCmdMessageReminders(pool);await initCmdForumTags(pool);await initCmdForumThreadControls(pool);await initCmdServerVerification(pool);
    const cmdReminderTimer=setInterval(()=>dispatchDueCmdMessageReminders(pool,notifyUsers).catch(e=>console.warn("[cmd-reminders]",e.message)),60000);
    cmdReminderTimer.unref?.();await initCmdNativeInvites(pool);await initCmdEmojiLibrary(pool);await initCmdPromos(pool);await initCmdProfileScene(pool);await initCmdProfile3D(pool);await initCmdProfilePremium(pool);await initCmdBubbleColors(pool);await initCmdStarsDb(pool);await initDeveloperDb(pool);await initCmdOAuthDb(pool);await initCmdHostingBridge(pool);await initCmdEmailDb(pool);
    try{
      const user=String(process.env.CMD_FOUNDER_USERNAME||'cmd').trim().toLowerCase();
      const password=String(process.env.CMD_FOUNDER_PASSWORD||'');
      if(user==='cmd'&&password.length>=6){
        const found=await pool.query('SELECT id FROM cmd_accounts WHERE username_key=$1 LIMIT 1',[user]);
        if(!found.rows.length){
          await createNativeAccount({username:user,displayName:String(process.env.CMD_FOUNDER_DISPLAY_NAME||'corsu2A'),password});
          console.log('[founder] Native founder username provisioned');
        }else console.log('[founder] Native founder username already exists, no password was changed');
      }
    }catch(err){console.error('[founder] Founder account provisioning failed: '+err.message)}
    await attachFounderEmail(pool);setTimeout(()=>seedCmdPhotoEmojis(pool).catch(e=>console.error("[cmd-photo-emojis]",e.message)),2000);console.log("[native] CMD Sphere database ready");await setupNotifications(pool);setTimeout(()=>resumeDiscordSyncJobs().catch(e=>console.error("[discord-sync] startup resume failed: "+e.message)),500);setTimeout(()=>resumeMirrorJobs().catch(e=>console.error("[mirror] resume failed: "+e.message)),1200);setTimeout(()=>autoSyncLinkedDiscordAccounts().catch(e=>console.error("[discord-auto-sync]",e.message)),30000);setInterval(()=>autoSyncLinkedDiscordAccounts().catch(e=>console.error("[discord-auto-sync]",e.message)),60*60*1000)}catch(e){console.error("[native] database init failed: "+e.message)}
  console.log("CMD Sphere MCP listening on port "+port+" with OAuth");
  for(const bot of Object.keys(bots)){
    try{const rows=await backend(bot,"guilds");console.log("[selftest] "+bot+" backend OK, guilds="+(Array.isArray(rows)?rows.length:"?"))}
    catch(e){console.error("[selftest] "+bot+" backend FAILED: "+e.message)}
  }
});
