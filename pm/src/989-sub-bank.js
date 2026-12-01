/* ---------- 4.99.98 subcontractor bank account, bankbook and ID card (user, 2026-12-01: "เพิ่มช่องรูปบัญกับเลขบัญชีด้วยดีไหม")
   โครงการ › งบและเบิกงวด › ผู้รับเหมาช่วง gets, per subcontractor row (P.subs):
     s.bank  bank code from BKA_BANKS (989-bank-accounts.js), '' = not set; 'OTHER' uses s.bko for the typed name
     s.bno   account number (10 digits print as 123-4-56789-0, bkaNo)
     s.bnm   account name
     s.bkf   bankbook page  {k,name,type,date}   files kept like photos (IndexedDB 'sbk-…', listed in photoKeys in 280
     s.idf   ID card copy   {k,name,type,date}   so backups, folder/cloud sync and phones carry them)
   so a later payment voucher for the subcontractor can print where to transfer. The tax-number column is renamed to say
   an individual's 13-digit ID card number goes there too (ภ.ง.ด.3, 50 ทวิ read s.tax). ---------- */
const SBK_OPTS=()=>[['','–'],...BKA_BANKS.map(b=>[b[0],b[0]==='OTHER'?'อื่น ๆ (พิมพ์ชื่อ)':b[1]])];
const sbkBank=s=>!s.bank?'':s.bank==='OTHER'?(s.bko||'ธนาคารอื่น'):'ธนาคาร'+(BKA_BANKS.find(b=>b[0]===s.bank)||['', ''])[1];
const sbkLabel=s=>[sbkBank(s),bkaNo(s.bno),s.bnm].filter(x=>String(x||'').trim()).join(' · ');
const SBK_F=[['bkf','สมุดบัญชี','📒'],['idf','บัตรประชาชน','🪪']];
function sbkFileCell(s,c){c=c||'subs';return SBK_F.map(([f,t,ic])=>{const x=s[f];
  if(!x||!x.k)return `<button type="button" class="btn sm" data-a="sbkAdd" data-c="${c}" data-id="${s.id}" data-f="${f}" title="แนบรูปหรือ PDF ${t}">+ ${ic} ${t}</button>`;
  const pic=/^image\//.test(x.type||'');
  return `<span class="sbk-f"><button type="button" class="sbk-v" data-a="sbkView" data-c="${c}" data-id="${s.id}" data-f="${f}" title="${esc(t)} · ${esc(x.name||'')} · แนบเมื่อ ${esc(thDL(x.date))}">${pic?`<img data-ph="${esc(x.k)}" alt="${esc(t)}">`:'<i>📄</i>'}<small>${ic} ${t}</small></button><button type="button" class="sbk-r" data-a="sbkRead" data-c="${c}" data-id="${s.id}" data-f="${f}" title="อ่านข้อมูลจากไฟล์${esc(t)}มาเติมในช่อง" aria-label="อ่านข้อมูลจากไฟล์${esc(t)}">🔎</button><button type="button" class="x" data-a="sbkDel" data-c="${c}" data-id="${s.id}" data-f="${f}" title="ลบไฟล์${t}" aria-label="ลบไฟล์${t}">✕</button></span>`}).join('')}
// bank picker bound to <p>.bank, with a typed name (<p>.bko) when it is 'OTHER'; also used by ใบเบิกค่าคอม (989-commission.js)
function sbkBankSel(p,s){return `<select data-p="${p}.bank" aria-label="ธนาคาร">${SBK_OPTS().map(([k,l])=>`<option value="${esc(k)}"${k===(s.bank||'')?' selected':''}>${esc(l)}</option>`).join('')}</select>${s.bank==='OTHER'?`<input data-p="${p}.bko" value="${esc(s.bko||'')}" placeholder="ชื่อธนาคาร" aria-label="ชื่อธนาคาร" style="margin-top:4px">`:''}`}
function sbkBankCell(s){return `<td style="min-width:150px">${sbkBankSel(`subs.${s.id}`,s)}</td>`}
const SBK_COLS=[{k:'bank',h:'ธนาคาร',t:'calc',raw:1,f:sbkBankCell,tv:sbkBank},{k:'bno',h:'เลขที่บัญชี',w:130},{k:'bnm',h:'ชื่อบัญชี',w:170},
  {h:'สมุดบัญชี / บัตรประชาชน',t:'calc',f:s=>`<div class="sbk-fs">${sbkFileCell(s)}</div>`,tv:s=>SBK_F.filter(([f])=>s[f]&&s[f].k).map(([,t])=>t).join(', ')}];
// a 'raw' calc column draws its own <td> (the bank select needs data-p, which plain calc cells do not get)
{const f=cell;cell=function(base,r,c){return c.raw&&c.t==='calc'?c.f(r):f.call(this,base,r,c)}}
{const f=gtable;gtable=function(base,rows,cols,o){
  // 4.99.99 a project whose BOQ has one work category: subcontractors without one take it (user: "ต้องเลือกเองด้วยหรอ")
  if(base==='subs'&&Array.isArray(rows)&&typeof groupsInBoq==='function'){const G=groupsInBoq();if(G.length===1){let ch=0;rows.forEach(r=>{if(r&&!r.g){r.g=G[0];ch=1}});if(ch)setTimeout(save,0)}}
  if(base==='subs'&&Array.isArray(cols)&&!cols.some(c=>c.k==='bno')){
    cols=cols.map(c=>c.k==='tax'?Object.assign({},c,{h:'เลขผู้เสียภาษี / เลขบัตรประชาชน',w:150}):c);
    const i=cols.findIndex(c=>c.k==='addr');cols=i<0?[...cols,...SBK_COLS]:[...cols.slice(0,i+1),...SBK_COLS,...cols.slice(i+1)];
    if(TABLES.subs)TABLES.subs.cols=cols}
  return f.call(this,base,rows,cols,o)}}
