/* ---------- 4.99.93 กล่องรับเอกสาร: document sets sent into this company's PM, accepted into a project's แฟ้มเอกสาร with one click ----------
   User (2026-11-29, KCE SM Exposure): "คุณส่งเข้า PM ให้ผมตรงเลยได้ไหม". Until now a ready-made set (.penfiles, 989-project-files)
   had to be saved and brought in with นำเข้าชุดเอกสาร. Now the admin makes a box once (เมนู › กล่องรับเอกสาร…) and gives its
   address to whoever prepares documents for them (Claude, with tools/inbox-send.mjs). Each set that comes in waits in the box until
   someone picks the project and presses รับเข้าแฟ้ม; nothing goes into a project by itself, and nothing in PM is ever deleted.
   Server: tools/inbox-setup.sql (ORIEN's Supabase, run once). The address is only the public half of a key pair (ECDH P-256) made here;
   the private half stays in DB.co.inbox {b, r, pub, k (JWK), at, by}, one per company slot. A sender seals each set for that address
   (AES-GCM), so the address can drop sets in but never read one, and the server keeps only sealed parts. r is the token that lets
   this PM list, read and delete the box's sets. */
const IBX={L:null,err:'',seen:null,busy:0,t:0};
const ibSt=()=>DB&&DB.co&&DB.co.inbox&&DB.co.inbox.b?DB.co.inbox:null;
const ibB64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const ibUn=s=>{const b=atob(String(s).replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((String(s).length+3)%4));const u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
const ibHex=u=>[...new Uint8Array(u)].map(x=>x.toString(16).padStart(2,'0')).join('');
const ibAddr=st=>'PNBOX1-'+st.pub;
async function ibRpc(fn,body){const C=typeof SBCFG==='object'&&SBCFG&&SBCFG.url?SBCFG:null;if(!C)return {err:'off'};let r;
  try{r=await fetch(C.url+'/rest/v1/rpc/'+fn,{method:'POST',cache:'no-store',headers:{apikey:C.key,'Content-Type':'application/json'},body:JSON.stringify(body)})}catch(e){return {err:'offline'}}
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){const m=String((j&&(j.message||j.hint))||r.status);return {err:r.status===404||/could not find the function|schema cache/i.test(m)?'setup':m}}
  return {j}}
// the AES key of one set: sha256(ECDH(box, sender) ‖ sender's public key ‖ 'penum-inbox-v1'), the same as tools/inbox-send.mjs
async function ibKey(st,epk){const priv=await crypto.subtle.importKey('jwk',st.k,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
  const pub=await crypto.subtle.importKey('raw',ibUn(epk),{name:'ECDH',namedCurve:'P-256'},false,[]);
  const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:pub},priv,256)),e=ibUn(epk),t=new TextEncoder().encode('penum-inbox-v1');
  const all=new Uint8Array(bits.length+e.length+t.length);all.set(bits);all.set(e,bits.length);all.set(t,bits.length+e.length);
  return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',all),'AES-GCM',false,['decrypt'])}
const ibDec=async(key,iv,ct)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:ibUn(iv)},key,ibUn(ct)));
async function ibGunzip(u){if(typeof DecompressionStream!=='function')throw new Error('nogz');
  return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())}

// a new box: the key pair is made here, the server learns only b and the token's hash
async function ibMake(){const kp=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const raw=await crypto.subtle.exportKey('raw',kp.publicKey),b=ibHex(await crypto.subtle.digest('SHA-256',raw)).slice(0,32);
  const r=ibB64(crypto.getRandomValues(new Uint8Array(24))),x=await ibRpc('pm_inbox_new',{p_b:b,p_r:r});if(x.err)return x;
  DB.co.inbox={b,r,pub:ibB64(raw),k:await crypto.subtle.exportKey('jwk',kp.privateKey),at:Date.now(),by:(typeof me==='function'&&me()||{}).name||''};save(true);return {}}

