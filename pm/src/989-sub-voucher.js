/* ---------- 4.99.102 ใบสำคัญจ่ายผู้รับเหมาช่วง (user, 2026-12-01: "หน้าปริ้นไม่มี") ----------
   Each row of การจ่ายเงินผู้รับเหมาช่วง (P.spay) gets 🖨: an A4 payment voucher numbered PV- (x.pvNo, given on the first print) with the
   project, the subcontractor (ID card / tax number, address, bank account from 989-sub-bank.js), the contract, paid before this one,
   this payment, VAT, withholding and net in words, a receipt line for an individual (no tax invoice of their own) and four signatures.
   4.99.104: โครงการ and งาน on rows of their own (pjJob, 967), as on the letters (user: "งานแยกแถวจากโครงการได้ไหม"). */
PFX.push(['PV-','ใบสำคัญจ่ายผู้รับเหมาช่วง']);
{const f=gtable;gtable=function(base,rows,cols,o){if(base==='spay'){o=Object.assign({},o||{});const ex=o.extra;
    o.extra=r=>`${ex?ex(r):''}<button type="button" class="btn sm" data-a="spvPh" data-id="${r.id}" title="รูปผลงานของงวดนี้ (พิมพ์ต่อท้ายใบสำคัญจ่าย)" aria-label="รูปผลงาน">📷${(r.photos||[]).length?' '+r.photos.length:''}</button> <button type="button" class="btn sm" data-a="print" data-k="spv" data-id="${r.id}" title="พิมพ์ใบสำคัญจ่าย" aria-label="พิมพ์ใบสำคัญจ่าย">🖨</button>`}
  return f.call(this,base,rows,cols,o)}}
