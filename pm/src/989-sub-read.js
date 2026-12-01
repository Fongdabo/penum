/* ---------- 4.99.99 fill the payee from the attached bankbook / ID card (user, 2026-12-01: "เพิ่มไฟล์ไปแล้วทำไหมข้อมูลไม่ขี้น") ----------
   Attaching สมุดบัญชี or บัตรประชาชน to a subcontractor (P.subs) or an outside payee of ใบเบิกค่าคอม (co.com) now reads the file in this
   browser with the same OCR as 989-bank-read.js (tesseract.js from jsDelivr, nothing sent anywhere else) and opens a check dialog:
     bankbook → bank, account number, account name (bkrParse)
     ID card  → 13-digit ID number (checksum checked), name, address
   Only what the user ticks is written, empty fields are ticked by default and filled ones are not, so nothing typed is lost.
   The 🔎 on an attached file reads it again (files attached before 4.99.99). */
const SBR={st:'',msg:''};
const sbrRow=(c,id)=>c==='com'?((DB.co&&DB.co.com)||[]).find(x=>x.id===id):P&&(P.subs||[]).find(x=>x.id===id);
// which field of the row holds each value
const SBR_MAP={subs:{name:'name',idno:'tax',addr:'addr',bank:'bank',bno:'bno',bnm:'bnm'},com:{name:'name',idno:'idno',addr:'addr',bank:'bank',bno:'bno',bnm:'bnm'}};
const SBR_L={name:'ชื่อ-สกุล',idno:'เลขบัตรประชาชน',addr:'ที่อยู่',bank:'ธนาคาร',bno:'เลขที่บัญชี',bnm:'ชื่อบัญชี'};
const sbrSay=s=>{SBR.msg=s;const e=$('#sbrMsg');if(e)e.textContent=s};
// a Thai ID number: 13 digits whose last one is the checksum of the first 12
const sbrIdOk=d=>{if(!/^\d{13}$/.test(d))return false;let s=0;for(let i=0;i<12;i++)s+=+d[i]*(13-i);return (11-s%11)%10===+d[12]};
const sbrIdFmt=d=>`${d[0]} ${d.slice(1,5)} ${d.slice(5,10)} ${d.slice(10,12)} ${d[12]}`;
function sbrId(txt){const t=bkrNorm(txt),L=(t.match(/\d[\d \-]{11,24}\d/g)||[]).map(x=>x.replace(/\D/g,''));
  for(const x of L){if(x.length===13&&sbrIdOk(x))return x;for(let i=0;i+13<=x.length;i++){const y=x.slice(i,i+13);if(sbrIdOk(y))return y}}
  const any=L.find(x=>x.length===13);return any||''}
