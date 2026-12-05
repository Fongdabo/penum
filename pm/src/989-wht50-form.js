/* ---------- 4.99.137 หนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) ตามแบบของกรมสรรพากร ----------
   User (2026-12-05, comparing with a form pack): "50 ทวิเราเหมือนกันไหม" → "เราทำให้ดีที่สุดเลยนะ".
   The 2.0 printout (320-vat-wht-orien.js) was a short form. This one follows the Revenue Department's layout:
     - ฉบับที่ 1 and ฉบับที่ 2 on pages of their own, เล่มที่ / เลขที่, both parties' 13-digit numbers in boxes;
     - ลำดับที่ … ในแบบ with all seven boxes (ภ.ง.ด.1ก, 1ก พิเศษ, 2, 3, 2ก, 3ก, 53): the number is the row's place in that
       month's ภ.ง.ด.3 or ภ.ง.ด.53 list, the same order the attachment below prints, so the two can be checked against each other;
     - every income type 1–6 (with 4 (ข) in full); the amount goes on its own row: commission 40(2) on row 2, contract work,
       services, rent and transport (คำสั่งตามมาตรา 3 เตรส) on row 5, anything else on row 6 with its own text;
     - กบข./ประกันสังคม/กองทุนสำรองเลี้ยงชีพ, the payer's condition (หัก ณ ที่จ่าย / ออกให้ตลอดไป / ครั้งเดียว / อื่น ๆ),
       signer's name and position, the date issued, the company seal box, the warning and the 13-digit note.
   Before printing a dialog shows what will print and lets the accountant change the income row, its text, the order number,
   the payee's tax number and address (for other costs that have none) and the payer's condition; changes are kept on the
   record (x.w50). Settings (เล่มที่, signer) are kept in CO().w50.
   Also here:
     - ออกเอกสารประจำเดือน: ใบแนบ ภ.ง.ด.3 and ใบแนบ ภ.ง.ด.53 of the month, then every 50 ทวิ of the month, in one print;
     - 50 ทวิ for employees for a tax year (row 1, 40(1), ภ.ง.ด.1ก) from the locked payroll runs, one person or everyone. */
const W50_PND=[['1','ภ.ง.ด.1ก'],['2','ภ.ง.ด.1ก พิเศษ'],['3','ภ.ง.ด.2'],['4','ภ.ง.ด.3'],['5','ภ.ง.ด.2ก'],['6','ภ.ง.ด.3ก'],['7','ภ.ง.ด.53']];
const W50_INC=[['1','1. เงินเดือน ค่าจ้าง เบี้ยเลี้ยง โบนัส ฯลฯ ตามมาตรา 40 (1)'],['2','2. ค่าธรรมเนียม ค่านายหน้า ฯลฯ ตามมาตรา 40 (2)'],
  ['3','3. ค่าแห่งลิขสิทธิ์ ฯลฯ ตามมาตรา 40 (3)'],['4a','4. (ก) ดอกเบี้ย ฯลฯ ตามมาตรา 40 (4) (ก)'],
  ['5','5. การจ่ายเงินได้ที่ต้องหักภาษี ณ ที่จ่าย ตามคำสั่งกรมสรรพากรที่ออกตามมาตรา 3 เตรส (ค่าจ้างทำของ ค่าบริการ ค่าเช่า ค่าขนส่ง ค่าโฆษณา ฯลฯ)'],
  ['6','6. อื่น ๆ (ระบุ)']];
const W50_PAY=[['1','หัก ณ ที่จ่าย'],['2','ออกให้ตลอดไป'],['3','ออกให้ครั้งเดียว'],['4','อื่น ๆ (ระบุ)']];
function w50Cfg(){const C=CO();C.w50=Object.assign({book:'',signer:'',pos:'',pay:'1'},C.w50||{});C.w50y=C.w50y||{};return C.w50}
const w50Dig=v=>String(v||'').replace(/\D/g,'');
// a record's own choices (x.w50) over what the row says
const w50O=x=>x&&x.w50&&typeof x.w50==='object'?x.w50:{};
function w50IncOf(r){const o=w50O(r.x);if(o.inc)return o.inc;if(r.inc)return r.inc;if(r.kind==='com'||/40\s*\(\s*2\s*\)|นายหน้า|คอมมิชชั่น/.test(r.what||''))return '2';return '5'}
const w50Pnd=r=>r.pnd||(r.ent==='ind'?'4':'7');
// the row's place in that month's ภ.ง.ด.3 or ภ.ง.ด.53 list (the attachment prints the same order)
function w50Seq(r,R){const o=w50O(r.x);if(n(o.seq))return n(o.seq);const L=R.filter(y=>(y.ent==='ind')===(r.ent==='ind'));const i=L.indexOf(r);return i<0?'':i+1}
// every certificate number already given, so a new one is the next WHT-
function w50Used(){const L=[];projects().forEach(p=>[...(p.spay||[]),...(p.costs||[])].forEach(y=>{if(y.whtNo)L.push({no:y.whtNo})}));
  const C=CO();[...(C.com||[]),...(C.adocs||[])].forEach(y=>{if(y.whtNo)L.push({no:y.whtNo})});
  Object.values(C.w50y||{}).forEach(Y=>Object.values(Y||{}).forEach(no=>{if(no)L.push({no})}));return L}
