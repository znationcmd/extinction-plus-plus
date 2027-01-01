const test=require("node:test");
const assert=require("node:assert/strict");
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const mod=import("../cmd-pwa-icons.js");
function pngDimensions(bytes){
  assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  return [bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
}
test("manifest preserves installed app identity and declares real correctly-sized PNG logos",async()=>{
  const {cmdSpherePwaManifest,cmdPwaIconVersion}=await mod;
  const manifest=cmdSpherePwaManifest();
  assert.equal(manifest.id,"/dashboard");
  assert.equal(manifest.start_url,"/dashboard");
  assert.equal(manifest.scope,"/");
  assert.equal(manifest.display,"standalone");
  assert.equal(manifest.icons.length,3);
  assert.equal(manifest.icons.filter(x=>x.purpose==="maskable").length,1);
  assert.match(manifest.icons.find(x=>x.purpose==="maskable").src,/512-maskable\.png/);
  for(const icon of manifest.icons){
    assert.ok(icon.src.endsWith("?v="+cmdPwaIconVersion));
    const filename=icon.src.slice(1).split("?")[0];
    const png=fs.readFileSync(path.join(__dirname,"../pwa-icons",filename));
    assert.deepEqual(pngDimensions(png),icon.sizes.split("x").map(Number));
  }
});
test("Windows ICO provides eight native sizes and complete PNG entries",()=>{
  const ico=fs.readFileSync(path.join(__dirname,"../pwa-icons/favicon.ico"));
  assert.equal(ico.readUInt16LE(0),0);assert.equal(ico.readUInt16LE(2),1);
  const count=ico.readUInt16LE(4);assert.equal(count,8);
  const sizes=[];
  for(let i=0;i<count;i++){
    const offset=6+16*i,w=ico[offset]||256,h=ico[offset+1]||256;
    const length=ico.readUInt32LE(offset+8),start=ico.readUInt32LE(offset+12);
    assert.ok(start>=6+16*count&&start+length<=ico.length);
    assert.deepEqual(pngDimensions(ico.subarray(start,start+length)),[w,h]);
    sizes.push(w);
  }
  assert.deepEqual(sizes,[16,24,32,48,64,96,128,256]);
});
test("HTTP serves actual icons, public download, HEAD, conditional revalidation and no arbitrary paths",async()=>{
  const {serveCmdPwaIcon}=await mod;
  const server=http.createServer((req,res)=>{
    if(!serveCmdPwaIcon(req,res,new URL(req.url,"http://localhost").pathname))res.writeHead(404).end();
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  try{
    const root="http://127.0.0.1:"+server.address().port;
    const response=await fetch(root+"/favicon.ico");
    assert.equal(response.status,200);assert.equal(response.headers.get("content-type"),"image/x-icon");
    const ico=Buffer.from(await response.arrayBuffer()),etag=response.headers.get("etag");
    assert.equal(Number(response.headers.get("content-length")),ico.length);
    const download=await fetch(root+"/cmd-sphere-windows.ico");
    assert.equal(download.status,200);
    assert.equal(download.headers.get("content-disposition"),'attachment; filename="CMD Sphere.ico"');
    assert.deepEqual(Buffer.from(await download.arrayBuffer()),ico);
    const head=await fetch(root+"/favicon.ico",{method:"HEAD"});
    assert.equal(head.status,200);assert.equal((await head.arrayBuffer()).byteLength,0);
    const cached=await fetch(root+"/favicon.ico",{headers:{"if-none-match":etag}});
    assert.equal(cached.status,304);assert.equal((await cached.arrayBuffer()).byteLength,0);
    const png=await fetch(root+"/pwa-icon-512.png");
    assert.equal(png.headers.get("content-type"),"image/png");
    assert.deepEqual(pngDimensions(Buffer.from(await png.arrayBuffer())),[512,512]);
    assert.equal((await fetch(root+"/pwa-icons/not-a-real-file")).status,404);
  }finally{await new Promise(resolve=>server.close(resolve))}
});
