const data=JSON.parse(require('node:zlib').gunzipSync(Buffer.from(require('./conan-guide-data.json').gzipBase64,'base64')));
const revision='26690500956a4dff9a5774dcc6f2cb10d44f96d8';
const oldBase='https://conanexilesmap.com/conanexilesdb/Icons/';
const raw='https://raw.githubusercontent.com/m-xubair/conanexilesdb/'+revision+'/Icons/';
const source='https://github.com/m-xubair/conanexilesdb/blob/'+revision+'/Icons/';
// All legacy image paths were checked against this exact revision's Icons tree.
// Reference the pinned public file rather than the retired website; no image files copied.
for(const group of ['items','resources','recipes','knowledge'])for(const row of data[group]||[]){
 if(typeof row.imageUrl==='string'&&row.imageUrl.startsWith(oldBase)){
  const file=encodeURIComponent(decodeURIComponent(row.imageUrl.slice(oldBase.length)));
  row.imageUrl=raw+file;row.imageSourceUrl=source+file;
 }
}
module.exports=data;