const w50No=x=>{if(!x.whtNo){x.whtNo=nextNo('WHT-',w50Used());save()}return x.whtNo};
// find a row of the withholding list from a button: data-k is spay|costs|com|adoc, data-p the project, data-id the record
function w50Rec(b){const d=b.dataset||{},k=d.k,C=CO();
  if(k==='com')return (C.com||[]).find(x=>x.id===d.id);if(k==='adoc')return (C.adocs||[]).find(x=>x.id===d.id);
  const p=DB.projects[d.p];return p&&(p[k]||[]).find(x=>x.id===d.id)}
function w50Find(b){const x=w50Rec(b);if(!x)return null;
  const M=[S.sel.vatm,b.dataset.m,ym(x.paidAt||x.date||today()),...((x.inst||[]).map(i=>ym(i.paidAt||'')))].filter(m=>/^\d{4}-\d\d$/.test(m||''));
  for(const m of [...new Set(M)]){const R=whtRows(m),r=R.find(y=>y.x&&y.x.id===x.id);if(r)return {r,R,m,x}}return null}
// what one certificate shows, from a withholding row
function w50Data(r,R){const C=CO(),F=w50Cfg(),x=r.x||{},o=w50O(x),inc=w50IncOf(r);
  return {no:w50No(x),book:F.book,seq:w50Seq(r,R),pnd:w50Pnd(r),
    payer:{tax:C.tax||'',name:C.name||'',addr:C.addr||'',branch:C.branch||''},
    payee:{tax:o.tax||r.tax||'',name:r.who||'',addr:o.addr||r.addr||''},
    rows:[{inc,date:r.date,a:r.a,w:r.w,txt:inc==='6'?(o.txt||r.what||''):inc==='5'||inc==='2'?(o.txt||r.what||''):''}],
    gpf:0,sso:0,pvd:0,pay:o.pay||F.pay||'1',payTxt:o.payTxt||'',date:o.date||r.date}}

/* ---- the printout ---- */
function w50Boxes(v){const d=w50Dig(v).padEnd(13,' ').slice(0,13).split(''),G=[1,4,5,2,1];let i=0;
  return `<span class="w5-ids">${G.map(g=>`<span class="w5-idg">${Array.from({length:g},()=>`<i>${esc(d[i++].trim())}</i>`).join('')}</span>`).join('<b>-</b>')}</span>`}
