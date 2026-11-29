/* ---------- 4.99.94 company bank accounts on quotations, invoices and billing notes (user, 2026-11-29: "ในPM เรามีแนบเลขบัญชีไหม"
   then "ทำได้เลย") ----------
   The company's own accounts for customers to pay into live in co.banks, set once in ตั้งค่า › ข้อมูลบริษัท:
   {id, bank (code in BKA_BANKS, 'OTHER' uses bname), bname, branch, type 'sav'|'cur', no, name, def}. One may be the default (def).
   Each document chooses which account prints in a box above its signatures, in .bank on the document:
   '' = the company's default account, 'all' = every account, an account id = that one, 'none' = no box.
   Quotation: Q.bank (every quotation form that has signatures; the government ปร. forms have none and are left alone).
   Progress claim (ใบเบิกงวด) and ใบแจ้งหนี้ / ใบกำกับภาษี: the bill's b.bank. ใบวางบิล: the billing note's d.bank.
   No account in co.banks = nothing printed, so documents look exactly as before until the company enters one. */
const BKA_BANKS=[['KBANK','กสิกรไทย','Kasikornbank','#138F2D'],['SCB','ไทยพาณิชย์','Siam Commercial Bank','#4E2A84'],['BBL','กรุงเทพ','Bangkok Bank','#1E4598'],
 ['KTB','กรุงไทย','Krungthai Bank','#00A1E0'],['BAY','กรุงศรีอยุธยา','Krungsri (Bank of Ayudhya)','#E9A800'],['TTB','ทหารไทยธนชาต (ttb)','TMBThanachart Bank (ttb)','#0050F0'],
 ['GSB','ออมสิน','Government Savings Bank','#EB198D'],['BAAC','ธ.ก.ส.','BAAC','#4B9B3A'],['GHB','อาคารสงเคราะห์','Government Housing Bank','#F57D23'],
 ['UOB','ยูโอบี','UOB (Thai)','#0B3B8C'],['CIMB','ซีไอเอ็มบี ไทย','CIMB Thai','#B5121B'],['KKP','เกียรตินาคินภัทร','Kiatnakin Phatra Bank','#5F4B8B'],
 ['LHB','แลนด์ แอนด์ เฮ้าส์','LH Bank','#5B6770'],['TISCO','ทิสโก้','TISCO Bank','#12549E'],['ICBC','ไอซีบีซี (ไทย)','ICBC (Thai)','#C4161C'],['OTHER','อื่น ๆ (พิมพ์ชื่อเอง)','Other','#455A64']];
const bkaBank=a=>BKA_BANKS.find(x=>x[0]===a.bank)||BKA_BANKS[BKA_BANKS.length-1];
const bkaList=()=>(CO().banks||[]).filter(a=>a&&String(a.no||'').trim());
const bkaDef=()=>{const L=bkaList();return L.find(a=>a.def)||L[0]||null};
// the accounts a document prints: '' default, 'all', an id, 'none'
const bkaFor=v=>{const L=bkaList();if(!L.length||v==='none')return [];if(v==='all')return L;const a=v&&L.find(x=>x.id===v);return a?[a]:[bkaDef()].filter(Boolean)};
// 10 digits typed without dashes print as 123-4-56789-0, the way Thai banks write them
const bkaNo=s=>{s=String(s||'').trim();return /^\d{10}$/.test(s)?`${s.slice(0,3)}-${s[3]}-${s.slice(4,9)}-${s[9]}`:s};
const bkaName=(a,en)=>{const b=bkaBank(a);if(b[0]==='OTHER')return a.bname||'';return en?b[2]:'ธนาคาร'+b[1]};
const bkaLabel=a=>{const b=bkaBank(a);return [b[0]==='OTHER'?(a.bname||'ธนาคารอื่น'):b[1],bkaNo(a.no),a.name].filter(Boolean).join(' · ')};