async function ibRefresh(quiet){const st=ibSt();if(!st){IBX.L=null;return}if(IBX.busy)return;IBX.busy=1;
  try{const x=await ibRpc('pm_inbox_list',{p_b:st.b,p_r:st.r});if(x.err){IBX.err=x.err;return}IBX.err='';
    const out=[];let key0=null;
    for(const it of x.j||[]){try{const [iv,ct]=String(it.meta).split('.');const key=await ibKey(st,it.epk);it.key=key;key0=key;it.m=JSON.parse(new TextDecoder().decode(await ibDec(key,iv,ct)))}catch(e){it.m=null}
      out.push(it)}
    const was=IBX.seen,now=new Set(out.map(i=>i.id)),nw=out.filter(i=>i.m&&(!was||!was.has(i.id)));IBX.L=out;IBX.seen=now;
    if(!quiet&&nw.length)toast(was?`📥 มีเอกสารใหม่ในกล่องรับเอกสาร: ${nw.map(i=>i.m.name).join(', ')}`:`📥 มีเอกสารรอรับในกล่องรับเอกสาร ${nw.length} ชุด (เมนู › กล่องรับเอกสาร)`);
    if(!was||nw.length||(was&&[...was].some(id=>!now.has(id))))ibRedraw()}
  finally{IBX.busy=0}}
const ibN=()=>(IBX.L||[]).filter(i=>i.m).length;
function ibRedraw(){const d=$('#dlg');if(d&&d.open&&d.querySelector('.ib-dlg'))ibDraw();else if(curTab&&curTab()==='docs'&&S.sub&&S.sub.docs==='files')render()}
const ibWhy=()=>(typeof licRO==='function'&&licRO())?'สิทธิ์การใช้งานหมดอายุ รับเอกสารเข้าโครงการไม่ได้':'';
// the project a set is for: the same id, else the same name, else the open project
function ibPj(m){const L=projects();const n=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  return (m&&DB.projects[m.pj]&&m.pj)||((m&&L.find(p=>n(p.name)===n(m.pjName)))||{}).id||(P&&P.id)||((L[0]||{}).id)||''}