const w50Box=on=>`<span class="w5-cb">${on?'✓':''}</span>`;
const w50D=d=>okD(d)?`${pd(d).getDate()}/${pd(d).getMonth()+1}/${pd(d).getFullYear()+543}`:'';
function w50Page(D,copy){const am=v=>v?fmt(v,2):'',tot=sum(D.rows,x=>n(x.a)),tw=sum(D.rows,x=>n(x.w)),F=w50Cfg();
  const line=(key,label,ind,sub)=>{const L=D.rows.filter(x=>x.inc===key);const own=L.map(x=>x.txt).filter(Boolean).join(' · ');
    const dt=L.map(x=>x.year?`ปีภาษี ${x.year}`:w50D(x.date)).filter(Boolean).join(', ');
    return `<tr${sub?' class="w5-sub"':''}><td class="w5-it" style="padding-left:${4+ind*14}px">${label}${own?`<div class="w5-own">${esc(own)}</div>`:''}</td><td class="w5-c">${dt}</td><td class="w5-r">${am(sum(L,x=>n(x.a)))}</td><td class="w5-r">${am(sum(L,x=>n(x.w)))}</td></tr>`};
  const party=(t,P)=>`<div class="w5-pt"><div class="w5-ptl"><b>${t}</b><span>เลขประจำตัวผู้เสียภาษีอากร (13 หลัก)*</span>${w50Boxes(P.tax)}</div>
    <div class="w5-f"><span>ชื่อ</span><u>${esc(P.name)}${P.branch?` (${esc(P.branch)})`:''}</u></div><div class="w5-hint">(ให้ระบุว่าเป็น บุคคล นิติบุคคล บริษัท สมาคม หรือคณะบุคคล)</div>
    <div class="w5-f"><span>ที่อยู่</span><u>${esc(P.addr)}</u></div><div class="w5-hint">(ให้ระบุ ชื่ออาคาร/หมู่บ้าน ห้องเลขที่ ชั้นที่ เลขที่ ตรอก/ซอย หมู่ที่ ถนน ตำบล/แขวง อำเภอ/เขต จังหวัด)</div></div>`;
  return `<div class="w5"${copy===2?' style="break-before:page;page-break-before:always"':''} data-doc-name="${esc(`50 ทวิ ${D.no} ${D.payee.name}`)}">
  <div class="w5-cp">ฉบับที่ ${copy} ${copy===1?'(สำหรับผู้ถูกหักภาษี ณ ที่จ่าย ใช้แนบพร้อมกับแบบแสดงรายการภาษี)':'(สำหรับผู้ถูกหักภาษี ณ ที่จ่าย เก็บไว้เป็นหลักฐาน)'}</div>
  <div class="w5-b">
  <div class="w5-hd"><div class="w5-tt"><b>หนังสือรับรองการหักภาษี ณ ที่จ่าย</b><span>ตามมาตรา 50 ทวิ แห่งประมวลรัษฎากร</span></div><div class="w5-no"><div>เล่มที่ <u>${esc(D.book||'')}</u></div><div>เลขที่ <u>${esc(D.no)}</u></div></div></div>
  ${party('ผู้มีหน้าที่หักภาษี ณ ที่จ่าย :',D.payer)}${party('ผู้ถูกหักภาษี ณ ที่จ่าย :',D.payee)}
  <div class="w5-sq"><div class="w5-sql"><span>ลำดับที่</span><u class="w5-sqn">${esc(String(D.seq||''))}</u><span>ในแบบ</span></div><div class="w5-pnd">${W50_PND.map(([k,l])=>`<span>${w50Box(D.pnd===k)} (${k}) ${l}</span>`).join('')}</div>
    <div class="w5-hint">(ให้สามารถอ้างอิงหรือสอบยันกันได้ระหว่างลำดับที่ตามหนังสือรับรองฯ กับแบบยื่นรายการภาษีหักที่จ่าย)</div></div>
  <table class="w5-t"><colgroup><col><col style="width:22mm"><col style="width:28mm"><col style="width:28mm"></colgroup>
  <thead><tr><th>ประเภทเงินได้พึงประเมินที่จ่าย</th><th>วัน เดือน<br>หรือปีภาษี ที่จ่าย</th><th>จำนวนเงินที่จ่าย</th><th>ภาษีที่หัก<br>และนำส่งไว้</th></tr></thead><tbody>
  ${line('1','1. เงินเดือน ค่าจ้าง เบี้ยเลี้ยง โบนัส ฯลฯ ตามมาตรา 40 (1)',0)}
  ${line('2','2. ค่าธรรมเนียม ค่านายหน้า ฯลฯ ตามมาตรา 40 (2)',0)}
  ${line('3','3. ค่าแห่งลิขสิทธิ์ ฯลฯ ตามมาตรา 40 (3)',0)}
  ${line('4a','4. (ก) ดอกเบี้ย ฯลฯ ตามมาตรา 40 (4) (ก)',0)}
  ${line('4b','(ข) เงินปันผล เงินส่วนแบ่งกำไร ฯลฯ ตามมาตรา 40 (4) (ข)',1)}
  ${line('4b1','(1) กรณีผู้ได้รับเงินปันผลได้รับเครดิตภาษี โดยจ่ายจากกำไรสุทธิของกิจการที่ต้องเสียภาษีเงินได้นิติบุคคลในอัตราดังนี้',2,1)}
  ${line('4b11','(1.1) อัตราร้อยละ 30 ของกำไรสุทธิ',3,1)}${line('4b12','(1.2) อัตราร้อยละ 25 ของกำไรสุทธิ',3,1)}${line('4b13','(1.3) อัตราร้อยละ 20 ของกำไรสุทธิ',3,1)}${line('4b14','(1.4) อัตราอื่น ๆ (ระบุ) ......... ของกำไรสุทธิ',3,1)}
  ${line('4b2','(2) กรณีผู้ได้รับเงินปันผลไม่ได้รับเครดิตภาษี เนื่องจากจ่ายจาก',2,1)}
  ${line('4b21','(2.1) กำไรสุทธิของกิจการที่ได้รับยกเว้นภาษีเงินได้นิติบุคคล',3,1)}
  ${line('4b22','(2.2) เงินปันผลหรือเงินส่วนแบ่งของกำไรที่ได้รับยกเว้นไม่ต้องนำมารวมคำนวณเป็นรายได้เพื่อเสียภาษีเงินได้นิติบุคคล',3,1)}
  ${line('4b23','(2.3) กำไรสุทธิส่วนที่ได้หักผลขาดทุนสุทธิยกมาไม่เกิน 5 ปี ก่อนรอบระยะเวลาบัญชีปีปัจจุบัน',3,1)}
  ${line('4b24','(2.4) กำไรที่รับรู้ทางบัญชีโดยวิธีส่วนได้เสีย (equity method)',3,1)}
  ${line('4b25','(2.5) อื่น ๆ (ระบุ) .........',3,1)}
  ${line('5','5. การจ่ายเงินได้ที่ต้องหักภาษี ณ ที่จ่าย ตามคำสั่งกรมสรรพากรที่ออกตามมาตรา 3 เตรส เช่น รางวัล ส่วนลดหรือประโยชน์ใด ๆ เนื่องจากการส่งเสริมการขาย รางวัลในการประกวด การแข่งขัน การชิงโชค ค่าแสดงของนักแสดงสาธารณะ ค่าจ้างทำของ ค่าโฆษณา ค่าเช่า ค่าขนส่ง ค่าบริการ ค่าเบี้ยประกันวินาศภัย ฯลฯ',0)}
  ${line('6','6. อื่น ๆ (ระบุ)',0)}
  <tr class="w5-tot"><td colspan="2" class="w5-r">รวมเงินที่จ่ายและภาษีที่หักนำส่ง</td><td class="w5-r">${fmt(tot,2)}</td><td class="w5-r">${fmt(tw,2)}</td></tr>
  <tr><td colspan="4"><span class="w5-lb">รวมเงินภาษีที่หักนำส่ง (ตัวอักษร)</span> <b class="w5-wd">${esc(bahtText(tw))}</b></td></tr></tbody></table>
  <div class="w5-fund">เงินที่จ่ายเข้า กบข./กสจ./กองทุนสงเคราะห์ครูโรงเรียนเอกชน <u>${am(D.gpf)}</u> บาท &nbsp; กองทุนประกันสังคม <u>${am(D.sso)}</u> บาท &nbsp; กองทุนสำรองเลี้ยงชีพ <u>${am(D.pvd)}</u> บาท</div>
  <div class="w5-pay"><b>ผู้จ่ายเงิน</b>${W50_PAY.map(([k,l])=>`<span>${w50Box(D.pay===k)} (${k}) ${l}${k==='4'&&D.pay==='4'&&D.payTxt?` <u>${esc(D.payTxt)}</u>`:''}</span>`).join('')}</div>
  <div class="w5-ft"><div class="w5-warn"><b>คำเตือน</b> ผู้มีหน้าที่ออกหนังสือรับรองการหักภาษี ณ ที่จ่าย ฝ่าฝืนไม่ปฏิบัติตามมาตรา 50 ทวิ แห่งประมวลรัษฎากร ต้องรับโทษทางอาญาตามมาตรา 35 แห่งประมวลรัษฎากร</div>
    <div class="w5-sg"><p>ขอรับรองว่าข้อความและตัวเลขดังกล่าวข้างต้นถูกต้องตรงกับความจริงทุกประการ</p>
      <p class="w5-sl">ลงชื่อ <u></u> ผู้จ่ายเงิน</p><p>( <u class="w5-nm">${esc(F.signer||'')}</u> )${F.pos?` ${esc(F.pos)}`:''}</p>
      <p><u class="w5-nm">${esc(w50D(D.date))}</u></p><p class="w5-hint">(วัน เดือน ปี ที่ออกหนังสือรับรองฯ)</p></div>
    <div class="w5-seal">ประทับตรา<br>นิติบุคคล<br>(ถ้ามี)</div></div>
  </div>
  <div class="w5-note"><b>หมายเหตุ</b> เลขประจำตัวผู้เสียภาษีอากร (13 หลัก)* หมายถึง 1. กรณีบุคคลธรรมดาไทย ให้ใช้เลขประจำตัวประชาชนของกรมการปกครอง 2. กรณีนิติบุคคล ให้ใช้เลขทะเบียนนิติบุคคลของกรมพัฒนาธุรกิจการค้า 3. กรณีอื่น ๆ นอกเหนือจาก 1. และ 2. ให้ใช้เลขประจำตัวผู้เสียภาษีอากร (13 หลัก) ของกรมสรรพากร</div></div>`}