// the row a file button belongs to: a subcontractor of the open project, a commission request (data-c="com") or a payment's slip (data-c="spay", 989-sub-slip.js)
const sbkRowB=b=>b.dataset.c==='kci'?(([i,k])=>{const e=((DB.co&&DB.co.com)||[]).find(x=>x.id===i);return e&&(e.inst||[]).find(x=>x.id===k)})(String(b.dataset.id).split('~')):b.dataset.c==='spay'?P&&(P.spay||[]).find(x=>x.id===b.dataset.id):b.dataset.c==='com'?((DB.co&&DB.co.com)||[]).find(x=>x.id===b.dataset.id):P&&(P.subs||[]).find(s=>s.id===b.dataset.id);
ACT.sbkAdd=b=>{const s=sbkRowB(b),fld=b.dataset.f,t=(SBK_F.find(x=>x[0]===fld)||[])[1];if(!s||!t)return;
  const fi=$('#fileIn');fi.accept='image/*,application/pdf';fi.multiple=false;
  fi.onchange=async()=>{const file=fi.files[0];fi.value='';if(!file)return;
    const pdf=/pdf/.test(file.type||'')||/\.pdf$/i.test(file.name);
    if(pdf&&file.size>8e6){toast('ไฟล์ PDF ใหญ่เกิน 8 MB ถ่ายรูปหรือสแกนใหม่ให้เล็กลง');return}
    let v;try{v=pdf?await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)}):await shrink(file,1600,.8)}catch(e){toast('เปิดไฟล์นี้ไม่ได้');return}
    const k='sbk-'+uid();try{await IDB.put(k,v)}catch(e){toast('เก็บไฟล์ไม่ได้');return}phCache[k]=v;
    const old=s[fld];s[fld]={k,name:file.name,type:pdf?'application/pdf':'image/jpeg',date:today()};
    if(old&&old.k&&old.k!==k&&!((DB.co&&DB.co.com)||[]).some(x=>x!==s&&x[fld]&&x[fld].k===old.k))IDB.del(old.k).catch(()=>{});
    try{if(typeof folderOn==='function'&&folderOn())fWrite(await fSub('photos'),k+'.txt',v).catch(()=>{})}catch(e){}
    save();render();toast(`แนบ${t}ของ ${s.name||'ผู้รับเงิน'} แล้ว`);
    // 4.99.99: read the bank account / ID card details out of it (989-sub-read.js)
    if(typeof sbkRead==='function')sbkRead(b.dataset.c||'subs',s.id,fld)};
  fi.click()};
ACT.sbkView=async b=>{const s=sbkRowB(b),x=s&&s[b.dataset.f];if(!x||!x.k)return;const w=window.open('','_blank');const v=await phSrc(x.k);
  if(!v){if(w)w.close();toast('ไม่พบไฟล์ในเครื่องนี้ เปิดจากเครื่องที่แนบไฟล์ หรือแนบใหม่อีกครั้ง');return}
  let u;try{const bl=await (await fetch(v)).blob();u=URL.createObjectURL(new Blob([bl],{type:x.type||bl.type}))}catch(e){u=v}
  if(w)w.location.href=u;else{const a=document.createElement('a');a.href=u;a.download=x.name||'file';document.body.appendChild(a);a.click();a.remove()}};
ACT.sbkDel=b=>{const s=sbkRowB(b),fld=b.dataset.f,t=(SBK_F.find(x=>x[0]===fld)||[])[1];if(!s||!s[fld]||!confirm(`ลบไฟล์${t}ของ ${s.name||'ผู้รับเหมาช่วง'}?`))return;
  const k=s[fld].k;delete s[fld];if(k&&!((DB.co&&DB.co.com)||[]).some(x=>x[fld]&&x[fld].k===k))IDB.del(k).catch(()=>{});save();render()};
document.head.insertAdjacentHTML('beforeend',`<style>
.sbk-fs{display:flex;gap:6px;flex-wrap:nowrap;align-items:center}
.sbk-fs .btn{white-space:nowrap}
.sbk-f{position:relative;display:inline-flex}
.sbk-v{display:flex;flex-direction:column;align-items:center;gap:2px;padding:3px 5px;border:1px solid var(--line,#ccd);border-radius:8px;background:transparent;color:inherit;cursor:pointer;font:inherit}
.sbk-v img{width:54px;height:36px;object-fit:cover;border-radius:4px;display:block}
.sbk-v i{font-style:normal;font-size:22px;line-height:36px;height:36px}
.sbk-v small{font-size:10.5px;white-space:nowrap}
.sbk-f .sbk-r{position:absolute;bottom:-7px;right:-7px;width:20px;height:20px;padding:0;font-size:11px;line-height:18px;border-radius:50%;border:1px solid var(--line,#ccd);background:var(--card,#fff);cursor:pointer}
.sbk-f .x{position:absolute;top:-7px;right:-7px;width:18px;height:18px;line-height:16px;padding:0;font-size:10px;border-radius:50%}
</style>`);