function ibDraw(){const dl=$('#dlg');if(!dl)return;const st=ibSt(),adm=pfAdmin(),L=(IBX.L||[]).filter(i=>i.m),bad=(IBX.L||[]).filter(i=>!i.m);
  const when=t=>{const d=new Date(t);return isNaN(d)?'':thD(d.toISOString().slice(0,10))+' '+d.toTimeString().slice(0,5)};
  const PJ=projects();
  const row=i=>{const m=i.m,pid=ibPj(m);return `<div class="ib-it"><div class="ib-h"><b>${esc(m.name||'ชุดเอกสาร')}</b><small>${esc(m.from||'')}${m.from?' · ':''}${when(i.at)} · ${pdcSize(i.size)}</small></div>
    <div class="hint">สำหรับโครงการ: ${esc(m.pjName||'–')} · ${m.docs||0} เอกสาร ${m.files||0} ไฟล์${m.note?'<br>'+esc(m.note):''}</div>
    ${Array.isArray(m.list)&&m.list.length?`<ul class="ib-ls">${m.list.slice(0,12).map(n=>`<li>${esc(n)}</li>`).join('')}${m.list.length>12?`<li>… อีก ${m.list.length-12} รายการ</li>`:''}</ul>`:''}
    <div class="row"><label>รับเข้าโครงการ <select id="ibPj-${i.id}">${PJ.map(p=>`<option value="${p.id}"${p.id===pid?' selected':''}>${esc(p.name)}</option>`).join('')}</select></label><span class="sp"></span>
      <button type="button" class="btn ghost sm" data-a="ibDel" data-id="${i.id}">ลบทิ้ง</button><button type="button" class="btn pri sm" data-a="ibTake" data-id="${i.id}"${PJ.length?'':' disabled'}>รับเข้าแฟ้มเอกสาร</button></div></div>`};
  const setup=`<p class="ib-warn">ยังไม่ได้ตั้งค่ากล่องรับเอกสารบนคลาวด์ของ ORIEN ให้ผู้ดูแลระบบรัน <code>tools/inbox-setup.sql</code> ใน Supabase › SQL Editor ครั้งเดียว</p>`;
  dl.innerHTML=`<form method="dialog" class="ib-dlg"><h3>📥 กล่องรับเอกสาร</h3>
    ${!st?`<p>ให้ Claude หรือคนที่ทำเอกสารให้ ส่งชุดเอกสารเข้า PM ของบริษัทนี้ได้ตรง ๆ เอกสารจะรออยู่ในกล่องนี้ จนกว่าจะกด “รับเข้าแฟ้มเอกสาร” ที่โครงการที่เลือก</p>
      ${IBX.err==='setup'?setup:''}
      ${adm?`<p><button type="button" class="btn pri" data-a="ibMake">สร้างกล่องรับเอกสาร</button></p>`:`<p class="hint">ให้ผู้ดูแลระบบเปิดเมนูนี้แล้วกด “สร้างกล่องรับเอกสาร”</p>`}`
    :`<label>ที่อยู่กล่องของบริษัทนี้ <small class="muted">(ส่งเข้าได้อย่างเดียว เปิดอ่านไม่ได้)</small><div class="row"><input id="ibAd" readonly value="${esc(ibAddr(st))}"><button type="button" class="btn sm" data-a="ibCopy">คัดลอก</button></div></label>
      <p class="hint">ส่งที่อยู่นี้ให้ Claude ในโปรเจกต์ครั้งเดียว เอกสารที่ทำเสร็จจะมารออยู่ที่นี่ ใครได้ที่อยู่นี้ไปก็แค่ส่งเข้ามาได้ ไม่เห็นเอกสารของบริษัท และไม่มีอะไรเข้าโครงการเองถ้าไม่กดรับ</p>
      ${IBX.err==='setup'?setup:IBX.err?`<p class="ib-warn">เชื่อมกล่องไม่ได้ (${esc(IBX.err==='offline'?'ไม่มีอินเทอร์เน็ต':IBX.err)}) ลองใหม่อีกครั้ง</p>`:''}
      <div class="ib-l">${IBX.L==null?'<p class="hint">กำลังดูกล่อง…</p>':L.length?L.map(row).join(''):'<p class="hint">ยังไม่มีเอกสารรอรับ</p>'}
      ${bad.length?`<p class="hint">มี ${bad.length} ชุดที่เปิดไม่ได้ (ส่งมาที่ที่อยู่เก่า หรือไฟล์เสีย) <button type="button" class="btn ghost sm" data-a="ibDelBad">ลบทิ้ง</button></p>`:''}</div>`}
    <div class="row">${st&&adm?`<button type="button" class="btn ghost sm" data-a="ibRenew" title="ที่อยู่เดิมจะใช้ไม่ได้ เอกสารที่รออยู่จะหายไป">เปลี่ยนที่อยู่กล่องใหม่</button>`:''}<span class="sp"></span>
      ${st?`<button type="button" class="btn sm" data-a="ibReload">ดูใหม่</button>`:''}<button type="button" class="btn" data-a="ibClose">ปิด</button></div></form>`;
  if(!dl.open)dl.showModal()}

ACT.ibOpen=()=>{ibDraw();if(ibSt())ibRefresh(true).then(ibDraw);else ibRpc('pm_inbox_list',{p_b:'0'.repeat(32),p_r:'x'}).then(x=>{IBX.err=x.err==='setup'?'setup':'';ibDraw()})};
ACT.ibClose=()=>{const d=$('#dlg');if(d&&d.open)d.close();if(curTab()==='docs')render()};
ACT.ibReload=()=>{IBX.L=null;ibDraw();ibRefresh(true).then(ibDraw)};
ACT.ibCopy=async()=>{const st=ibSt();if(!st)return;const a=ibAddr(st);try{await navigator.clipboard.writeText(a);toast('คัดลอกที่อยู่กล่องแล้ว')}catch(e){const i=$('#ibAd');if(i){i.select();document.execCommand&&document.execCommand('copy')}toast('คัดลอกที่อยู่กล่องแล้ว')}};
ACT.ibMake=async b=>{if(!pfAdmin()){toast('สร้างกล่องได้เฉพาะผู้ดูแลระบบ');return}if(b&&b.disabled)return;if(b)b.disabled=true;
  const x=await ibMake();if(x.err){IBX.err=x.err==='setup'?'setup':x.err;if(x.err!=='setup')toast('สร้างกล่องไม่ได้: '+(x.err==='offline'?'ไม่มีอินเทอร์เน็ต':x.err));ibDraw();return}
  IBX.L=[];IBX.seen=new Set();IBX.err='';ibDraw();toast('สร้างกล่องรับเอกสารแล้ว กด “คัดลอก” แล้วส่งที่อยู่ให้ Claude')};