const W50CSS=`<style>@page{size:A4;margin:0}
#print .w5{font-size:10.5px;line-height:1.35;color:#000;font-family:'Sarabun','TH Sarabun New',var(--f-body,sans-serif)}
#print .w5 u{text-decoration:none;border-bottom:1px dotted #000;display:inline-block;min-width:24mm;padding:0 3px}
#print .w5-cp{font-size:10px;margin-bottom:2px}
#print .w5-b{border:1.2px solid #000;padding:5px 8px 6px}
#print .w5-hd{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #000;padding-bottom:4px;margin-bottom:4px}
#print .w5-tt{flex:1;text-align:center}#print .w5-tt b{display:block;font-size:16px}#print .w5-tt span{font-size:11.5px}
#print .w5-no{font-size:11px;text-align:right;line-height:1.7}#print .w5-no u{min-width:30mm;text-align:left}
#print .w5-pt{border:1px solid #000;border-radius:4px;padding:3px 7px;margin:4px 0}
#print .w5-ptl{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#print .w5-ptl b{flex:1;font-size:11.5px}#print .w5-ptl span{font-size:10px}
#print .w5-ids{display:inline-flex;align-items:center;gap:2px}#print .w5-ids>b{font-weight:400;padding:0 1px}
#print .w5-idg{display:inline-flex}#print .w5-idg i{font-style:normal;display:inline-block;width:4.2mm;height:4.8mm;border:1px solid #000;margin-left:-1px;text-align:center;line-height:4.6mm;font-size:11px;font-weight:600}
#print .w5-f{display:flex;gap:6px;align-items:baseline;margin-top:2px}#print .w5-f>span{min-width:9mm}#print .w5-f u{flex:1;min-height:4mm;font-size:11.5px;font-weight:600}
#print .w5-hint{font-size:9px;color:#222;padding-left:15mm}
#print .w5-sq{display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;margin:4px 0 3px}#print .w5-sq .w5-hint{flex-basis:100%;padding-left:0}
#print .w5-sql{display:flex;align-items:center;gap:5px}#print .w5-sqn{min-width:14mm!important;text-align:center;font-weight:700;font-size:12px}
#print .w5-pnd{display:flex;flex-wrap:wrap;gap:2px 10px;flex:1}
#print .w5-cb{display:inline-block;width:3.6mm;height:3.6mm;border:1px solid #000;vertical-align:-1px;text-align:center;line-height:3.4mm;font-size:10px;font-weight:700}
#print .w5-t{width:100%;border-collapse:collapse;font-size:10px;margin-top:2px;table-layout:fixed}
#print .w5-t th{background:#fff!important;font-weight:600;text-align:center;border:1px solid #000;padding:2px 3px;font-size:10px}
#print .w5-t td{border:0;border-left:1px solid #000;border-right:1px solid #000;padding:1px 4px;vertical-align:top}
#print .w5-t tr.w5-sub td{font-size:9.5px;padding-top:0;padding-bottom:0}
#print .w5-t tr.w5-tot td,#print .w5-t tr:last-child td{border:1px solid #000;font-weight:600}
#print .w5-c{text-align:center;white-space:nowrap}#print .w5-r{text-align:right;white-space:nowrap}
#print .w5-own{font-weight:700;font-size:10.5px;padding-left:10px}#print .w5-wd{font-size:11.5px}
#print .w5-fund{margin:5px 0 3px}#print .w5-fund u{min-width:20mm;text-align:right}
#print .w5-pay{display:flex;flex-wrap:wrap;gap:3px 14px;align-items:center;border:1px solid #000;border-radius:4px;padding:3px 7px}
#print .w5-ft{display:grid;grid-template-columns:34mm 1fr 22mm;gap:8px;align-items:center;margin-top:5px}
#print .w5-warn{border:1px solid #000;padding:4px;font-size:9px;line-height:1.3}
#print .w5-sg{text-align:center}#print .w5-sg p{margin:1px 0}#print .w5-sl{margin-top:12px!important}#print .w5-sl u{min-width:52mm}#print .w5-nm{min-width:48mm!important}
#print .w5-seal{width:20mm;height:20mm;border:1px solid #000;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;font-size:9px;line-height:1.25}
#print .w5-note{font-size:9px;margin-top:3px;line-height:1.3}
#print .w5-att{font-size:10.5px}#print .w5-att h1{font-size:16px;text-align:center;margin:0}#print .w5-att .w5-ah{display:flex;justify-content:space-between;gap:10px;margin:4px 0 6px}
#print .w5-att table{width:100%;border-collapse:collapse;font-size:10px}#print .w5-att th,#print .w5-att td{border:1px solid #000;padding:2px 4px;vertical-align:top}#print .w5-att th{background:#fff!important}
#print .w5-brk{break-before:page;page-break-before:always}
</style>`;
// both copies of one certificate
const w50Html=D=>w50Page(D,1)+w50Page(D,2);
function w50Print(html){$('#print').innerHTML=W50CSS+html;setTimeout(()=>print(),300)}

