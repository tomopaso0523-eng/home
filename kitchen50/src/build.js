// 使い方: このフォルダで  npm i three@0.188 esbuild && node build.js  → ../index.html を作り直す
// 文字の形（フォント）は fonts/ に保存済み。画面の文言を変えて字が足りないときは node build.js --fonts（Google Fonts から取り直す）
const fs=require('fs'),path=require('path');const D=__dirname,es=require('esbuild');
const FN=[['Dela Gothic One','dela'],['DotGothic16','dot']];
(async()=>{
  if(process.argv.includes('--fonts')){const src=fs.readdirSync(D).filter(f=>/\.(js|html)$/.test(f)&&f!=='build.js').map(f=>fs.readFileSync(path.join(D,f),'utf8')).join('');let ch=[...new Set(src+'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.:+-％%')].filter(c=>c>' '&&c.codePointAt(0)<0xffff).sort().join('');fs.mkdirSync(D+'/fonts',{recursive:true});
    for(const[n,f]of FN){const css=await(await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(n)}&text=${encodeURIComponent(ch)}`,{headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'}})).text();const u=css.match(/url\((https:[^)]+)\)/);if(!u)throw Error(css.slice(0,300));const b=Buffer.from(await(await fetch(u[1])).arrayBuffer());fs.writeFileSync(`${D}/fonts/${f}.woff2`,b);console.log(n,b.length)}}
  const r=await es.build({entryPoints:[D+'/main.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2020',legalComments:'none',nodePaths:(process.env.NODE_PATH||'').split(':').filter(Boolean)});
  const js=r.outputFiles[0].text.replace(/<\/script/g,'<\\/script');const css=FN.map(([n,f])=>`@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(`${D}/fonts/${f}.woff2`).toString('base64')}) format("woff2");font-display:block}`).join('\n');
  const h=fs.readFileSync(D+'/template.html','utf8').replace('/*__FONTS__*/',()=>css).replace('/*__JS__*/',()=>js);fs.writeFileSync(D+'/../index.html',h);console.log((h.length/1024|0)+'KB')})();
