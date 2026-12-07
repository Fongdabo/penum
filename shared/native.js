/* PENUM as an installed app: PENUM for Android (android/) and PENUM for Windows (desktop/). The programs in them are these
   same pages; tools/build-pages.mjs puts this file into every page, after shared/update.js.
   - Windows: the app adds window.__penumShell to every page (desktop/src-tauri/src/site.js) and itself opens the other
     programs and the files double-clicked on the computer. shared/update.js shows the app's version and a button that
     looks for a new version of the app.
   - Android: Chrome runs the program for the app (a Trusted Web Activity), and the first page it opens has the referrer
     android-app://io.github.fongdabo.penum. There, a program opening another (goApp: window.open('', 'penum-mep')) would
     get a Chrome tab; instead Android is asked for that program of the app, which opens in its own window.
   window.penumNative.kind is 'windows', 'android' or ''. */
(()=>{if(window.penumNative)return;
const APP='io.github.fongdabo.penum';
let android=false;
try{if(document.referrer.indexOf('android-app://'+APP)===0)sessionStorage.setItem('penum.native','android');android=sessionStorage.getItem('penum.native')==='android'}catch(e){}
const kind=window.__penumShell?'windows':android?'android':'';
window.penumNative={kind,version:kind==='windows'?String(window.__penumShell.version||''):''};
if(kind!=='android')return;
const open0=window.open;
window.open=function(url,name){
  const m=typeof name==='string'&&/^penum-(pm|mep|bim)$/.exec(name);
  if(!m)return open0.apply(this,arguments);
  const abs=v=>{try{return v?new URL(v,location.href):null}catch(e){return null}};
  let to=abs(url),sent=false;
  // the app's PENUM PM / MEP / BIM answers https links to its own pages (android/app/src/main/AndroidManifest.xml);
  // the program's bare start page only brings it forward when it is open already (LauncherActivity.java)
  const go=v=>{const t=abs(v);if(t)to=t;if(sent)return;sent=true;const u=to||abs('../'+m[1]+'/');
    location.href='intent://'+u.host+u.pathname+u.search+'#Intent;scheme=https;package='+APP+';S.browser_fallback_url='+encodeURIComponent(u.href)+';end'};
  // goApp() opens a blank window and then sets its address: wait for that before asking Android
  if(to)go();else setTimeout(()=>go(),0);
  return{closed:false,name,opener:window,focus(){},blur(){},close(){},postMessage(){},
    location:{get href(){return to?to.href:'about:blank'},set href(v){go(v)},assign:go,replace:go,reload(){}}};
};
})();