// ---- the box on paper. lang 'th' | 'en' | 'bi' (bilingual, as the quotation forms)
function bkaBox(L,lang,qm){if(!L||!L.length)return '';const en=lang==='en',bi=lang==='bi',C=CO();
  const t=(th,e)=>en?e:bi?`${th} <span class="bka-en">${e}</span>`:th;
  const row=a=>{const b=bkaBank(a),ty=a.type==='cur'?t('กระแสรายวัน','Current'):t('ออมทรัพย์','Savings');
    return `<div class="bka-r"><i style="background:${b[3]}">${esc(b[0]==='OTHER'?String(a.bname||'?').trim().slice(0,1):b[0])}</i>
      <div class="bka-b"><b>${esc(bkaName(a,en))}${bi&&b[0]!=='OTHER'?` <span class="bka-en">${esc(b[2])}</span>`:''}</b><small>${a.branch?`${t('สาขา','Branch')} ${esc(String(a.branch).trim().replace(/^สาขา\s*/,''))} · `:''}${ty}</small></div>
      <div class="bka-n"><small>${t('เลขที่บัญชี','Account No.')}</small><b>${esc(bkaNo(a.no))}</b></div>
      <div class="bka-a"><small>${t('ชื่อบัญชี','Account name')}</small><b>${esc(a.name||C.name||'')}</b></div></div>`};
  const note=String(C.bankNote||'').trim();
  return `<div class="bka${qm?' bka-qm':''}"><div class="bka-h">${t('ชำระเงินโดยโอนเข้าบัญชี','Payment by bank transfer')}${L.length>1?` <small>${t('บัญชีใดบัญชีหนึ่ง','any one account')}</small>`:''}</div>${L.map(row).join('')}${note?`<div class="bka-note">${esc(note)}</div>`:''}</div>`}
document.head.insertAdjacentHTML('beforeend',`<style>
.bka{border:1px solid #C9D6DD;border-radius:8px;padding:7px 10px 6px;margin:10px 0 8px;break-inside:avoid;page-break-inside:avoid;font-size:12px;line-height:1.35;color:#1d2b36;background:#fff}
.bka-h{font-weight:700;font-size:12.5px;margin-bottom:4px}.bka-h small,.bka .bka-en{font-weight:400;color:#6b7a86;display:inline;font-size:.86em}.bka-r small .bka-en{font-size:1em}
.bka-r{display:grid;grid-template-columns:30px minmax(0,1.25fr) minmax(0,1fr) minmax(0,1.4fr);gap:4px 10px;align-items:center;padding:4px 0;border-top:1px dashed #DCE5EA}
.bka-r:first-of-type{border-top:0}
.bka-r>i{width:28px;height:28px;border-radius:50%;color:#fff;font:700 7.5px/28px system-ui,sans-serif;text-align:center;font-style:normal;letter-spacing:-.2px;overflow:hidden;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bka-r small{display:block;color:#6b7a86;font-size:10.5px}.bka-r b{font-weight:600}
.bka-n b{font-size:14.5px;letter-spacing:.4px;font-variant-numeric:tabular-nums;white-space:nowrap}
.bka-note{margin-top:4px;padding-top:4px;border-top:1px dashed #DCE5EA;color:#44525e;font-size:11px}
.bka-qm{border-color:var(--ql,#C9D6DD);border-left:4px solid var(--qt,#1C8F9B);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.bka-qm .bka-h{color:var(--qn,#16324F)}
.bka-pv{max-width:760px}.bka-set td input,.bka-set td select{min-width:0;width:100%}
.bka-set td.c{text-align:center}.bka-def{border:1px solid var(--line);border-radius:999px;padding:3px 10px;background:none;cursor:pointer;font:inherit;font-size:12.5px;white-space:nowrap}
.bka-def.on{background:var(--good,#2e7d32);border-color:var(--good,#2e7d32);color:#fff}
@media(max-width:700px){.bka-r{grid-template-columns:28px 1fr}.bka-n,.bka-a{grid-column:2}}
</style>`);
// put the box above the signatures of each document in a printout (all of them, e.g. the equipment and installation quotations)
function bkaPut(h,box){if(!h||!box)return h;
  for(const m of ['<div class="qm-sg">','<div class="sg1">','<div class="xb-s">','<div class="sign"']){if(h.indexOf(m)>=0)return h.split(m).join(box+m)}
  return h}

