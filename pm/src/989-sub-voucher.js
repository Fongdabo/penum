/* ---------- 4.99.102 ใบสำคัญจ่ายผู้รับเหมาช่วง (user, 2026-12-01: "หน้าปริ้นไม่มี") ----------
   Each row of การจ่ายเงินผู้รับเหมาช่วง (P.spay) gets 🖨: an A4 payment voucher numbered PV- (x.pvNo, given on the first print) with the
   project, the subcontractor (ID card / tax number, address, bank account from 989-sub-bank.js), the contract, paid before this one,
   this payment, VAT, withholding and net in words, a receipt line for an individual (no tax invoice of their own) and four signatures.
   4.99.104: โครงการ and งาน on rows of their own (pjJob, 967), as on the letters (user: "งานแยกแถวจากโครงการได้ไหม"). */
PFX.push(['PV-','ใบสำคัญจ่ายผู้รับเหมาช่วง']);
{const f=gtable;gtable=function(base,rows,cols,o){if(base==='spay'){o=Object.assign({},o||{});const ex=o.extra;
    o.extra=r=>`${ex?ex(r):''}<button type="button" class="btn sm" data-a="print" data-k="spv" data-id="${r.id}" title="พิมพ์ใบสำคัญจ่าย" aria-label="พิมพ์ใบสำคัญจ่าย">🖨</button>`}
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
  <div class="spv-sg">${sg('ผู้จัดทำ')}${sg('ผู้ตรวจสอบ')}${sg('ผู้อนุมัติ')}${sg('ผู้รับเงิน')}</div></div>`};