ACT.ibRenew=async()=>{const st=ibSt();if(!st||!pfAdmin())return;
  if(!confirm('เปลี่ยนที่อยู่กล่องใหม่?\n\nที่อยู่เดิมจะส่งเข้าไม่ได้อีก และเอกสารที่ยังรออยู่ในกล่องจะหายไป ต้องส่งที่อยู่ใหม่ให้ผู้ส่งอีกครั้ง'))return;
  await ibRpc('pm_inbox_drop',{p_b:st.b,p_r:st.r});const old=DB.co.inbox;delete DB.co.inbox;const x=await ibMake();
  if(x.err){DB.co.inbox=old;save(true);toast('เปลี่ยนที่อยู่ไม่ได้: '+x.err);return}IBX.L=[];IBX.seen=new Set();ibDraw();toast('เปลี่ยนที่อยู่กล่องแล้ว')};
ACT.ibDel=async b=>{const st=ibSt(),it=(IBX.L||[]).find(i=>i.id===b.dataset.id);if(!st||!it)return;
  if(!confirm(`ลบ “${(it.m||{}).name||'ชุดเอกสาร'}” ออกจากกล่อง? (ยังไม่ได้รับเข้าโครงการ)`))return;
  const x=await ibRpc('pm_inbox_del',{p_b:st.b,p_r:st.r,p_id:it.id});if(x.err){toast('ลบไม่ได้: '+x.err);return}IBX.L=IBX.L.filter(i=>i!==it);ibDraw()};
ACT.ibDelBad=async()=>{const st=ibSt();if(!st)return;for(const it of (IBX.L||[]).filter(i=>!i.m))await ibRpc('pm_inbox_del',{p_b:st.b,p_r:st.r,p_id:it.id});IBX.L=(IBX.L||[]).filter(i=>i.m);ibDraw()};
// รับเข้าแฟ้มเอกสาร: read the parts, open the seal, then the same merge as นำเข้าชุดเอกสาร (pdcMerge), and the set leaves the box
ACT.ibTake=async b=>{const st=ibSt(),it=(IBX.L||[]).find(i=>i.id===b.dataset.id);if(!st||!it||!it.m)return;const w=ibWhy();if(w){toast(w);return}
  const sel=$('#ibPj-'+it.id),pid=sel&&sel.value,pj=pid&&DB.projects[pid];if(!pj){toast('เลือกโครงการก่อน');return}
  if(it.m.pj&&DB.projects[it.m.pj]&&it.m.pj!==pid&&!confirm(`ชุดนี้ทำไว้สำหรับโครงการ\n“${it.m.pjName||DB.projects[it.m.pj].name}”\n\nรับเข้าโครงการ\n“${pj.name}”\nแทนไหม?`))return;
  if(b.disabled)return;b.disabled=true;const t0=b.textContent;b.textContent='กำลังรับ…';let J;
  try{const parts=[];for(let i=0;i<it.n;i++){b.textContent=`กำลังรับ… ${Math.round(i/it.n*100)}%`;const x=await ibRpc('pm_inbox_get',{p_b:st.b,p_r:st.r,p_id:it.id,p_i:i});if(x.err||!x.j)throw new Error(x.err||'missing');parts.push(x.j)}
    let u=await ibDec(it.key||await ibKey(st,it.epk),it.iv,parts.join(''));if(it.m.z)u=await ibGunzip(u);J=JSON.parse(new TextDecoder().decode(u))}
  catch(e){console.warn('ibTake',e);b.disabled=false;b.textContent=t0;toast(String(e.message)==='nogz'?'เบราว์เซอร์นี้เก่าเกินไป เปิดชุดเอกสารไม่ได้ ลองใน Chrome หรือ Edge':'รับเอกสารไม่ได้ ลองใหม่อีกครั้ง');return}
  const B=J&&J.fmt==='penum-inbox'?J.body:null;
  if(!B||B.fmt!=='penum-pfiles'||!Array.isArray(B.docs)){b.disabled=false;b.textContent=t0;toast('ชุดนี้ไม่ใช่ชุดเอกสาร PENUM');return}
  const {nd,nf}=await pdcMerge(B,pj);save(true);
  await ibRpc('pm_inbox_del',{p_b:st.b,p_r:st.r,p_id:it.id});IBX.L=(IBX.L||[]).filter(i=>i!==it);
  const d=$('#dlg');if(d&&d.open)d.close();
  if(typeof tbOpen==='function')tbOpen(pid);else{DB.cur=pid;P=pj}
  pgGo(['pj','docs','files']);S.pdcc='all';S.pdcq='';render();scrollTo({top:0});
  toast(nd?`รับ “${it.m.name}” เข้าแฟ้มเอกสารแล้ว ${nd} เอกสาร (${nf} ไฟล์)`:'เอกสารชุดนี้อยู่ในโครงการนี้ครบแล้ว')};