// ---- quotation
{const f=PRINT.quote;PRINT.quote=function(id){const h=f.apply(this,arguments),Q=(CO().quotes||[]).find(q=>q.id===id);if(!h||!Q)return h;
  try{const L=bkaFor(Q.bank);if(!L.length)return h;const qm=h.indexOf('<div class="qm')>=0,lang=qm&&typeof qmLang==='function'?qmLang(Q):'th';
    return bkaPut(h,bkaBox(L,lang==='th'||lang==='en'||lang==='bi'?lang:'th',qm))}catch(e){console.error(e);return h}}}
// ---- progress claim, invoice / tax invoice (the bill's account), billing note
{const f=PRINT.bill;PRINT.bill=function(id){const h=f.apply(this,arguments),b=(P.bills||[]).find(x=>x.id===id);try{return b?bkaPut(h,bkaBox(bkaFor(b.bank),'th')):h}catch(e){return h}}}
{const f=taxInv;taxInv=function(id){const h=f.apply(this,arguments),b=(P.bills||[]).find(x=>x.id===id);try{return b?bkaPut(h,bkaBox(bkaFor(b.bank),'th')):h}catch(e){return h}}}
{const f=PRINT.bn;PRINT.bn=function(id){const h=f.apply(this,arguments),d=(CO().bnotes||[]).find(x=>x.id===id);try{return d?bkaPut(h,bkaBox(bkaFor(d.bank),'th')):h}catch(e){return h}}}