function sbrIdParse(txt,dig){const t=bkrNorm(txt),L=t.split(/\n/).map(x=>x.trim()).filter(Boolean),o={idno:sbrId(dig||'')||sbrId(t)};
  // the Thai name line: after ชื่อตัวและชื่อสกุล, else a line starting with a title
  const ttl=/(นาย|นางสาว|นาง|น\.ส\.|เด็กชาย|เด็กหญิง|ด\.ช\.|ด\.ญ\.)\s*[฀-๿]/;
  let nl=L.find(x=>/ชื่อตัวและชื่อสกุล|ชื่อตัว/.test(x))||L.find(x=>ttl.test(x)&&x.length<60);
  if(nl){let n=nl.replace(/^.*?(ชื่อตัวและชื่อสกุล|ชื่อตัว)\s*:?\s*/,'');const m=n.match(ttl);if(m)n=n.slice(n.indexOf(m[1]));
    n=n.replace(/[^฀-๿ .]/g,' ').replace(/\s+/g,' ').trim();n=n.replace(/^(นางสาว|นาย|นาง|น\.ส\.|เด็กชาย|เด็กหญิง)\s+/,'$1');
    /* 4.99.126 (user: "ชื่อไม่ตรงกัน", the title นาย was read as "นา"): the English line's Mr./Mrs./Miss tells the Thai title,
       so a misread title (นา, บาย, นาบ…) is put right */
    const en=(t.match(/\b(Mrs|Mr|Miss|Ms)\b\.?/i)||[])[1],tt=en?{mr:'นาย',mrs:'นาง',miss:'นางสาว',ms:'นางสาว'}[en.toLowerCase()]:'';
    if(tt&&!n.startsWith(tt)){const g=tt==='นาย'?/^(นา[ยบปข]?|[บน]าย|นวย)\s*/:tt==='นาง'?/^(นา[งว]?|บาง)\s*/:/^(นางสา[วร]?|นาง\s*สาว|น\.?ส\.?)\s*/;
      n=n.replace(/^(นางสาว|นาย|นาง)(?=\S)/,m=>m===tt?m:'').replace(g,'');n=tt+n}
    if(n.length>=4&&/\s/.test(n))o.name=n}
  // the address: the text after ที่อยู่, with the next line when it carries the district or province
  // the label itself is often misread ("flag"): then the first line that looks like a house number / village / sub-district
  let ai=L.findIndex(x=>/ที่อยู่/.test(x));
  if(ai<0)ai=L.findIndex(x=>/\d+\/\d+|หมู่|ตำบล|ต\.\s?[\u0E00-\u0E7F]|แขวง|ถนน|ถ\.\s?[\u0E00-\u0E7F]|ซอย/.test(x)&&!/เกิด|วันออกบัตร|หมดอายุ|Date of|ศาสนา/.test(x));
  if(ai>=0){let a=L[ai].replace(/^.*?ที่อยู่\s*:?\s*/,'').replace(/^[^\d\u0E00-\u0E7F]+/,'');const nx=L[ai+1]||'';if(nx&&/(จ\.|จังหวัด|อ\.|อำเภอ|เขต|แขวง|ต\.|ตำบล|กรุงเทพ)/.test(nx)&&!/วันออกบัตร|Date of|เจ้าพนักงาน/.test(nx))a+=' '+nx;
    // 4.99.110 (user: "อันนี้คืออะไร"): the province line also carries the issue/expiry dates and photo noise; stop at the province
    a=a.replace(/[|“”"_~]/g,'').replace(/\s+/g,' ').trim().replace(/((?:จ\.|จังหวัด)\s?[\u0E00-\u0E7F]{2,}|กรุงเทพมหานคร|กรุงเทพฯ)[\s\S]*$/,'$1')
      .split(' ').filter(w=>/[\u0E00-\u0E7F\d]/.test(w)&&!/^[-–—.]+$/.test(w)).join(' ').trim();if(a.length>=6)o.addr=a}
  return o}
// the OCR of 989-bank-read.js with a stop test of our own (an ID card has no bank words to stop on)
async function sbrOcr(src,good,digits){sbrSay('กำลังโหลดตัวอ่านตัวอักษร (ครั้งแรกใช้เวลาสักครู่)…');await bkrLoad();
  const w=await Tesseract.createWorker(['tha','eng'],1);let best=null;
  try{for(const a of [0,270,90,180]){sbrSay(`กำลังอ่าน${a?` (หมุน ${a===270?'ซ้าย':a===90?'ขวา':'กลับหัว'})`:''}…`);
      const c=await bkrCanvas(src,a,1800),r=await w.recognize(c,{},{text:true,blocks:true}),t=r.data.text||'',cf=r.data.confidence||0;
      if(!best||cf>best.cf)best={a,t,cf,c,blocks:r.data.blocks||[]};if(cf>=65&&good(t))break}
    sbrSay('กำลังอ่านตัวเลข…');
    await w.reinitialize('eng');await w.setParameters({tessedit_char_whitelist:digits,tessedit_pageseg_mode:'11'});
    const d=await w.recognize(await bkrCanvas(src,best.a,2400));return {t:best.t,dig:d.data.text||'',a:best.a,c:best.c,blocks:best.blocks,src}}
  finally{w.terminate().catch(()=>{})}}
async function sbrPdf(blob,good,digits){sbrSay('กำลังเปิด PDF…');await libLoad('pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='files/lib/pdf.worker.min.js';
  const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;let t='';
  for(let i=1;i<=Math.min(2,pdf.numPages);i++){const pg=await pdf.getPage(i),tc=await pg.getTextContent();let y=null;tc.items.forEach(it=>{const yy=Math.round(it.transform[5]);t+=(y===null?'':Math.abs(yy-y)>3?'\n':' ')+it.str;y=yy});t+='\n'}
  if(t.replace(/\s/g,'').length>40&&good(t))return {t,dig:''};
  const pg=await pdf.getPage(1),v=pg.getViewport({scale:Math.min(3,2400/Math.max(pg.view[2],pg.view[3]))}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);await pg.render({canvasContext:g,viewport:v}).promise;return sbrOcr(c,good,digits)}

async function sbkRead(c,id,fld){const s=sbrRow(c,id),x=s&&s[fld];if(!x||!x.k||SBR.st==='run')return;
  const idc=fld==='idf',t=idc?'บัตรประชาชน':'สมุดบัญชี';SBR.st='run';SBR.ctx={c,id,fld,pj:P&&P.id};SBR.res=null;sbrDlg(t);
  try{const v=await phSrc(x.k);if(!v)throw new Error('ไม่พบไฟล์ในเครื่องนี้ แนบใหม่อีกครั้ง');const blob=await (await fetch(v)).blob();
    const pdf=/pdf/.test(x.type||blob.type||'');
    const good=idc?(q=>/ประจำตัวประชาชน|Identification|ชื่อตัว|\d{13}|\d \d{4} \d{5} \d{2} \d/.test(q)):bkrHasBank,digits=idc?'0123456789 ':'0123456789-—';
    const r=pdf?await sbrPdf(blob,good,digits):await sbrOcr(blob,good,digits);
    let o;if(idc)o=sbrIdParse(r.t,r.dig);else{const p=bkrParse(r.t,r.dig);o={bank:p.bank||'',bno:(p.no||'').replace(/\D/g,''),bnm:p.name||''}}
    SBR.img={};SBR.sim=null;SBR.idWarn=0;SBR.bnoWarn=0;if(r.c&&typeof sbrRefine==='function')try{await sbrRefine(r,o,idc)}catch(e){console.error(e)}
    SBR.res=Object.fromEntries(Object.entries(o).filter(([,v])=>v));SBR.raw=r.t;SBR.st='ok'}
  catch(e){console.error(e);SBR.st='err';SBR.msg=e&&e.message||'อ่านไฟล์นี้ไม่ได้'}
  sbrDlg(t)}
ACT.sbkRead=b=>sbkRead(b.dataset.c||'subs',b.dataset.id,b.dataset.f);
function sbrDlg(t){const T=`อ่านข้อมูลจาก${t}`;
  if(SBR.st==='run'){dialog(T,`<div><span style="margin-right:8px">⏳</span><b id="sbrMsg">${esc(SBR.msg||'กำลังอ่าน…')}</b><p class="hint" style="margin:6px 0 0">อ่านในเครื่องนี้ ไม่ได้ส่งรูปไปที่ใด ใช้เวลาราว 10–40 วินาที ปิดหน้าต่างนี้ได้ อ่านเสร็จจะขึ้นมาใหม่</p></div>`);return}
  if(SBR.st==='err'){SBR.st='';dialog(T,`<p style="color:var(--danger)">${esc(SBR.msg)}</p><p class="hint">ลองไฟล์ที่ชัดขึ้น ถ่ายตรง ไม่เอียง หรือพิมพ์เองในช่อง</p>`);return}
  const C=SBR.ctx,s=sbrRow(C.c,C.id),R=SBR.res||{},M=SBR_MAP[C.c==='com'?'com':'subs'];SBR.st='';
  if(!s){dialog(T,'<p>ไม่พบแถวนี้แล้ว (เปลี่ยนโครงการไปหรือถูกลบ)</p>');return}
  const keys=Object.keys(SBR_L).filter(k=>R[k]);
  const val=(k,v)=>k==='bank'?`<select data-sr="${k}">${[['','–'],...BKA_BANKS.map(b=>[b[0],b[1]])].map(([a,l])=>`<option value="${a}"${a===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`
    :`<input data-sr="${k}" value="${esc(k==='idno'?sbrIdFmt(v).replace(/ /g,''):k==='bno'?bkaNo(v):v)}"${k==='idno'||k==='bno'?' inputmode="numeric" style="font-weight:600;letter-spacing:.5px"':''}>`;
  const now=k=>{const v=s[M[k]];return k==='bank'?sbkBank(s):String(v||'')};
  const rows=keys.map(k=>{const cur=now(k),bad=k==='idno'&&!sbrIdOk(R[k]);
    return `<tr><td><label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="checkbox" data-sk="${k}"${cur?'':' checked'}>${SBR_L[k]}</label></td><td>${val(k,R[k])}${bad?'<small style="color:var(--danger)">เลขนี้ตรวจหลักสุดท้ายไม่ผ่าน อาจอ่านผิด</small>':''}</td><td><small class="muted">${cur?'ตอนนี้: '+esc(cur):'ยังว่าง'}</small></td></tr>`}).join('');
  const miss=(fldIs=>fldIs?['idno','name','addr']:['bank','bno','bnm'])(C.fld==='idf').filter(k=>!R[k]);
  dialog(T,keys.length?`<p class="hint" style="margin-top:0">${miss.length?`<b style="color:var(--warn-c,#b26a00)">อ่านไม่ได้: ${miss.map(k=>SBR_L[k]).join(', ')}</b> · `:''}ตรวจให้ตรงกับไฟล์ ติ๊กช่องที่จะใส่ แล้วกด ใส่ลงในช่อง (ช่องที่มีข้อมูลอยู่แล้วจะไม่ติ๊กไว้)</p>
    <div class="tw"><table id="sbrForm"><tbody>${rows}</tbody></table></div><details style="margin-top:8px"><summary class="hint" style="cursor:pointer">ข้อความที่อ่านได้ทั้งหมด</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:180px;overflow:auto">${esc(SBR.raw||'')}</pre></details>`
    :`<p>อ่านข้อมูลจากไฟล์นี้ไม่ได้ ลองรูปที่ชัดขึ้น หรือพิมพ์เองในช่อง</p><details><summary class="hint">ข้อความที่อ่านได้</summary><pre style="white-space:pre-wrap;font-size:11px;max-height:180px;overflow:auto">${esc(SBR.raw||'')}</pre></details>`,
    keys.length?`<button type="button" class="btn pri" data-a="sbrPut">ใส่ลงในช่อง</button>`:'');if(typeof dlgWide==='function')dlgWide(true)}
ACT.sbrPut=()=>{const C=SBR.ctx,s=C&&sbrRow(C.c,C.id);if(!s){$('#dlg').close();return}const M=SBR_MAP[C.c==='com'?'com':'subs'],put=[];
  document.querySelectorAll('#sbrForm [data-sk]').forEach(cb=>{if(!cb.checked)return;const k=cb.dataset.sk,e=document.querySelector(`#sbrForm [data-sr="${k}"]`);if(!e)return;
    let v=e.value.trim();if(k==='bno'||k==='idno')v=v.replace(/\D/g,'');if(!v)return;s[M[k]]=v;if(k==='bank')s.bko='';put.push(SBR_L[k])});
  if(C.c!=='com'&&put.includes('เลขบัตรประชาชน')&&s.ent!=='ind')s.ent='ind';
  $('#dlg').close();save();render();toast(put.length?`ใส่ ${put.join(', ')} แล้ว`:'ไม่ได้ใส่อะไร')};