// where to find it: the program menu (after เปิดไฟล์โครงการ…) and the แฟ้มเอกสารโครงการ page
if(window.penumBar&&typeof penumBar.mount==='function'){const f=penumBar.mount;penumBar.mount=function(c){if(c&&c.app==='pm'&&typeof c.menu==='function'){const m=c.menu;
  c.menu=()=>{const L=m(),n=ibN(),i=L.findIndex(x=>x&&x.t==='เปิดไฟล์โครงการ…');L.splice(i<0?2:i+1,0,{t:'กล่องรับเอกสาร…'+(n?` (${n})`:''),ic:penumBar.icon('open'),run:()=>ACT.ibOpen()});return L}}
  return f.apply(this,arguments)}}
{const f=pdcView;pdcView=function(){let h=f.apply(this,arguments);const n=ibN(),mine=(IBX.L||[]).filter(i=>i.m&&P&&ibPj(i.m)===P.id).length;
  h=h.replace('<button type="button" class="btn sm" data-a="pdcImport">',`<button type="button" class="btn sm${n?' ib-on':''}" data-a="ibOpen" title="เอกสารที่ส่งเข้ามาให้บริษัทนี้">📥 กล่องรับเอกสาร${n?` <b class="ib-n">${n}</b>`:''}</button><button type="button" class="btn sm" data-a="pdcImport">`);
  if(mine)h=h.replace('<div class="pdc-bar">',`<div class="ib-ban">📥 มีชุดเอกสารสำหรับโครงการนี้รออยู่ในกล่อง ${mine} ชุด <button type="button" class="btn pri sm" data-a="ibOpen">ดูและรับเข้าแฟ้ม</button></div><div class="pdc-bar">`);
  return h}}

// look in the box when PM opens, then every minute while the window is in front
setTimeout(()=>ibRefresh(),2500);
setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine!==false)ibRefresh()},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-IBX.t>20000){IBX.t=Date.now();ibRefresh()}});

document.head.insertAdjacentHTML('beforeend',`<style>
#dlg:has(.ib-dlg){width:min(680px,94vw);max-width:94vw}.ib-dlg{display:grid;gap:10px}.ib-dlg h3{margin:0}.ib-dlg p{margin:0}
.ib-dlg label{display:grid;gap:4px;font-size:13px}.ib-dlg .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ib-dlg .sp{flex:1}
.ib-dlg input,.ib-dlg select{font:inherit;padding:7px 9px;border-radius:8px;border:1px solid var(--line);background:var(--surface);color:var(--ink);min-width:0}
#ibAd{flex:1;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12px}
.ib-dlg select{max-width:min(330px,60vw)}
.ib-l{display:grid;gap:8px;max-height:min(56vh,520px);overflow:auto}
.ib-it{border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:grid;gap:6px;background:var(--sunk)}
.ib-h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.ib-h small{color:var(--muted)}
.ib-ls{margin:0;padding-left:18px;font-size:12.5px;color:var(--muted)}
.ib-warn{color:#b45309;background:color-mix(in srgb,#f59e0b 12%,transparent);border-radius:8px;padding:8px 10px}
.ib-ban{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:2px 0 8px;padding:8px 12px;border-radius:10px;background:color-mix(in srgb,var(--accent) 12%,transparent);color:var(--ink)}
.btn.ib-on{border-color:var(--accent)}.ib-n{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:#dc2626;color:#fff;font-size:11px;line-height:18px;text-align:center}
</style>`);