// ---- the choice on each document's screen
function bkaPick(path,v,lab){const L=bkaList();
  if(!L.length)return `<label>${lab||'บัญชีรับชำระเงิน'}<button type="button" class="btn sm" data-a="bkaGo" style="justify-content:flex-start">+ ตั้งบัญชีธนาคารบริษัท</button></label>`;
  const d=bkaDef(),o=[['','ค่าเริ่มต้น: '+bkaLabel(d)],...(L.length>1?[['all','ทุกบัญชี ('+L.length+')']]:[]),...L.filter(a=>a!==d).map(a=>[a.id,bkaLabel(a)]),['none','ไม่แสดงบัญชี']];
  const cur=o.some(x=>x[0]===(v||''))?(v||''):'';
  return `<label class="w2" title="บัญชีที่พิมพ์ท้ายเอกสารให้ลูกค้าโอนเงิน ตั้งบัญชีได้ที่ ตั้งค่า › ข้อมูลบริษัท">${lab||'บัญชีรับชำระเงิน'}<select data-p="${path}.bank">${o.map(([k,l])=>`<option value="${esc(k)}"${k===cur?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`}
ACT.bkaGo=()=>{S.dept='set';if(typeof pgGo==='function')pgGo(['co','coset','']);else{S.mode='co';S.ctab='coset'}render();setTimeout(()=>{const e=$('#bkaCard');if(e)e.scrollIntoView({block:'start',behavior:'smooth'})},120)};
// quotation editor: next to ผู้เสนอราคา, before the tick boxes
{const f=salesQuote;salesQuote=function(){const h=f.apply(this,arguments);try{const m=h.match(/data-p="co\.quotes\.([^".]+)\.terms"/);if(!m)return h;const Q=CO().quotes.find(q=>q.id===m[1]);if(!Q)return h;
  const k=h.indexOf('<div class="qopts"');const lab=bkaPick(`co.quotes.${Q.id}`,Q.bank);
  if(k>=0)return h.slice(0,k)+lab+h.slice(k);const j=h.indexOf('<label class="full">เงื่อนไข<textarea');return j>=0?h.slice(0,j)+lab+h.slice(j):h}catch(e){return h}}}
// progress claim editor (the bill's account prints on the claim and on its ใบแจ้งหนี้ / ใบกำกับภาษี)
{const f=costBill;costBill=function(){const h=f.apply(this,arguments);try{return h.replace(/<label class="full">หมายเหตุ<input data-p="bills\.([^".]+)\.note"/,(all,id)=>{const b=P.bills.find(x=>x.id===id);return b?bkaPick(`bills.${id}`,b.bank,'บัญชีรับชำระเงิน (ใบเบิก / ใบแจ้งหนี้)')+all:all})}catch(e){return h}}}
// billing note editor
{const f=acctBn;acctBn=function(){const h=f.apply(this,arguments);try{return h.replace(/<label class="full">หมายเหตุ<input data-p="co\.bnotes\.([^".]+)\.note"/,(all,id)=>{const d=(CO().bnotes||[]).find(x=>x.id===id);return d?bkaPick(`co.bnotes.${id}`,d.bank)+all:all})}catch(e){return h}}}

// ---- ตั้งค่า › ข้อมูลบริษัท: the accounts
function bkaCard(){const C=CO(),A=C.banks||[],L=bkaList();
  const rows=A.map(a=>{const p=`co.banks.${a.id}`;return `<tr><td style="min-width:150px"><select data-p="${p}.bank" aria-label="ธนาคาร">${BKA_BANKS.map(([k,th])=>`<option value="${k}"${k===(a.bank||'')?' selected':''}>${esc(th)}</option>`).join('')}</select>${a.bank==='OTHER'?`<input data-p="${p}.bname" value="${esc(a.bname||'')}" placeholder="ชื่อธนาคาร" aria-label="ชื่อธนาคาร" style="margin-top:4px">`:''}</td>
    <td style="min-width:120px"><input data-p="${p}.branch" value="${esc(a.branch||'')}" placeholder="เช่น บางนา" aria-label="สาขา"></td>
    <td style="min-width:110px"><select data-p="${p}.type" aria-label="ประเภทบัญชี"><option value="sav"${a.type!=='cur'?' selected':''}>ออมทรัพย์</option><option value="cur"${a.type==='cur'?' selected':''}>กระแสรายวัน</option></select></td>
    <td style="min-width:140px"><input data-p="${p}.no" value="${esc(a.no||'')}" placeholder="เช่น 123-4-56789-0" inputmode="numeric" aria-label="เลขที่บัญชี"></td>
    <td style="min-width:200px"><input data-p="${p}.name" value="${esc(a.name||'')}" placeholder="${esc(C.name||'ชื่อบัญชีตามสมุดบัญชี')}" aria-label="ชื่อบัญชี"></td>
    <td class="c"><button type="button" class="bka-def${bkaDef()===a?' on':''}" data-a="bkaDef" data-id="${a.id}">${bkaDef()===a?'✓ ค่าเริ่มต้น':'ตั้งเป็นค่าเริ่มต้น'}</button></td>
    <td><button type="button" class="x" data-a="delRow" data-c="co.banks" data-id="${a.id}" title="ลบบัญชีนี้">×</button></td></tr>`}).join('');
  return `<section class="card" id="bkaCard"><h2><span>บัญชีธนาคารบริษัท (สำหรับลูกค้าโอนเงิน)</span><span class="sp"></span><button type="button" class="btn sm pri" data-a="bkaAdd">+ เพิ่มบัญชี</button></h2>
  <p class="hint">บัญชีที่ใส่ไว้ที่นี่พิมพ์ท้ายใบเสนอราคา ใบเบิกงวด ใบแจ้งหนี้ / ใบกำกับภาษี และใบวางบิล เหนือช่องลงนาม ทุกใบใช้บัญชีค่าเริ่มต้น เปลี่ยนเป็นบัญชีอื่น ทุกบัญชี หรือไม่แสดง ได้ที่ช่อง “บัญชีรับชำระเงิน” ของแต่ละใบ</p>
  <div class="tw"><table class="bka-set"><thead><tr><th>ธนาคาร</th><th>สาขา</th><th>ประเภท</th><th>เลขที่บัญชี</th><th>ชื่อบัญชี</th><th></th><th></th></tr></thead><tbody>${rows||'<tr><td colspan="7" class="empty">ยังไม่มีบัญชี กด “+ เพิ่มบัญชี”</td></tr>'}</tbody></table></div>
  <div class="form" style="margin-top:10px"><label class="full">ข้อความใต้บัญชี (ไม่บังคับ)<input data-p="co.bankNote" value="${esc(C.bankNote||'')}" placeholder="เช่น โอนแล้วโปรดส่งหลักฐานการโอนมาที่ ${esc(C.email||'อีเมลบริษัท')}"></label></div>
  ${L.length?`<h3 class="fm-g" style="margin-top:12px">ตัวอย่างบนเอกสาร</h3><div class="bka-pv">${bkaBox(L.length>1?L:[bkaDef()],'th')}</div>`:''}</section>`}
ACT.bkaAdd=()=>{const C=CO();if(!Array.isArray(C.banks))C.banks=[];C.banks.push({id:uid(),bank:'KBANK',bname:'',branch:'',type:'sav',no:'',name:C.name||'',def:!C.banks.length});save();render();
  setTimeout(()=>{const r=document.querySelectorAll('.bka-set tbody tr'),e=r[r.length-1]&&r[r.length-1].querySelector('[data-p$=".no"]');if(e)e.focus()},80)};
ACT.bkaDef=b=>{(CO().banks||[]).forEach(a=>a.def=a.id===b.dataset.id);save();render()};
{const f=CVIEWS.coset;CVIEWS.coset=function(){const h=f.apply(this,arguments);let k=h.indexOf('data-p="co.terms"');k=k<0?-1:h.indexOf('</section>',k);return k<0?h+bkaCard():h.slice(0,k+10)+bkaCard()+h.slice(k+10)}}

if(typeof I18N==='object'&&I18N.en&&I18N.en.x){const X=I18N.en.x;Object.entries({
  'บัญชีธนาคารบริษัท (สำหรับลูกค้าโอนเงิน)':'Company bank accounts (for customers to pay into)','+ เพิ่มบัญชี':'+ Add account',
  'บัญชีที่ใส่ไว้ที่นี่พิมพ์ท้ายใบเสนอราคา ใบเบิกงวด ใบแจ้งหนี้ / ใบกำกับภาษี และใบวางบิล เหนือช่องลงนาม ทุกใบใช้บัญชีค่าเริ่มต้น เปลี่ยนเป็นบัญชีอื่น ทุกบัญชี หรือไม่แสดง ได้ที่ช่อง “บัญชีรับชำระเงิน” ของแต่ละใบ':'The accounts entered here print above the signatures of quotations, progress claims, invoices / tax invoices and billing notes. Every document uses the default account; choose another account, all accounts or none in each document\'s “Payment account” box.',
  'ธนาคาร':'Bank','สาขา':'Branch','ประเภท':'Type','เลขที่บัญชี':'Account No.','ชื่อบัญชี':'Account name','ออมทรัพย์':'Savings','กระแสรายวัน':'Current',
  'ยังไม่มีบัญชี กด “+ เพิ่มบัญชี”':'No account yet. Press “+ Add account”.','✓ ค่าเริ่มต้น':'✓ Default','ตั้งเป็นค่าเริ่มต้น':'Make default','ลบบัญชีนี้':'Delete this account',
  'ข้อความใต้บัญชี (ไม่บังคับ)':'Note under the accounts (optional)','ตัวอย่างบนเอกสาร':'Preview on documents','ชำระเงินโดยโอนเข้าบัญชี':'Payment by bank transfer','บัญชีใดบัญชีหนึ่ง':'any one account',
  'บัญชีรับชำระเงิน':'Payment account','บัญชีรับชำระเงิน (ใบเบิก / ใบแจ้งหนี้)':'Payment account (claim / invoice)','+ ตั้งบัญชีธนาคารบริษัท':'+ Set up company bank account',
  'ไม่แสดงบัญชี':'No account','อื่น ๆ (พิมพ์ชื่อเอง)':'Other (type the name)','ชื่อธนาคาร':'Bank name','เช่น บางนา':'e.g. Bangna','ชื่อบัญชีตามสมุดบัญชี':'Account name as in the passbook',
  'กสิกรไทย':'Kasikornbank','ไทยพาณิชย์':'Siam Commercial Bank','กรุงเทพ':'Bangkok Bank','กรุงไทย':'Krungthai Bank','กรุงศรีอยุธยา':'Krungsri','ทหารไทยธนชาต (ttb)':'TMBThanachart (ttb)','ออมสิน':'Government Savings Bank',
  'อาคารสงเคราะห์':'Government Housing Bank','ยูโอบี':'UOB','ซีไอเอ็มบี ไทย':'CIMB Thai','เกียรตินาคินภัทร':'Kiatnakin Phatra','แลนด์ แอนด์ เฮ้าส์':'LH Bank','ทิสโก้':'TISCO','ไอซีบีซี (ไทย)':'ICBC (Thai)'}).forEach(([k,v])=>{if(!(k in X))X[k]=v})}