PRINT.spv=id=>{const x=P&&(P.spay||[]).find(y=>y.id===id);if(!x)return '';const C=CO(),I=P.info||{},s=P.subs.find(y=>y.id===x.sub)||{},c=payCalc(x),ind=s.ent==='ind';
  if(!x.pvNo){x.pvNo=nextNo('PV-',projects().flatMap(q=>(q.spay||[]).filter(y=>y.pvNo).map(y=>({no:y.pvNo}))));save()}
  const L=P.spay.filter(y=>y.sub===x.sub).sort((a,b)=>String(a.date+a.id).localeCompare(String(b.date+b.id))),before=sum(L.slice(0,L.indexOf(x)),y=>n(y.amt));
  const r=(l,v,cl)=>`<tr><th>${l}</th><td${cl?` class="${cl}"`:''}>${v||'&nbsp;'}</td></tr>`,m=v=>fmt(v,2)+' บาท';
  const bk=typeof sbkLabel==='function'?sbkLabel(s):'',sg=l=>`<div><p class="spv-l">&nbsp;</p><p>( ${l==='ผู้รับเงิน'&&s.name?esc(s.name):'..............................'} )</p><b>${l}</b><p>วันที่ ........./........./.........</p></div>`;
  return `<style>#print .spv{font-size:13px;line-height:1.45}#print .spv-lh{display:flex;gap:12px;align-items:center;border-bottom:2px solid #1580c4;padding-bottom:6px;margin-bottom:8px}#print .spv-lh img{max-height:52px;max-width:120px}
  #print .spv h1{text-align:center;margin:6px 0 2px;font-size:20px}#print .spv-no{display:flex;justify-content:space-between;margin-bottom:8px}
  #print .spv table{width:100%;border-collapse:collapse;margin:6px 0}#print .spv th,#print .spv td{border:1px solid #888;padding:4px 8px;vertical-align:top}#print .spv th{width:36%;text-align:left;background:#f3f6f8;font-weight:600;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  #print .spv td.r{text-align:right}#print .spv tr.t th,#print .spv tr.t td{font-weight:700}
  #print .spv-sg{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #888;margin-top:14px;page-break-inside:avoid}#print .spv-sg>div{border-right:1px solid #888;padding:24px 6px 6px;text-align:center;font-size:12px}#print .spv-sg>div:last-child{border-right:0}
  #print .spv-sg p{margin:0}#print .spv-l{border-bottom:1px dotted #000;min-height:18px;margin:0 8px 2px!important}#print .spv-sg b{display:block;margin:3px 0}
  #print .spv-rc{margin-top:10px;padding:8px 10px;border:1px dashed #888;font-size:12.5px}</style>
  <div class="spv" data-doc-name="${esc(['ใบสำคัญจ่าย',x.pvNo,s.name,P.name].filter(Boolean).join(' '))}">
  <div class="spv-lh">${C.logo?`<img src="${C.logo}" alt="">`:''}<div><b>${esc(I.company||C.name||'')}</b><br>${esc(C.addr||'')}${C.tax?`<br>เลขประจำตัวผู้เสียภาษี ${esc(C.tax)}`:''}</div></div>
  <h1>ใบสำคัญจ่าย</h1><div class="spv-no"><span>ค่าจ้างผู้รับเหมาช่วง${ind?' (บุคคลธรรมดา)':''}</span><span>เลขที่ <b>${esc(x.pvNo)}</b> · วันที่ ${thDL(x.date)}</span></div>
  <table><tbody>${r('จ่ายให้',esc(s.name))}${r(ind?'เลขบัตรประชาชน':'เลขประจำตัวผู้เสียภาษี',esc(s.tax))}${r('ที่อยู่',esc(s.addr))}${s.phone?r('โทร',esc(s.phone)):''}${r('โอนเข้าบัญชี',esc(bk))}</tbody></table>
  <table><tbody>${(J=>J.pj?r('โครงการ',esc(J.pj))+r('งาน',esc(J.job)):r('โครงการ',esc(J.job)))(typeof pjJob==='function'?pjJob(P):{pj:'',job:P.name})}${I.client?r('ผู้ว่าจ้าง',esc(I.client)):''}${r('ขอบเขตงาน',esc(s.scope))}${r('งวด / รายละเอียด',esc(x.desc))}
    ${n(s.value)?r('มูลค่าสัญญา',m(n(s.value)),'r')+r('จ่ายแล้วก่อนหน้านี้',m(before),'r')+r('คงเหลือหลังจ่ายงวดนี้',m(n(s.value)-before-n(x.amt)),'r'):''}</tbody></table>
  <table><tbody>${r('ค่าจ้างงวดนี้ (ก่อน VAT)',m(c.a),'r')}${c.v?r('ภาษีมูลค่าเพิ่ม 7%',m(c.v),'r'):''}${c.w?r(`หัก ณ ที่จ่าย ${fmtq(x.whtp)}% (${ind?'ภ.ง.ด.3':'ภ.ง.ด.53'})`,'-'+m(c.w),'r'):''}
    <tr class="t"><th>จ่ายสุทธิ</th><td class="r">${m(c.net)}</td></tr><tr><th>ตัวอักษร</th><td class="r">(${esc(bahtText(c.net))})</td></tr>${x.taxNo?r('เลขที่ใบกำกับภาษี',esc(x.taxNo)):''}</tbody></table>
  <div class="spv-rc">ข้าพเจ้า ${esc(s.name||'..............................')} ได้รับเงินจำนวน ${fmt(c.net,2)} บาท (${esc(bahtText(c.net))}) ไว้ถูกต้องแล้ว${[s.idf?'สำเนาบัตรประชาชน':'',s.bkf?'สำเนาสมุดบัญชี':''].filter(Boolean).length?' · แนบ'+[s.idf?'สำเนาบัตรประชาชน':'',s.bkf?'สำเนาสมุดบัญชี':''].filter(Boolean).join(' และ '):''}</div>
  <div class="spv-sg">${sg('ผู้จัดทำ')}${sg('ผู้ตรวจสอบ')}${sg('ผู้อนุมัติ')}${sg('ผู้รับเงิน')}</div></div>${spvAtt(`ใบสำคัญจ่าย ${x.pvNo}`,x.photos,Object.assign({},s,{slip:x.slip}))}`};
/* 4.99.105 (user: "อยากให้แนบรูปด้วยจะดีไหม"): each payment keeps its work photos (x.photos, IndexedDB 'ph-…', in photoKeys 280);
   the voucher prints them, and the payee's ID card and bankbook copies when they are pictures, on a page after it. */