/* ---- the dialog before printing ---- */
function w50Dlg(b){const f=w50Find(b);if(!f){toast('ไม่พบรายการนี้ในภาษีหัก ณ ที่จ่ายของเดือน');return}const {r,R,x}=f,o=w50O(x),F=w50Cfg(),inc=w50IncOf(r),seq=w50Seq(r,R);
  const sel=(id,O,v)=>`<select id="${id}">${O.map(([k,l])=>`<option value="${k}"${k===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const addrEd=r.kind==='costs'||r.kind==='adoc'||!r.addr,taxEd=r.kind==='costs'||!r.tax;
  dialog(`50 ทวิ · ${esc(r.who||'ผู้รับเงิน')}`,`<div class="w5d">
    <p class="hint" style="margin-top:0">${thDL(r.date)} · จ่าย ${fmt(r.a,2)} บาท · หัก ${fmtq(r.rate)}% = <b>${fmt(r.w,2)}</b> บาท · ${r.ent==='ind'?'ภ.ง.ด.3 (บุคคลธรรมดา)':'ภ.ง.ด.53 (นิติบุคคล)'}</p>
    <label>ประเภทเงินได้ (บรรทัดในแบบ)${sel('w5inc',W50_INC.filter(([k])=>k!=='1'),inc)}</label>
    <label>ข้อความในบรรทัดนั้น<input id="w5txt" value="${esc(o.txt||r.what||'')}" placeholder="เช่น ค่าจ้างทำของ งานติดตั้งแอร์"></label>
    <div class="w5d2"><label>ลำดับที่ในแบบ<input id="w5seq" inputmode="numeric" value="${esc(String(seq))}"><small>อัตโนมัติตามลำดับในใบแนบ ${r.ent==='ind'?'ภ.ง.ด.3':'ภ.ง.ด.53'} ของเดือน</small></label>
      <label>เลขที่<input value="${esc(x.whtNo||'(ออกเลขเมื่อพิมพ์)')}" disabled></label></div>
    <label>เลขประจำตัวผู้เสียภาษีของผู้รับเงิน (13 หลัก)<input id="w5tax" inputmode="numeric" value="${esc(o.tax||r.tax||'')}"${taxEd?'':' disabled'}>${taxEd?'':'<small>แก้ได้ที่ตารางผู้รับเหมาช่วง/ใบเบิก</small>'}</label>
    <label>ที่อยู่ผู้รับเงิน<textarea id="w5addr" rows="2"${addrEd?'':' disabled'}>${esc(o.addr||r.addr||'')}</textarea>${addrEd?'':'<small>แก้ได้ที่ตารางผู้รับเหมาช่วง/ใบเบิก</small>'}</label>
    <div class="w5d2"><label>ผู้จ่ายเงิน${sel('w5pay',W50_PAY,o.pay||F.pay||'1')}</label><label>ระบุ (ถ้าเลือก อื่น ๆ)<input id="w5payt" value="${esc(o.payTxt||'')}"></label></div>
    <label>วันที่ออกหนังสือรับรอง<input id="w5date" type="date" value="${esc(o.date||r.date||today())}"></label>
    ${w50Dig(o.tax||r.tax).length!==13?'<p class="w5d-w">⚠ เลขประจำตัวผู้เสียภาษียังไม่ครบ 13 หลัก</p>':''}${!F.signer?'<p class="w5d-w">⚠ ยังไม่ได้ใส่ชื่อผู้ลงนาม ตั้งได้ที่การ์ด “ตั้งค่า 50 ทวิ” ในหน้านี้</p>':''}</div>`,
    `<button type="button" class="btn pri" data-a="w50Go" data-p="${esc(b.dataset.p||'')}" data-k="${esc(b.dataset.k||'')}" data-id="${esc(b.dataset.id||'')}" data-m="${esc(f.m)}">🖨 พิมพ์ 2 ฉบับ</button>`)}
ACT.print50=b=>w50Dlg(b);
ACT.w50Go=b=>{const f=w50Find(b);if(!f)return;const v=id=>{const e=document.getElementById(id);return e&&!e.disabled?e.value.trim():null};
  const x=f.x,o=x.w50=Object.assign({},w50O(x));const put=(k,val)=>{if(val==null)return;if(val==='')delete o[k];else o[k]=val};
  const inc=v('w5inc');put('inc',inc===w50IncOf(Object.assign({},f.r,{x:{}}))?'':inc);put('txt',v('w5txt')===(f.r.what||'')?'':v('w5txt'));
  const sq=v('w5seq');put('seq',sq&&String(sq)!==String(w50SeqAuto(f.r,f.R))?sq:'');
  put('tax',v('w5tax')===(f.r.tax||'')?'':v('w5tax'));put('addr',v('w5addr')===(f.r.addr||'')?'':v('w5addr'));
  put('pay',v('w5pay')===(w50Cfg().pay||'1')?'':v('w5pay'));put('payTxt',v('w5payt'));put('date',v('w5date')===f.r.date?'':v('w5date'));
  if(!Object.keys(o).length)delete x.w50;save();$('#dlg').close();w50Print(w50Html(w50Data(f.r,f.R)))};
function w50SeqAuto(r,R){const L=R.filter(y=>(y.ent==='ind')===(r.ent==='ind'));const i=L.indexOf(r);return i<0?'':i+1}

/* ---- ใบแนบ ภ.ง.ด.3 / ภ.ง.ด.53 of a month, then every certificate ---- */
function w50Att(R,ind,m){const L=R.filter(r=>(r.ent==='ind')===ind);if(!L.length)return '';const C=CO(),F=w50Cfg(),nm=ind?'ภ.ง.ด.3':'ภ.ง.ด.53';
  const cond=r=>{const p=w50O(r.x).pay||F.pay||'1';return p};
  return `<div class="w5-att"><h1>ใบแนบ ${nm}</h1><div class="w5-ah"><span>เลขประจำตัวผู้เสียภาษีอากรของผู้มีหน้าที่หักภาษี ณ ที่จ่าย <b>${esc(C.tax||'')}</b>${C.branch?` · ${esc(C.branch)}`:''}<br>${esc(C.name||'')}</span><span style="text-align:right">เดือนที่จ่ายเงินได้ <b>${esc(w50Mon(m))}</b><br>แผ่นที่ 1 ในจำนวน 1 แผ่น</span></div>
  <table><thead><tr><th style="width:9mm">ลำดับที่</th><th style="width:30mm">เลขประจำตัวผู้เสียภาษีอากร<br>ของผู้มีเงินได้</th><th>ชื่อผู้มีเงินได้ / ที่อยู่</th><th style="width:19mm">วัน เดือน ปี<br>ที่จ่าย</th><th style="width:32mm">ประเภทเงินได้</th><th style="width:11mm">อัตรา<br>ภาษี %</th><th style="width:22mm">จำนวนเงินที่จ่าย<br>ในครั้งนี้</th><th style="width:20mm">จำนวนเงินภาษี<br>ที่หักและนำส่ง</th><th style="width:10mm">เงื่อนไข</th></tr></thead><tbody>
  ${L.map(r=>{const o=w50O(r.x);return `<tr><td style="text-align:center">${esc(String(w50Seq(r,R)))}</td><td>${esc(o.tax||r.tax||'')}</td><td><b>${esc(r.who||'')}</b><br><small>${esc(o.addr||r.addr||'')}</small></td><td style="text-align:center">${w50D(r.date)}</td><td>${esc(o.txt||r.what||'')}</td><td style="text-align:right">${fmtq(r.rate)}</td><td style="text-align:right">${fmt(r.a,2)}</td><td style="text-align:right">${fmt(r.w,2)}</td><td style="text-align:center">${cond(r)}</td></tr>`}).join('')}
  <tr><td colspan="6" style="text-align:right"><b>รวม ${L.length} ราย</b></td><td style="text-align:right"><b>${fmt(sum(L,r=>r.a),2)}</b></td><td style="text-align:right"><b>${fmt(sum(L,r=>r.w),2)}</b></td><td></td></tr></tbody></table>
  <p style="font-size:9.5px;margin-top:4px">เงื่อนไข: 1 = หัก ณ ที่จ่าย · 2 = ออกให้ตลอดไป · 3 = ออกให้ครั้งเดียว · ลำดับที่ตรงกับลำดับที่ในหนังสือรับรองการหักภาษี ณ ที่จ่าย (50 ทวิ) แต่ละใบ · ยื่นภายในวันที่ 7 ของเดือนถัดไป (ยื่นทางอินเทอร์เน็ตได้ถึงวันที่ 15)</p></div>`}
const w50Mon=m=>{const [y,mo]=String(m||'').split('-').map(Number);return y&&mo?pd(`${y}-${String(mo).padStart(2,'0')}-01`).toLocaleDateString('th-TH',{month:'long',year:'numeric'}):''};
ACT.w50Month=()=>{const m=S.sel.vatm||ym(today()),R=whtRows(m);if(!R.length){toast('ไม่มีรายการหัก ณ ที่จ่ายในเดือนนี้');return}
  const bad=R.filter(r=>w50Dig(w50O(r.x).tax||r.tax).length!==13);
  if(bad.length&&!confirm(`${bad.length} รายยังไม่มีเลขประจำตัวผู้เสียภาษี 13 หลัก (${bad.slice(0,3).map(r=>r.who||'–').join(', ')}${bad.length>3?'…':''})\nพิมพ์ต่อไหม`))return;
  const parts=[w50Att(R,true,m),w50Att(R,false,m)].filter(Boolean);
  const certs=[...R.filter(r=>r.ent==='ind'),...R.filter(r=>r.ent!=='ind')].filter((r,i,A)=>A.findIndex(y=>y.x===r.x)===i).map(r=>w50Html(w50Data(r,R)));
  w50Print(parts.map((h,i)=>i?`<div class="w5-brk">${h}</div>`:h).join('')+certs.map(h=>`<div class="w5-brk">${h}</div>`).join(''));save();
  toast(`ใบแนบ ${parts.length} แบบ + 50 ทวิ ${certs.length} ใบ (ใบละ 2 ฉบับ)`)};

/* ---- employees: 50 ทวิ for a tax year from the locked payroll runs (row 1, 40(1), ภ.ง.ด.1ก) ---- */
function w50Year(y){const runs=(CO().payrun||[]).filter(r=>r.status==='locked'&&r.rows&&String(r.m).slice(0,4)===String(y));const by={};
  runs.forEach(r=>r.rows.forEach(x=>{const a=by[x.sid]=by[x.sid]||{sid:x.sid,name:x.name,taxable:0,wht:0,sso:0,pf:0,mo:0};a.taxable+=n(x.taxable);a.wht+=n(x.wht);a.sso+=n(x.sso);a.pf+=n(x.pf);a.mo++}));
  return Object.values(by).map(a=>Object.assign(a,{s:CO().staff.find(s=>s.id===a.sid)||{id:a.sid,name:a.name}})).filter(a=>a.taxable>0).sort((a,b)=>String(a.s.code||a.s.name).localeCompare(String(b.s.code||b.s.name)))}
function w50YearData(a,y,i){const C=CO(),F=w50Cfg(),Y=C.w50y[y]=C.w50y[y]||{};if(!Y[a.sid]){Y[a.sid]=nextNo('WHT-',w50Used())}
  return {no:Y[a.sid],book:F.book,seq:i+1,pnd:'1',payer:{tax:C.tax||'',name:C.name||'',addr:C.addr||'',branch:C.branch||''},
    payee:{tax:a.s.idno||'',name:a.s.name||a.name||'',addr:a.s.addr||''},rows:[{inc:'1',year:+y+543,a:a.taxable,w:a.wht}],
    gpf:0,sso:a.sso,pvd:a.pf,pay:'1',payTxt:'',date:okD(F.ydate)?F.ydate:(String(+y+1)+'-01-31'<=today()?today():`${+y+1}-01-31`)}}
ACT.w50Staff=b=>{const y=b.dataset.y,L=w50Year(y),one=b.dataset.id;const T=one?L.filter(a=>a.sid===one):L;if(!T.length){toast('ไม่มีเงินเดือนที่ล็อกแล้วในปีนี้');return}
  const H=T.map(a=>w50Html(w50YearData(a,y,L.indexOf(a))));save();w50Print(H.map((h,i)=>i?`<div class="w5-brk">${h}</div>`:h).join(''))};
ACT.w50Y=b=>{S.sel.w50y=String(n(S.sel.w50y||w50DefY())+n(b.dataset.d));render()};
const w50DefY=()=>{const d=pd(today());return d.getMonth()<3?d.getFullYear()-1:d.getFullYear()};
function w50StaffCard(){const y=S.sel.w50y||String(w50DefY()),L=w50Year(y),C=CO();
  return `<section class="card"><h2><span>50 ทวิ พนักงาน (เงินเดือน) ปีภาษี ${+y+543}</span><small>รวมจากเงินเดือนที่ล็อกแล้วของปี · แจกพนักงานภายในเดือนกุมภาพันธ์ของปีถัดไปเพื่อยื่น ภ.ง.ด.90/91</small><span class="sp"></span>
    <button type="button" class="btn sm" data-a="w50Y" data-d="-1">‹ ปีก่อน</button><button type="button" class="btn sm" data-a="w50Y" data-d="1">ปีถัดไป ›</button>${L.length?`<button type="button" class="btn sm pri" data-a="w50Staff" data-y="${y}">🖨 พิมพ์ทุกคน (${L.length})</button>`:''}</h2>
  <div class="tw"><table><thead><tr><th>ลำดับ</th><th>พนักงาน</th><th>เลขประจำตัวผู้เสียภาษี</th><th class="r">เดือน</th><th class="r">เงินได้ 40(1)</th><th class="r">ภาษีที่หัก</th><th class="r">ประกันสังคม</th><th class="r">กองทุนสำรองเลี้ยงชีพ</th><th>เลขที่</th><th></th></tr></thead><tbody>
  ${L.length?L.map((a,i)=>`<tr><td>${i+1}</td><td><b>${esc(a.s.name||a.name||'')}</b>${a.s.addr?'':' <span class="pill warn" title="ใส่ที่อยู่ที่ข้อมูลพนักงาน">ไม่มีที่อยู่</span>'}</td><td>${w50Dig(a.s.idno).length===13?esc(a.s.idno):'<span class="pill warn">ใส่เลขบัตร</span>'}</td><td class="r">${a.mo}</td><td class="r">${fmt(a.taxable,2)}</td><td class="r">${fmt(a.wht,2)}</td><td class="r">${fmt(a.sso,2)}</td><td class="r">${a.pf?fmt(a.pf,2):''}</td><td>${esc((C.w50y[y]||{})[a.sid]||'')}</td><td><button type="button" class="btn sm" data-a="w50Staff" data-y="${y}" data-id="${a.sid}">50 ทวิ</button></td></tr>`).join('')
    +`<tr class="tot"><td colspan="4">รวม ${L.length} คน</td><td class="r">${fmt(sum(L,a=>a.taxable),2)}</td><td class="r">${fmt(sum(L,a=>a.wht),2)}</td><td class="r">${fmt(sum(L,a=>a.sso),2)}</td><td class="r">${fmt(sum(L,a=>a.pf),2)}</td><td colspan="2"></td></tr>`
    :`<tr><td colspan="10" class="empty">ยังไม่มีเงินเดือนที่ล็อกแล้วในปี ${+y+543} (บุคคล › เงินเดือนและสลิป)</td></tr>`}</tbody></table></div>
  <p class="hint" style="margin-top:8px">เลขประจำตัวและที่อยู่มาจากข้อมูลพนักงาน (บุคคล › เงินเดือนและสลิป › ข้อมูลเงินเดือนรายคน) · วันที่ออกเป็นวันนี้ หรือ 31 ม.ค. ของปีถัดไปถ้ายังไม่ถึง</p></section>`}

/* ---- settings card, the month button, and the income-row column in the withholding tab ---- */
function w50SetCard(){const F=w50Cfg(),C=CO();
  return `<section class="card"><h2><span>ตั้งค่า 50 ทวิ</span><small>พิมพ์บนหนังสือรับรองทุกใบ · ชื่อ ที่อยู่ เลขประจำตัวผู้เสียภาษี และสาขาของบริษัทมาจากตั้งค่าบริษัท</small></h2>
  <div class="w5s"><label>เล่มที่<input data-p="co.w50.book" value="${esc(F.book)}" placeholder="เช่น 1/2569"></label><label>ชื่อผู้ลงนาม (ผู้จ่ายเงิน)<input data-p="co.w50.signer" value="${esc(F.signer)}" placeholder="ชื่อ-สกุล"></label>
    <label>ตำแหน่ง<input data-p="co.w50.pos" value="${esc(F.pos)}" placeholder="เช่น กรรมการผู้จัดการ"></label><label>ผู้จ่ายเงิน (ค่าเริ่มต้น)<select data-p="co.w50.pay">${W50_PAY.slice(0,3).map(([k,l])=>`<option value="${k}"${k===F.pay?' selected':''}>(${k}) ${l}</option>`).join('')}</select></label></div>
  ${w50Dig(C.tax).length!==13?'<p class="w5d-w">⚠ เลขประจำตัวผู้เสียภาษีของบริษัทยังไม่ครบ 13 หลัก (ตั้งค่าบริษัท)</p>':''}</section>`}
{const f=acctWht;acctWht=function(){w50Cfg();const m=S.sel.vatm||ym(today()),R=whtRows(m);let h=f.apply(this,arguments);
  // an income-row label and the order number in front of each 50 ทวิ button
  h=h.replace(/<button type="button" class="btn sm" data-a="print50" data-p="([^"]*)" data-k="([^"]*)" data-id="([^"]*)">50 ทวิ<\/button>/g,(all,p,k,id)=>{
    const r=R.find(y=>y.x&&y.x.id===id&&y.kind===k);if(!r)return all;const inc=w50IncOf(r);
    return `<span class="w5-tag" title="${esc((W50_INC.find(x=>x[0]===inc)||['',''])[1])}">${r.ent==='ind'?'ภ.ง.ด.3':'ภ.ง.ด.53'} ลำดับ ${esc(String(w50Seq(r,R)))} · ข้อ ${inc}</span> <button type="button" class="btn sm" data-a="print50" data-p="${p}" data-k="${k}" data-id="${id}" data-m="${m}">50 ทวิ</button>`});
  const bar=`<div class="row w5-bar"><button type="button" class="btn sm pri" data-a="w50Month"${R.length?'':' disabled'}>🖨 ออกเอกสารประจำเดือน</button><small class="muted">ใบแนบ ภ.ง.ด.3 / ภ.ง.ด.53 และ 50 ทวิ ทุกใบของเดือนนี้ในครั้งเดียว (ใบละ 2 ฉบับ)</small></div>`;
  h=h.replace(/(<\/dl>)/,`$1${bar}`);
  return h+w50SetCard()+(canAcc()||canHR()?w50StaffCard():'')}}
document.head.insertAdjacentHTML('beforeend',`<style>
.w5-tag{font-size:11.5px;color:var(--muted);white-space:nowrap}.w5-bar{margin:-4px 0 10px;gap:10px;align-items:center}
.w5d{display:grid;gap:8px;min-width:min(560px,86vw)}.w5d label,.w5s label{display:grid;gap:3px;font-size:13px}.w5d small{color:var(--muted);font-size:11.5px}
.w5d2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.w5d-w{color:var(--warn-c,#b26a00);margin:4px 0 0;font-size:13px}
.w5s{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
</style>`);
if(typeof SBKW!=='undefined')SBKW['co.acct.wht']=(SBKW['co.acct.wht']||'')+' 50 ทวิ หนังสือรับรองการหักภาษี ใบแนบ ภงด3 ภงด53 ภ.ง.ด.1ก เงินเดือนพนักงานรายปี ออกเอกสารประจำเดือน';