function spvAtt(title,ph,s){const P2=(ph||[]).map(k=>{const o=spvSiteOf(k);return `<figure><img data-ph="${esc(k)}" alt=""><figcaption>${o?esc([`รูปหน้างาน ${thD(o.d)}`,o.cap].filter(Boolean).join(' · ')):'รูปผลงาน'}</figcaption></figure>`}),
    D=[['slip','หลักฐานการโอนเงิน'],['idf','สำเนาบัตรประชาชน'],['bkf','สำเนาสมุดบัญชี']].filter(([f])=>s&&s[f]&&s[f].k&&/^image\//.test(s[f].type||'')).map(([f,l])=>`<figure><img data-ph="${esc(s[f].k)}" alt=""><figcaption>${l} · ${esc(s.name||'')}</figcaption></figure>`),
    pdf=[['slip','หลักฐานการโอนเงิน'],['idf','สำเนาบัตรประชาชน'],['bkf','สำเนาสมุดบัญชี']].filter(([f])=>s&&s[f]&&s[f].k&&!/^image\//.test(s[f].type||'')).map(([,l])=>l);
  if(!P2.length&&!D.length)return '';
  return `<style>#print .spv-at{page-break-before:always;break-before:page}#print .spv-at h2{font-size:16px;margin:0 0 8px}#print .spv-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  #print .spv-g figure{margin:0;border:1px solid #bbb;border-radius:4px;padding:4px;page-break-inside:avoid;break-inside:avoid}#print .spv-g img{width:100%;height:62mm;object-fit:contain;display:block;background:#fafafa}
  #print .spv-g figcaption{font-size:11px;text-align:center;margin-top:2px}</style>
  <div class="spv-at"><h2>เอกสารแนบ ${esc(title)}</h2><div class="spv-g">${D.join('')}${P2.join('')}</div>${pdf.length?`<p style="font-size:11.5px;margin-top:6px">${pdf.join(' และ ')} เป็นไฟล์ PDF เปิดดูและพิมพ์แยกได้ที่ตารางผู้รับเหมาช่วง</p>`:''}</div>`}
ACT.spvPh=b=>{const x=P&&(P.spay||[]).find(y=>y.id===b.dataset.id);if(!x)return;const s=P.subs.find(y=>y.id===x.sub)||{},L=x.photos||[];
  dialog(`รูปผลงาน ${esc(x.desc||'')} · ${esc(s.name||'')}`,`<p class="hint" style="margin-top:0">รูปจะพิมพ์ต่อท้ายใบสำคัญจ่ายของงวดนี้ พร้อมสำเนาบัตรและสมุดบัญชีของผู้รับเหมา</p>
    <div class="ph">${L.map(k=>`<figure><img data-ph="${esc(k)}" alt="รูปผลงาน"><button type="button" class="x" data-a="spvPhDel" data-id="${x.id}" data-k="${esc(k)}" aria-label="ลบรูป">✕</button></figure>`).join('')||'<p class="muted">ยังไม่มีรูป</p>'}</div>
    ${spvSiteBox(x)}`,
    `<button type="button" class="btn" data-a="spvPhSite" data-id="${x.id}">✓ ใช้รูปหน้างานที่ติ๊ก</button> <button type="button" class="btn pri" data-a="spvPhAdd" data-id="${x.id}">+ เพิ่มรูปจากเครื่อง</button>`);
  if(typeof dlgWide==='function')dlgWide(true);fillPhotos($('#dlg'))};
/* 4.99.106 (user: "ดึงรูปมาจากหน้างานดีไหม"): the 📷 dialog also lists the project's site photos (รายงานประจำวัน, punch list, NCR),
   by default those dated after this subcontractor's previous payment up to this one; ticked ones are added to x.photos by key (no copy). */
const SPVS={};
function spvSitePh(){const L=[];(P.daily||[]).forEach(d=>(d.photos||[]).forEach(k=>L.push({k,d:d.date||'',cap:(d.caps||{})[k]||'',src:'รายงานประจำวัน'})));
  (P.punch||[]).forEach(r=>(r.photos||[]).forEach(k=>L.push({k,d:r.found||'',cap:r.item||'',src:'Punch list'})));
  (P.ncr||[]).forEach(r=>(r.photos||[]).forEach(k=>L.push({k,d:r.date||'',cap:r.desc||'',src:'NCR'})));
  return L.filter(o=>o.k).sort((a,b)=>b.d.localeCompare(a.d))}
function spvSiteOf(k){return P?spvSitePh().find(o=>o.k===k):null}
function spvSiteBox(x){const A=spvSitePh();if(!A.length)return '<p class="hint">ยังไม่มีรูปหน้างานในโครงการนี้ (รายงานประจำวัน, Punch list, NCR)</p>';
  const L=P.spay.filter(y=>y.sub===x.sub&&y.id!==x.id&&y.date&&x.date&&y.date<x.date).map(y=>y.date).sort(),lo=L[L.length-1]||'',hi=x.date||'';
  const inR=A.filter(o=>(!lo||o.d>lo)&&(!hi||o.d<=hi)),all=SPVS.all===x.id||!inR.length,V=all?A:inR,have=new Set(x.photos||[]);
  return `<h3 style="margin:14px 0 4px;font-size:15px">เลือกจากรูปหน้างาน</h3><p class="hint" style="margin:0 0 6px">${all?`ทุกรูปของโครงการ ${A.length} รูป`:`${lo?`หลังงวดก่อน (${thD(lo)})`:'ตั้งแต่เริ่มงาน'} ถึงวันที่จ่ายงวดนี้ (${thD(hi)}) · ${inR.length} รูป`}
    ${inR.length&&inR.length<A.length?` · <button type="button" class="btn ghost sm" data-a="spvPhAll" data-id="${x.id}">${all?'เฉพาะช่วงงวดนี้':'ดูทุกวัน'}</button>`:''}</p>
    <div class="ph spv-site">${V.map(o=>`<figure><label><img data-ph="${esc(o.k)}" alt="${esc(o.cap||'รูปหน้างาน')}"><span><input type="checkbox" data-spk="${esc(o.k)}"${have.has(o.k)?' checked disabled':''}> ${esc(thD(o.d))}</span></label><figcaption>${esc(o.src)}${o.cap?' · '+esc(o.cap):''}</figcaption></figure>`).join('')}</div>`}
ACT.spvPhAll=b=>{SPVS.all=SPVS.all===b.dataset.id?'':b.dataset.id;ACT.spvPh(b)};
ACT.spvPhSite=b=>{const x=P&&(P.spay||[]).find(y=>y.id===b.dataset.id);if(!x)return;const K=[...$('#dlg').querySelectorAll('[data-spk]:checked:not(:disabled)')].map(c=>c.dataset.spk);
  if(!K.length){toast('ยังไม่ได้ติ๊กรูปหน้างาน');return}x.photos=[...new Set([...(x.photos||[]),...K])];save();render();ACT.spvPh(b);toast(`แนบรูปหน้างาน ${K.length} รูป`)};
document.head.insertAdjacentHTML('beforeend',`<style>.spv-site{max-height:46vh;overflow:auto}.spv-site figure{width:150px}.spv-site label{display:block;cursor:pointer}
.spv-site span{display:flex;gap:4px;align-items:center;font-size:12px;margin-top:3px}.spv-site span input{width:auto;margin:0}.spv-site figcaption{font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}</style>`);
ACT.spvPhAdd=b=>{const x=P&&(P.spay||[]).find(y=>y.id===b.dataset.id);if(!x)return;const f=$('#fileIn');f.accept='image/*';f.multiple=true;
  f.onchange=async()=>{const fs=[...f.files];f.value='';f.multiple=false;let k=0;
    for(const file of fs){try{const d=await shrink(file),key='ph-'+uid();await IDB.put(key,d);phCache[key]=d;(x.photos=x.photos||[]).push(key);k++}catch(e){}}
    save();render();ACT.spvPh({dataset:{id:x.id}});toast(k?`เพิ่มรูป ${k} รูป`:'เพิ่มรูปไม่ได้')};f.click()};
ACT.spvPhDel=b=>{const x=P&&(P.spay||[]).find(y=>y.id===b.dataset.id);if(!x||!confirm('ลบรูปนี้?'))return;x.photos=(x.photos||[]).filter(k=>k!==b.dataset.k);if(!photoKeys().includes(b.dataset.k))IDB.del(b.dataset.k).catch(()=>{});save();render();ACT.spvPh({dataset:{id:x.id}})};
