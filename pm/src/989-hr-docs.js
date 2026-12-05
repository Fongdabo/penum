/* ---------- 4.99.138 เอกสารพนักงาน: สัญญาจ้าง สัญญารักษาความลับ บัตรลงเวลา ใบส่งมอบทรัพย์สิน ข้อบังคับเกี่ยวกับการทำงาน ----------
   User (2026-12-05) approved group B after the form-pack comparison: employment contract + NDA, a printed time card,
   handing company property to staff (and getting it back when they leave), and the company's work rules.
   บุคคล › เอกสารพนักงาน (HR and management):
     - pick a person; their ID card number and address (s.idno, s.addr: the 50 ทวิ for employees reads them too) and the
       contract details (s.ec: number, date, start, probation days, workplace, duties) are edited here;
     - สัญญาจ้างงาน: built from the staff record (position, department, monthly or daily wage, start date), the company's
       hours/holidays/pay day (CO().hrd) and leave quotas (CO().leaveQ); two copies, employer, employee and two witnesses;
     - สัญญารักษาความลับ (NDA): what is confidential for an MEP contractor (prices, quotations, BOQ, drawings, customers,
       programs), use only for the work, return on leaving, two years after leaving, personal data (PDPA), damages;
     - บัตรลงเวลา: one month on one page from the timesheet (CO().ts), approved OT (CO().otReq) and leave (CO().leave),
       with totals and signatures;
     - ใบส่งมอบทรัพย์สิน AH- (CO().ahand): items handed out or returned (description, S/N, quantity, value, condition),
       "ดึงเครื่องมือที่ถืออยู่" fills from the tool register; whatever is still out shows on the person's resignation
       (ใบลาออก / พ้นสภาพ) with a button that makes the return form;
     - ข้อบังคับเกี่ยวกับการทำงาน: the company document required once there are 10 employees (พ.ร.บ.คุ้มครองแรงงาน
       มาตรา 108), built from the same settings with the 10 topics the Act lists, and a box for the company's own rules.
   All texts are written for PENUM; the hint asks to have a lawyer check them before use. */
function hrdCfg(){const C=CO();C.hrd=Object.assign({signer:'',pos:'',days:'วันจันทร์ ถึง วันเสาร์',hours:'08.00 – 17.00 น.',brk:'12.00 – 13.00 น.',off:'วันอาทิตย์',
  payDay:'ทุกวันสิ้นเดือน',payWay:'โอนเข้าบัญชีเงินฝากธนาคารของลูกจ้าง',prob:119,notice:30,w1:'',w2:'',rulesX:'',hol:13},C.hrd||{});C.ahand=C.ahand||[];return C.hrd}
const hrdOn=()=>canHR()||isMgt();
const hrdS=()=>CO().staff.find(s=>s.id===S.sel.hrds)||null;
const hrdEc=s=>{s.ec=Object.assign({no:'',date:today(),start:s.start||today(),prob:'',place:'',duty:''},s.ec||{});return s.ec};
const hrdD=d=>okD(d)?thDL(d):'....................';
const hrdU=(v,w)=>`<u class="hd-u" style="min-width:${w||30}mm">${v?esc(v):'&nbsp;'}</u>`;
const hrdWage=s=>s.wtype==='month'?`เดือนละ ${fmt(s.wage,2)} บาท (${bahtText(n(s.wage))})`:`วันละ ${fmt(s.wage,2)} บาท (${bahtText(n(s.wage))})`;
const hrdDept=s=>(DEPTS().find(d=>d[0]===s.dept)||['',s.dept||''])[1];
const HD_CSS=`<style>#print .hd{font-size:13px;line-height:1.75;font-family:'Sarabun','TH Sarabun New',var(--f-body,sans-serif)}#print .hd+.hd{break-before:page;page-break-before:always}
#print .hd h1{text-align:center;font-size:19px;margin:4px 0 2px}#print .hd .hd-sub{text-align:center;margin:0 0 8px}#print .hd .hd-cp{text-align:right;font-weight:700;font-size:12px}
#print .hd p{margin:0 0 4px;text-indent:2.2em;text-align:justify}#print .hd p.n{text-indent:0}#print .hd h3{font-size:13.5px;margin:8px 0 2px}
#print .hd u.hd-u{text-decoration:none;border-bottom:1px dotted #000;display:inline-block;padding:0 4px;text-indent:0;line-height:1.4}
#print .hd-sg{display:grid;grid-template-columns:1fr 1fr;gap:26px 30px;margin-top:22px;page-break-inside:avoid;break-inside:avoid;text-align:center}#print .hd-sg p{text-indent:0;text-align:center;margin:0}
#print .hd-l{border-bottom:1px dotted #000;height:22px;margin:0 10mm 2px}
#print .hd table{width:100%;border-collapse:collapse;font-size:11.5px;line-height:1.35}#print .hd th,#print .hd td{border:1px solid #888;padding:2px 5px}#print .hd th{background:#eef3f4!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print .hd td.r{text-align:right}#print .hd td.c{text-align:center}#print .hd tr.we td{background:#f4f4f4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print .hd-tc{font-size:11.5px;line-height:1.4}#print .hd-tc .hd-h{display:grid;grid-template-columns:repeat(3,1fr);gap:2px 12px;border:1px solid #888;border-radius:6px;padding:5px 9px;margin:0 0 6px}
#print .hd ol{margin:0 0 4px 1.4em;padding:0}#print .hd li{margin:0 0 2px}
</style>`;
const hrdSign=(L)=>`<div class="hd-sg">${L.map(([role,name])=>`<div><div class="hd-l"></div><p>( ${name?esc(name):'..............................................'} )</p><p><b>${role}</b></p></div>`).join('')}</div>`;

/* ---- สัญญาจ้างงาน ---- */
function hrdContract(s,copy){const C=CO(),F=hrdCfg(),e=hrdEc(s),Q=C.leaveQ||{},prob=n(e.prob)||n(F.prob)||119,month=s.wtype==='month';
  const B=typeof benCfg==='function'?benCfg():{};let k=0;const h=t=>`<h3>ข้อ ${++k} ${t}</h3>`;
  return `<div class="hd">${copy?`<div class="hd-cp">${copy}</div>`:''}<h1>สัญญาจ้างงาน</h1><div class="hd-sub">${e.no?`เลขที่ ${esc(e.no)} · `:''}ทำที่ ${esc(C.name||'')}<br>วันที่ ${hrdD(e.date)}</div>
  <p>สัญญาฉบับนี้ทำขึ้นระหว่าง <b>${esc(C.name||'..............................')}</b> สำนักงานตั้งอยู่เลขที่ ${esc(C.addr||'..............................')} เลขทะเบียนนิติบุคคล ${esc(C.tax||'....................')} โดย ${hrdU(F.signer,40)} ตำแหน่ง ${hrdU(F.pos,30)} ผู้มีอำนาจกระทำการแทน ซึ่งต่อไปในสัญญานี้เรียกว่า “นายจ้าง” ฝ่ายหนึ่ง</p>
  <p>กับ <b>${esc(s.name||'..............................')}</b> เลขประจำตัวประชาชน ${hrdU(s.idno,38)} อยู่บ้านเลขที่ ${hrdU(s.addr,80)} ซึ่งต่อไปในสัญญานี้เรียกว่า “ลูกจ้าง” อีกฝ่ายหนึ่ง</p>
  <p>ทั้งสองฝ่ายตกลงทำสัญญากันมีข้อความดังต่อไปนี้</p>
  ${h('ตำแหน่งและหน้าที่')}<p>นายจ้างตกลงจ้างและลูกจ้างตกลงทำงานให้แก่นายจ้างในตำแหน่ง <b>${esc(s.role||'..............')}</b> ${hrdDept(s)?`สังกัด${esc(hrdDept(s))} `:''}มีหน้าที่${e.duty?` ${esc(e.duty)}`:'ตามที่ได้รับมอบหมายในตำแหน่งดังกล่าว'} และงานอื่นที่นายจ้างมอบหมายตามความเหมาะสมและไม่ขัดต่อกฎหมาย สถานที่ทำงาน ${esc(e.place||C.addr||'สำนักงานของนายจ้าง')} และหน่วยงานหรือโครงการก่อสร้างที่นายจ้างมอบหมาย</p>
  ${h('ระยะเวลาการจ้างและการทดลองงาน')}<p>สัญญานี้มีผลตั้งแต่วันที่ <b>${hrdD(e.start)}</b> เป็นต้นไป โดยไม่มีกำหนดระยะเวลา ลูกจ้างต้องทดลองงาน ${prob} วันนับแต่วันเริ่มงาน ระหว่างทดลองงานนายจ้างจะประเมินผลการทำงาน หากผลไม่เป็นที่น่าพอใจ นายจ้างอาจเลิกจ้างได้โดยบอกกล่าวล่วงหน้าตามกฎหมาย</p>
  ${h('ค่าจ้างและการจ่ายค่าจ้าง')}<p>นายจ้างตกลงจ่ายค่าจ้างแก่ลูกจ้าง${month?'เป็นรายเดือน':'เป็นรายวัน ตามวันที่ทำงานจริง'} ${esc(hrdWage(s))} โดยจ่าย${esc(F.payDay)} ${esc(F.payWay)} นายจ้างจะหักภาษีเงินได้ ณ ที่จ่าย เงินสมทบประกันสังคม และเงินอื่นที่กฎหมายกำหนดหรือที่ลูกจ้างยินยอมเป็นหนังสือ</p>
  ${h('เวลาทำงาน วันหยุด และการทำงานล่วงเวลา')}<p>ลูกจ้างทำงาน${esc(F.days)} เวลา ${esc(F.hours)} พักระหว่างวัน ${esc(F.brk)} วันหยุดประจำสัปดาห์ ${esc(F.off)} และวันหยุดตามประเพณีไม่น้อยกว่าปีละ ${n(F.hol)||13} วันตามประกาศของนายจ้าง การทำงานล่วงเวลาหรือทำงานในวันหยุดต้องได้รับอนุมัติก่อน และได้รับค่าตอบแทนตามพระราชบัญญัติคุ้มครองแรงงาน</p>
  ${h('วันลา')}<p>ลูกจ้างมีสิทธิลาป่วยได้เท่าที่ป่วยจริง โดยได้รับค่าจ้างไม่เกิน ${n(Q.sick)||30} วันทำงานต่อปี ลากิจได้รับค่าจ้างไม่เกิน ${n(Q.personal)||3} วันทำงานต่อปี ลาพักผ่อนประจำปี ${n(Q.vac)||6} วันทำงานเมื่อทำงานครบหนึ่งปี และลาประเภทอื่นตามที่กฎหมายและข้อบังคับของนายจ้างกำหนด การลาให้ยื่นใบลาตามระเบียบของนายจ้าง</p>
  ${h('สวัสดิการ')}<p>ลูกจ้างได้รับการคุ้มครองตามกฎหมายประกันสังคม${n(s.pf)?' และเป็นสมาชิกกองทุนสำรองเลี้ยงชีพของนายจ้าง':''} รวมทั้งสวัสดิการอื่นตามประกาศของนายจ้างที่มีผลในขณะนั้น${B&&B.ssoRate?` (เงินสมทบประกันสังคมฝ่ายลูกจ้างร้อยละ ${fmtq(B.ssoRate)})`:''}</p>
  ${h('การปฏิบัติตามข้อบังคับ')}<p>ลูกจ้างจะปฏิบัติตามข้อบังคับเกี่ยวกับการทำงาน ระเบียบ คำสั่ง และมาตรฐานความปลอดภัยของนายจ้างและของหน่วยงานที่ไปปฏิบัติงาน ซึ่งลูกจ้างได้รับทราบแล้ว และที่จะประกาศใช้ต่อไป</p>
  ${h('การรักษาความลับ')}<p>ลูกจ้างจะเก็บรักษาข้อมูลทางธุรกิจ ราคา ใบเสนอราคา แบบ ข้อมูลลูกค้า และข้อมูลอื่นของนายจ้างและลูกค้าของนายจ้างไว้เป็นความลับ ทั้งระหว่างการจ้างและภายหลังสิ้นสุดการจ้าง ตามรายละเอียดในสัญญารักษาความลับที่ทำไว้ต่างหาก ซึ่งถือเป็นส่วนหนึ่งของสัญญานี้</p>
  ${h('ทรัพย์สินของนายจ้าง')}<p>เครื่องมือ อุปกรณ์ ยานพาหนะ คอมพิวเตอร์ โทรศัพท์ เอกสาร และทรัพย์สินอื่นที่นายจ้างส่งมอบให้ใช้ในการทำงาน ลูกจ้างจะดูแลรักษาและใช้เพื่องานของนายจ้างเท่านั้น และส่งคืนในสภาพที่ใช้งานได้เมื่อนายจ้างเรียกคืนหรือเมื่อสิ้นสุดการจ้าง หากเสียหายหรือสูญหายเพราะความจงใจหรือประมาทเลินเล่ออย่างร้ายแรงของลูกจ้าง ลูกจ้างยินยอมรับผิดชดใช้ตามความเสียหายที่แท้จริง</p>
  ${h('การสิ้นสุดสัญญา')}<p>ฝ่ายใดประสงค์จะเลิกสัญญา ให้บอกกล่าวอีกฝ่ายเป็นหนังสือล่วงหน้าไม่น้อยกว่าหนึ่งงวดการจ่ายค่าจ้าง${n(F.notice)?` หรือไม่น้อยกว่า ${n(F.notice)} วัน`:''} กรณีนายจ้างเลิกจ้างโดยลูกจ้างมิได้กระทำความผิดตามที่กฎหมายกำหนด นายจ้างจะจ่ายค่าชดเชยตามพระราชบัญญัติคุ้มครองแรงงาน ลูกจ้างต้องส่งมอบงาน เอกสาร และทรัพย์สินของนายจ้างให้ครบถ้วนก่อนวันทำงานวันสุดท้าย</p>
  ${h('ข้อตกลงอื่น')}<p>เรื่องใดที่สัญญานี้มิได้กำหนดไว้ ให้เป็นไปตามข้อบังคับเกี่ยวกับการทำงานของนายจ้างและกฎหมายแรงงาน สัญญานี้ทำขึ้นเป็นสองฉบับมีข้อความถูกต้องตรงกัน คู่สัญญาได้อ่านและเข้าใจข้อความโดยตลอดแล้ว จึงลงลายมือชื่อไว้เป็นสำคัญต่อหน้าพยาน และต่างยึดถือไว้ฝ่ายละหนึ่งฉบับ</p>
  ${hrdSign([['นายจ้าง',F.signer],['ลูกจ้าง',s.name],['พยาน',F.w1],['พยาน',F.w2]])}</div>`}
/* ---- สัญญารักษาความลับ ---- */
function hrdNda(s){const C=CO(),F=hrdCfg(),e=hrdEc(s);let k=0;const h=t=>`<h3>ข้อ ${++k} ${t}</h3>`;
  return `<div class="hd"><h1>สัญญารักษาความลับ</h1><div class="hd-sub">(Non-Disclosure Agreement)<br>ทำที่ ${esc(C.name||'')} วันที่ ${hrdD(e.date)}</div>
  <p>สัญญาฉบับนี้ทำขึ้นระหว่าง <b>${esc(C.name||'')}</b> โดย ${hrdU(F.signer,40)} ผู้มีอำนาจกระทำการแทน ซึ่งต่อไปเรียกว่า “บริษัท” กับ <b>${esc(s.name||'')}</b> เลขประจำตัวประชาชน ${hrdU(s.idno,38)} ตำแหน่ง ${esc(s.role||'')} ซึ่งต่อไปเรียกว่า “พนักงาน” โดยมีข้อตกลงดังนี้</p>
  ${h('ข้อมูลที่เป็นความลับ')}<p>“ข้อมูลที่เป็นความลับ” หมายถึง ข้อมูลทุกรูปแบบที่พนักงานได้รับหรือรู้จากการทำงาน ไม่ว่าจะเป็นเอกสาร ไฟล์ ภาพ หรือวาจา รวมถึงแต่ไม่จำกัดเพียง</p>
  <ol><li>ราคาต้นทุน ราคาขาย ส่วนลด อัตรากำไร ใบเสนอราคา บัญชีแสดงปริมาณวัสดุและราคา (BOQ) และเอกสารประกวดราคา</li><li>แบบก่อสร้าง แบบขยาย รายการคำนวณ ข้อกำหนด และวิธีการทำงานของบริษัท</li>
    <li>รายชื่อ ข้อมูลติดต่อ ความต้องการ และสัญญาของลูกค้า ผู้ขาย และผู้รับเหมาช่วง</li><li>ข้อมูลทางการเงิน บัญชี เงินเดือน และข้อมูลบุคคลของพนักงาน</li>
    <li>โปรแกรม ฐานข้อมูล รหัสผ่าน และเอกสารภายในของบริษัท</li><li>ข้อมูลของลูกค้าที่บริษัทได้รับมาเพื่อทำงาน รวมถึงข้อมูลในพื้นที่ทำงานของลูกค้า</li></ol>
  ${h('หน้าที่ของพนักงาน')}<p>พนักงานจะใช้ข้อมูลที่เป็นความลับเพื่องานของบริษัทเท่านั้น จะไม่เปิดเผย ทำสำเนา ส่งต่อ หรือนำออกไปภายนอก ไม่ว่าด้วยวิธีใด รวมทั้งทางอีเมลส่วนตัว แอปพลิเคชันสนทนา หรือสื่อสังคมออนไลน์ เว้นแต่ได้รับอนุญาตเป็นหนังสือจากบริษัท และจะดูแลมิให้ผู้อื่นเข้าถึงข้อมูลดังกล่าวโดยไม่มีสิทธิ</p>
  ${h('ข้อยกเว้น')}<p>หน้าที่ตามสัญญานี้ไม่ใช้กับข้อมูลที่เป็นที่รู้กันทั่วไปโดยมิใช่ความผิดของพนักงาน หรือข้อมูลที่ต้องเปิดเผยตามกฎหมายหรือคำสั่งของหน่วยงานรัฐหรือศาล ซึ่งพนักงานต้องแจ้งให้บริษัททราบก่อนเปิดเผยเท่าที่ทำได้</p>
  ${h('ข้อมูลส่วนบุคคล')}<p>พนักงานจะเก็บ ใช้ และเปิดเผยข้อมูลส่วนบุคคลของลูกค้า ผู้ติดต่อ และพนักงานอื่น เท่าที่จำเป็นต่องานและตามนโยบายของบริษัท ให้เป็นไปตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562</p>
  ${h('การส่งคืน')}<p>เมื่อบริษัทร้องขอหรือเมื่อสิ้นสุดการจ้าง พนักงานจะส่งคืนหรือทำลายเอกสาร ไฟล์ และสำเนาข้อมูลที่เป็นความลับทั้งหมดที่อยู่ในความครอบครอง รวมถึงในอุปกรณ์ส่วนตัว และยืนยันเป็นหนังสือหากบริษัทขอ</p>
  ${h('ระยะเวลา')}<p>หน้าที่ตามสัญญานี้มีผลตลอดระยะเวลาการจ้าง และต่อไปอีก 2 ปีนับแต่วันที่สิ้นสุดการจ้าง สำหรับความลับทางการค้าตามกฎหมาย ให้มีผลตราบเท่าที่ข้อมูลนั้นยังเป็นความลับ</p>
  ${h('ความรับผิด')}<p>หากพนักงานผิดสัญญานี้ บริษัทมีสิทธิดำเนินการทางวินัยตามข้อบังคับ เรียกค่าเสียหายที่เกิดขึ้นจริง และดำเนินคดีตามกฎหมาย รวมถึงขอให้ศาลมีคำสั่งระงับการกระทำนั้น</p>
  <p>คู่สัญญาได้อ่านและเข้าใจข้อความโดยตลอดแล้ว จึงลงลายมือชื่อไว้เป็นสำคัญ</p>
  ${hrdSign([['บริษัท',F.signer],['พนักงาน',s.name],['พยาน',F.w1],['พยาน',F.w2]])}</div>`}
/* ---- บัตรลงเวลา ---- */
function hrdCard(s,m){const C=CO(),[y,mo]=m.split('-').map(Number),last=new Date(y,mo,0).getDate(),DOW=['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'];
  const L=(C.leave||[]).filter(x=>x.staff===s.id&&x.status==='ok'),O=(C.otReq||[]).filter(x=>x.staff===s.id&&x.status==='ok'),LT={sick:'ลาป่วย',personal:'ลากิจ',vac:'ลาพักร้อน',other:'ลาอื่น ๆ'};
  let tH=0,tOT=0,tD=0,tL=0;
  const rows=Array.from({length:last},(_,i)=>{const d=`${m}-${String(i+1).padStart(2,'0')}`,dw=pd(d).getDay(),T=(C.ts||[]).filter(t=>t.staff===s.id&&t.date===d),h=sum(T,t=>n(t.h));
    const nH=Math.min(8,h),ot=Math.max(0,h-8),lv=L.find(x=>okD(x.from)&&x.from<=d&&(x.to||x.from)>=d),oq=O.filter(x=>x.date===d);
    if(h){tH+=nH;tOT+=ot;tD++}if(lv)tL+=lv.half?.5:1;
    const pj=[...new Set(T.map(t=>(DB.projects[t.proj]||{}).name).filter(Boolean))].join(', ');
    return `<tr class="${dw===0?'we':''}"><td class="c">${i+1}</td><td class="c">${DOW[dw]}</td><td>${esc(pj)}</td><td class="c">${h?fmtq(nH):''}</td><td class="c">${ot?fmtq(ot):''}</td><td class="c">${oq.map(x=>`${esc(x.from)}–${esc(x.to)}`).join(', ')}</td><td>${lv?esc(LT[lv.type]||'ลา')+(lv.half?' (ครึ่งวัน)':''):''}</td><td></td><td></td></tr>`}).join('');
  const mo2=pd(m+'-01').toLocaleDateString('th-TH',{month:'long',year:'numeric'});
  return `<div class="hd hd-tc"><h1>บัตรลงเวลาทำงาน</h1><div class="hd-sub">ประจำเดือน ${mo2} · ${esc(C.name||'')}</div>
  <div class="hd-h"><div>ชื่อ-สกุล <b>${esc(s.name||'')}</b></div><div>รหัสพนักงาน <b>${esc(s.code||'')}</b></div><div>ตำแหน่ง <b>${esc(s.role||'')}</b></div><div>ฝ่าย <b>${esc(hrdDept(s))}</b></div><div>ค่าจ้าง <b>${s.wtype==='month'?'รายเดือน':'รายวัน'}</b></div><div>เวลาทำงานปกติ <b>${esc(hrdCfg().hours)}</b></div></div>
  <table><thead><tr><th style="width:8mm">วันที่</th><th style="width:9mm">วัน</th><th>โครงการ / หน่วยงาน</th><th style="width:15mm">ชั่วโมงปกติ</th><th style="width:13mm">ล่วงเวลา (ชม.)</th><th style="width:24mm">OT ที่อนุมัติ</th><th style="width:22mm">ลา</th><th style="width:20mm">ลงชื่อพนักงาน</th><th style="width:20mm">หัวหน้างาน</th></tr></thead><tbody>${rows}
  <tr><td colspan="3"><b>รวม ${tD} วันทำงาน${tL?` · ลา ${fmtq(tL)} วัน`:''}</b></td><td class="c"><b>${fmtq(tH)}</b></td><td class="c"><b>${fmtq(tOT)}</b></td><td colspan="4"></td></tr></tbody></table>
  ${hrdSign([['พนักงาน',s.name],['หัวหน้างาน / ฝ่ายบุคคล','']])}</div>`}
/* ---- ใบส่งมอบ / รับคืนทรัพย์สิน ---- */
PFX.push(['AH-','ใบส่งมอบทรัพย์สิน']);
NEW.ahand=arr=>({no:nextNo('AH-',arr),date:today(),staff:S.sel.hrds||'',kind:'give',items:[],note:''});
NEW.ahi=()=>({desc:'',sn:'',qty:1,val:'',cond:'ใช้งานได้ดี'});
const ahKey=x=>(String(x.sn||'').trim()||String(x.desc||'').trim()).toLowerCase();
// what one person still holds: handed out minus handed back, by S/N or description
function ahOut(sid){const L=(CO().ahand||[]).filter(a=>a.staff===sid).sort((a,b)=>String(a.date+a.no).localeCompare(String(b.date+b.no))),M=new Map();
  L.forEach(a=>(a.items||[]).forEach(x=>{const k=ahKey(x);if(!k)return;const o=M.get(k)||Object.assign({},x,{qty:0});o.qty+=(a.kind==='ret'?-1:1)*(n(x.qty)||1);if(a.kind!=='ret')Object.assign(o,{desc:x.desc,sn:x.sn,val:x.val,from:a.no});M.set(k,o)}));
  return [...M.values()].filter(o=>o.qty>0)}
function hrdHand(a){const C=CO(),s=stf(a.staff),ret=a.kind==='ret',I=a.items||[];
  return `<div class="hd"><h1>${ret?'ใบรับคืนทรัพย์สิน':'ใบส่งมอบทรัพย์สิน'}</h1><div class="hd-sub">เลขที่ ${esc(a.no)} · วันที่ ${hrdD(a.date)}</div>
  <p class="n">${ret?`${esc(C.name||'')} ได้รับคืนทรัพย์สินของบริษัทจาก`:`${esc(C.name||'')} ได้ส่งมอบทรัพย์สินของบริษัทให้แก่`} <b>${esc(s.name||'')}</b> รหัสพนักงาน ${esc(s.code||'')} ตำแหน่ง ${esc(s.role||'')} ${hrdDept(s)?`ฝ่าย${esc(hrdDept(s))}`:''} ตามรายการต่อไปนี้</p>
  <table><thead><tr><th style="width:9mm">ลำดับ</th><th>รายการ</th><th style="width:32mm">หมายเลขเครื่อง / S/N</th><th style="width:13mm">จำนวน</th><th style="width:24mm">มูลค่า (บาท)</th><th style="width:30mm">สภาพ</th></tr></thead><tbody>
  ${I.map((x,i)=>`<tr><td class="c">${i+1}</td><td>${esc(x.desc||'')}</td><td>${esc(x.sn||'')}</td><td class="c">${fmtq(x.qty)}</td><td class="r">${n(x.val)?fmt(x.val,2):''}</td><td>${esc(x.cond||'')}</td></tr>`).join('')}
  ${Array.from({length:Math.max(0,6-I.length)},()=>'<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>').join('')}
  <tr><td colspan="4" class="r"><b>รวมมูลค่า</b></td><td class="r"><b>${fmt(sum(I,x=>n(x.val)*(n(x.qty)||1)),2)}</b></td><td></td></tr></tbody></table>
  ${a.note?`<p class="n" style="margin-top:6px">หมายเหตุ: ${esc(a.note)}</p>`:''}
  <p style="margin-top:8px">${ret?'ทั้งสองฝ่ายได้ตรวจสภาพทรัพย์สินที่รับคืนตามรายการข้างต้นแล้ว':'ผู้รับมอบได้ตรวจรับทรัพย์สินตามรายการข้างต้นครบถ้วนในสภาพที่ระบุแล้ว จะใช้เพื่องานของบริษัทและดูแลรักษาเป็นอย่างดี และจะส่งคืนเมื่อบริษัทเรียกคืนหรือเมื่อพ้นสภาพพนักงาน หากสูญหายหรือเสียหายเพราะความจงใจหรือประมาทเลินเล่ออย่างร้ายแรง ยินยอมรับผิดชอบตามมูลค่าความเสียหายจริง'}</p>
  ${hrdSign(ret?[['ผู้คืน',s.name],['ผู้รับคืน (บริษัท)','']]:[['ผู้ส่งมอบ (บริษัท)',''],['ผู้รับมอบ',s.name]])}</div>`}
/* ---- ข้อบังคับเกี่ยวกับการทำงาน ---- */
function hrdRules(){const C=CO(),F=hrdCfg(),Q=C.leaveQ||{};let k=0;const h=t=>`<h3>หมวดที่ ${++k} ${t}</h3>`;
  return `<div class="hd"><h1>ข้อบังคับเกี่ยวกับการทำงาน</h1><div class="hd-sub">${esc(C.name||'')}<br>ประกาศ ณ วันที่ ${hrdD(F.rulesDate||today())}</div>
  <p>เพื่อให้การทำงานเป็นไปด้วยความเรียบร้อยและเป็นไปตามพระราชบัญญัติคุ้มครองแรงงาน พ.ศ. 2541 มาตรา 108 บริษัทจึงออกข้อบังคับเกี่ยวกับการทำงานไว้ดังต่อไปนี้ และให้ใช้บังคับกับพนักงานทุกคน</p>
  ${h('วันทำงาน เวลาทำงานปกติ และเวลาพัก')}<p>วันทำงาน${esc(F.days)} เวลาทำงานปกติ ${esc(F.hours)} เวลาพัก ${esc(F.brk)} รวมเวลาทำงานไม่เกินวันละ 8 ชั่วโมง และสัปดาห์ละไม่เกิน 48 ชั่วโมง พนักงานที่ประจำหน่วยงานหรือโครงการ ให้ทำงานตามเวลาของหน่วยงานนั้นภายใต้ชั่วโมงเดียวกัน</p>
  ${h('วันหยุดและหลักเกณฑ์การหยุด')}<p>วันหยุดประจำสัปดาห์ ${esc(F.off)} วันหยุดตามประเพณีปีละไม่น้อยกว่า ${n(F.hol)||13} วันรวมวันแรงงานแห่งชาติ ตามประกาศของบริษัทในแต่ละปี และวันหยุดพักผ่อนประจำปีปีละ ${n(Q.vac)||6} วันทำงานสำหรับพนักงานที่ทำงานครบหนึ่งปี โดยบริษัทกำหนดวันหยุดล่วงหน้าหรือตามที่ตกลงกัน</p>
  ${h('หลักเกณฑ์การทำงานล่วงเวลาและการทำงานในวันหยุด')}<p>บริษัทจะให้ทำงานล่วงเวลาหรือทำงานในวันหยุดเมื่อพนักงานยินยอมเป็นครั้งคราว หรือเมื่อลักษณะงานจำเป็นต้องทำติดต่อกันตามที่กฎหมายอนุญาต พนักงานต้องยื่นใบขอทำงานล่วงเวลาและได้รับอนุมัติก่อน ชั่วโมงทำงานล่วงเวลาและทำงานในวันหยุดรวมกันไม่เกินสัปดาห์ละ 36 ชั่วโมง</p>
  ${h('วันและสถานที่จ่ายค่าจ้าง ค่าล่วงเวลา และค่าทำงานในวันหยุด')}<p>บริษัทจ่ายค่าจ้าง${esc(F.payDay)} ${esc(F.payWay)} ค่าล่วงเวลาในวันทำงานไม่น้อยกว่าหนึ่งเท่าครึ่งของอัตราค่าจ้างต่อชั่วโมง ค่าทำงานในวันหยุดและค่าล่วงเวลาในวันหยุดตามอัตราที่กฎหมายกำหนด และจ่ายพร้อมค่าจ้างงวดถัดไป</p>
  ${h('วันลาและหลักเกณฑ์การลา')}<ol><li>ลาป่วย ลาได้เท่าที่ป่วยจริง ได้รับค่าจ้างปีละไม่เกิน ${n(Q.sick)||30} วันทำงาน ลาตั้งแต่ 3 วันทำงานขึ้นไปบริษัทอาจขอใบรับรองแพทย์</li>
    <li>ลากิจธุระอันจำเป็น ได้รับค่าจ้างปีละไม่เกิน ${n(Q.personal)||3} วันทำงาน ให้ยื่นใบลาล่วงหน้าอย่างน้อย 1 วัน</li><li>ลาพักผ่อนประจำปี ตามหมวดวันหยุด</li>
    <li>ลาคลอดบุตร ไม่เกิน 98 วัน ลาเพื่อทำหมัน ลารับราชการทหาร และลาเพื่อฝึกอบรมหรือพัฒนาความรู้ความสามารถ ตามที่กฎหมายกำหนด</li><li>การลาทุกประเภทให้ยื่นใบลาในระบบหรือแบบฟอร์มของบริษัทและได้รับอนุมัติจากผู้บังคับบัญชา</li></ol>
  ${h('วินัยและโทษทางวินัย')}<p>พนักงานต้องปฏิบัติตามข้อบังคับ ระเบียบ คำสั่งอันชอบด้วยกฎหมาย และมาตรฐานความปลอดภัย ซื่อสัตย์ต่อหน้าที่ รักษาความลับและทรัพย์สินของบริษัทและของลูกค้า ไม่ทำงานในสภาพมึนเมา และไม่ทะเลาะวิวาทในที่ทำงาน ผู้ฝ่าฝืนอาจได้รับโทษตามลำดับความร้ายแรง ได้แก่ ตักเตือนด้วยวาจา ตักเตือนเป็นหนังสือ พักงานโดยไม่ได้รับค่าจ้างไม่เกิน 7 วัน และเลิกจ้าง กรณีร้ายแรงตามมาตรา 119 บริษัทอาจเลิกจ้างได้ทันทีโดยไม่จ่ายค่าชดเชย</p>
  ${h('การร้องทุกข์')}<p>พนักงานที่มีข้อร้องทุกข์เกี่ยวกับการทำงาน ให้ยื่นต่อผู้บังคับบัญชาโดยตรงด้วยวาจาหรือเป็นหนังสือ หากไม่ได้รับการแก้ไขภายใน 7 วัน ให้ยื่นต่อฝ่ายบุคคลหรือผู้บริหาร บริษัทจะพิจารณาอย่างเป็นธรรมและแจ้งผลภายใน 15 วัน โดยผู้ร้องทุกข์จะไม่ถูกกลั่นแกล้งหรือได้รับผลเสียจากการร้องทุกข์โดยสุจริต</p>
  ${h('การพ้นสภาพ การเลิกจ้าง ค่าชดเชย และค่าชดเชยพิเศษ')}<p>พนักงานพ้นสภาพเมื่อลาออก ถึงแก่ความตาย ถูกเลิกจ้าง หรือเกษียณอายุ การลาออกให้แจ้งเป็นหนังสือล่วงหน้าอย่างน้อยหนึ่งงวดการจ่ายค่าจ้าง และส่งมอบงาน เอกสาร และทรัพย์สินให้ครบ กรณีบริษัทเลิกจ้างโดยพนักงานมิได้กระทำผิดตามมาตรา 119 บริษัทจะจ่ายค่าชดเชยตามอายุงาน 30, 90, 180, 240, 300 หรือ 400 วันของค่าจ้างอัตราสุดท้าย ตามมาตรา 118 และค่าชดเชยพิเศษในกรณีย้ายสถานประกอบการหรือปรับปรุงหน่วยงานตามมาตรา 120 และ 121</p>
  ${String(F.rulesX||'').trim()?h('ข้อกำหนดอื่นของบริษัท')+String(F.rulesX).split(/\n+/).filter(x=>x.trim()).map(x=>`<p>${esc(x.trim())}</p>`).join(''):''}
  <p>ข้อบังคับนี้มีผลใช้บังคับตั้งแต่วันที่ประกาศ บริษัทจะเผยแพร่และปิดประกาศไว้โดยเปิดเผย ณ สถานที่ทำงานของพนักงาน และเก็บสำเนาไว้ที่สถานประกอบการ หากมีการแก้ไขจะประกาศภายใน 7 วันนับแต่วันที่แก้ไข</p>
  <div class="hd-sg" style="grid-template-columns:1fr"><div style="max-width:90mm;margin-left:auto"><div class="hd-l"></div><p>( ${esc(F.signer||'..............................................')} )</p><p><b>${esc(F.pos||'ผู้มีอำนาจลงนาม')}</b></p></div></div></div>`}
PRINT.hrd=key=>{const [k,a,b]=String(key).split(':'),C=CO();
  if(k==='rules')return HD_CSS+hrdRules();if(k==='ah'){const x=(C.ahand||[]).find(y=>y.id===a);return x?HD_CSS+hrdHand(x):''}
  const s=C.staff.find(x=>x.id===a);if(!s)return '';
  if(k==='ec')return HD_CSS+hrdContract(s,'ฉบับนายจ้าง')+hrdContract(s,'ฉบับลูกจ้าง');if(k==='nda')return HD_CSS+hrdNda(s);if(k==='tc')return HD_CSS+hrdCard(s,b||ym(today()));
  if(k==='tcall'){return HD_CSS+C.staff.filter(x=>x.active!==false&&(C.ts||[]).some(t=>t.staff===x.id&&ym(t.date)===b)).map(x=>hrdCard(x,b)).join('')}return ''};

/* ---- page ---- */
function hrdPage(){const C=CO(),F=hrdCfg(),L=C.staff.filter(s=>s.active!==false||s.id===S.sel.hrds);let s=hrdS();if(!s&&L.length){s=L[0];S.sel.hrds=s.id}const m=S.sel.hrdm||ym(today());
  const fl=(l,h,w)=>`<label class="ad-fl${w?' w':''}"><span>${l}</span>${h}</label>`,I=(p,v,ph,ty)=>`<input${ty?` type="${ty}"`:''} data-p="${p}" value="${esc(v??'')}"${ph?` placeholder="${esc(ph)}"`:''}>`;
  const ec=s?hrdEc(s):null,sp=s?`co.staff.${s.id}`:'',out=s?ahOut(s.id):[],AH=s?(C.ahand||[]).filter(a=>a.staff===s.id).sort((a,b)=>String(b.date+b.no).localeCompare(String(a.date+a.no))):[];
  const ah=AH.find(a=>a.id===S.sel.ahd);
  return `<section class="card"><h2><span>เอกสารของพนักงาน</span><small>เลือกพนักงาน แล้วพิมพ์สัญญาจ้าง สัญญารักษาความลับ บัตรลงเวลา หรือใบส่งมอบทรัพย์สิน</small></h2>
  <div class="ad-g">${fl('พนักงาน',`<select data-a-chg="hrds" id="hrdSel">${L.map(x=>`<option value="${x.id}"${s&&x.id===s.id?' selected':''}>${esc((x.code?x.code+' ':'')+(x.name||'(ไม่มีชื่อ)'))}${x.active===false?' (พ้นสภาพ)':''}</option>`).join('')}</select>`)}
    ${s?`${fl('ตำแหน่ง / ฝ่าย',`<div class="ad-ro">${esc(s.role||'–')} · ${esc(hrdDept(s)||'–')}</div>`)}${fl('ค่าจ้าง',`<div class="ad-ro">${esc(hrdWage(s))}</div>`)}`:''}</div>
  ${s?`<h3 class="ad-sh">ข้อมูลสำหรับเอกสาร</h3><div class="ad-g">${fl('เลขประจำตัวประชาชน',I(`${sp}.idno`,s.idno,'13 หลัก'))}${fl('ที่อยู่ตามบัตร',I(`${sp}.addr`,s.addr),1)}
    ${fl('เลขที่สัญญา',I(`${sp}.ec.no`,ec.no,'เช่น HR-2569/001'))}${fl('วันที่ทำสัญญา',I(`${sp}.ec.date`,ec.date,'','date'))}${fl('วันเริ่มงาน',I(`${sp}.ec.start`,ec.start,'','date'))}${fl('ทดลองงาน (วัน)',I(`${sp}.ec.prob`,ec.prob,String(F.prob)))}
    ${fl('สถานที่ทำงาน',I(`${sp}.ec.place`,ec.place,'ว่าง = ที่อยู่บริษัท'),1)}${fl('หน้าที่ (ถ้าต้องการระบุ)',I(`${sp}.ec.duty`,ec.duty,'เช่น ควบคุมงานติดตั้งระบบปรับอากาศ'),1)}</div>
  <div class="row ad-act"><button type="button" class="btn pri" data-a="print" data-k="hrd" data-id="ec:${s.id}">🖨 สัญญาจ้างงาน (2 ฉบับ)</button><button type="button" class="btn" data-a="print" data-k="hrd" data-id="nda:${s.id}">🖨 สัญญารักษาความลับ</button>
    <span class="sp"></span><input type="month" id="hrdM" value="${m}" aria-label="เดือน" style="max-width:160px"><button type="button" class="btn" data-a="hrdTc" data-id="${s.id}">🖨 บัตรลงเวลา</button><button type="button" class="btn ghost" data-a="hrdTc" data-id="all">ทุกคนของเดือน</button></div>
  ${!s.idno||!s.addr?'<p class="ad-warn" style="margin-top:8px">⚠ ใส่เลขประจำตัวประชาชนและที่อยู่ก่อนพิมพ์สัญญา (ใช้กับ 50 ทวิ ประจำปีด้วย)</p>':''}`:'<p class="hint">ยังไม่มีพนักงาน</p>'}</section>
  ${s?`<section class="card"><h2><span>ทรัพย์สินของบริษัทที่ ${esc(s.name||'')} ถืออยู่</span><small>ส่งมอบให้ใช้งาน และรับคืนตอนย้ายงานหรือพ้นสภาพ · เลขที่ AH-</small><span class="sp"></span>
    <button type="button" class="btn sm pri" data-a="hrdAh" data-k="give">+ ใบส่งมอบ</button><button type="button" class="btn sm" data-a="hrdAh" data-k="ret">+ ใบรับคืน</button></h2>
    ${out.length?`<div class="tw"><table><thead><tr><th>รายการ</th><th>S/N</th><th class="r">จำนวน</th><th class="r">มูลค่า</th><th>จากใบ</th></tr></thead><tbody>${out.map(o=>`<tr><td>${esc(o.desc||'')}</td><td>${esc(o.sn||'')}</td><td class="r">${fmtq(o.qty)}</td><td class="r">${n(o.val)?fmt(o.val,2):''}</td><td>${esc(o.from||'')}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">ไม่มีทรัพย์สินที่ยังไม่ได้คืน</p>'}
    ${AH.length?`<div class="tw" style="margin-top:10px"><table><thead><tr><th>เลขที่</th><th>วันที่</th><th>ประเภท</th><th>รายการ</th><th></th></tr></thead><tbody>${AH.map(a=>`<tr class="${a.id===S.sel.ahd?'ad-on':''}"><td><b>${esc(a.no)}</b></td><td>${thD(a.date)}</td><td>${a.kind==='ret'?'รับคืน':'ส่งมอบ'}</td><td><small>${esc((a.items||[]).map(x=>x.desc).filter(Boolean).join(', '))}</small></td><td style="white-space:nowrap"><button type="button" class="btn sm" data-a="sel" data-k="ahd" data-id="${a.id}">เปิด</button> <button type="button" class="btn sm" data-a="print" data-k="hrd" data-id="ah:${a.id}">🖨</button></td></tr>`).join('')}</tbody></table></div>`:''}
    ${ah?hrdAhEd(ah):''}</section>`:''}
  <section class="card"><h2><span>ข้อบังคับเกี่ยวกับการทำงาน และค่าที่ใช้ในเอกสาร</span><small>บริษัทที่มีลูกจ้างตั้งแต่ 10 คน ต้องมีข้อบังคับเป็นภาษาไทย ประกาศภายใน 15 วันนับแต่มีลูกจ้างครบ 10 คน ปิดประกาศในที่ทำงานและเก็บสำเนาไว้ที่สถานประกอบการ</small><span class="sp"></span><button type="button" class="btn sm pri" data-a="print" data-k="hrd" data-id="rules">🖨 พิมพ์ข้อบังคับ</button></h2>
  <div class="ad-g">${fl('ผู้ลงนามแทนบริษัท',I('co.hrd.signer',F.signer,'ชื่อ-สกุล'))}${fl('ตำแหน่ง',I('co.hrd.pos',F.pos,'กรรมการผู้จัดการ'))}${fl('วันทำงาน',I('co.hrd.days',F.days))}${fl('เวลาทำงาน',I('co.hrd.hours',F.hours))}${fl('เวลาพัก',I('co.hrd.brk',F.brk))}${fl('วันหยุดประจำสัปดาห์',I('co.hrd.off',F.off))}
    ${fl('วันหยุดตามประเพณี (วัน/ปี)',I('co.hrd.hol',F.hol))}${fl('วันจ่ายค่าจ้าง',I('co.hrd.payDay',F.payDay))}${fl('วิธีจ่าย',I('co.hrd.payWay',F.payWay),1)}${fl('ทดลองงาน (วัน)',I('co.hrd.prob',F.prob))}${fl('แจ้งลาออกล่วงหน้า (วัน)',I('co.hrd.notice',F.notice))}
    ${fl('พยานคนที่ 1',I('co.hrd.w1',F.w1))}${fl('พยานคนที่ 2',I('co.hrd.w2',F.w2))}${fl('วันที่ประกาศข้อบังคับ',I('co.hrd.rulesDate',F.rulesDate||'','','date'))}
    <label class="ad-fl" style="grid-column:1/-1"><span>ข้อกำหนดเพิ่มเติมของบริษัท (บรรทัดละข้อ เช่น การแต่งกาย อุปกรณ์ความปลอดภัย การใช้รถบริษัท)</span><textarea rows="3" data-p="co.hrd.rulesX">${esc(F.rulesX)}</textarea></label></div>
  <p class="hint" style="margin-top:8px">วันลาใช้โควตาจากหน้า การลา · ข้อความในสัญญาและข้อบังคับเป็นแบบทั่วไปตามกฎหมายแรงงาน ควรให้นักกฎหมายตรวจก่อนใช้จริง</p></section>`}
function hrdAhEd(a){const b=`co.ahand.${a.id}`;
  const cols=[{k:'desc',h:'รายการ',w:220},{k:'sn',h:'หมายเลขเครื่อง / S/N',w:130},{k:'qty',h:'จำนวน',t:'num',w:60},{k:'val',h:'มูลค่า (บาท)',t:'num',w:100},{k:'cond',h:'สภาพ',w:120}];
  return `<div class="ad-doc" style="margin-top:12px;border-top:1px solid var(--line,#d9e2e4);padding-top:10px"><div class="ad-g"><label class="ad-fl"><span>เลขที่</span><div class="ad-ro"><b>${esc(a.no)}</b> · ${a.kind==='ret'?'ใบรับคืน':'ใบส่งมอบ'}</div></label>
    <label class="ad-fl"><span>วันที่</span><input type="date" data-p="${b}.date" value="${esc(a.date||'')}"></label><label class="ad-fl w"><span>หมายเหตุ</span><input data-p="${b}.note" value="${esc(a.note||'')}"></label></div>
  ${gtable(`${b}.items`,a.items||[],cols,{empty:'ยังไม่มีรายการ'})}
  <div class="row" style="margin-top:6px"><button type="button" class="btn sm" data-a="hrdAhi" data-id="${a.id}">+ เพิ่มรายการ</button>${a.kind==='give'?`<button type="button" class="btn sm" data-a="hrdTools" data-id="${a.id}">ดึงเครื่องมือที่ถืออยู่</button>`:`<button type="button" class="btn sm" data-a="hrdOut" data-id="${a.id}">ดึงรายการที่ยังไม่คืน</button>`}
    <span class="sp"></span><button type="button" class="btn sm pri" data-a="print" data-k="hrd" data-id="ah:${a.id}">🖨 พิมพ์</button><button type="button" class="btn sm ghost del" data-a="hrdAhDel" data-id="${a.id}">ลบ</button></div></div>`}
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='hrdSel'){S.sel.hrds=t.value;S.sel.ahd='';render()}if(t&&t.id==='hrdM'){S.sel.hrdm=t.value}});
ACT.hrdTc=b=>{const m=($('#hrdM')||{}).value||S.sel.hrdm||ym(today());S.sel.hrdm=m;ACT.print({dataset:{k:'hrd',id:b.dataset.id==='all'?`tcall:x:${m}`:`tc:${b.dataset.id}:${m}`}})};
ACT.hrdAh=b=>{const C=CO();hrdCfg();const s=hrdS();if(!s)return;const a=Object.assign({id:uid()},NEW.ahand(C.ahand),{staff:s.id,kind:b.dataset.k});
  if(a.kind==='ret')a.items=ahOut(s.id).map(o=>({id:uid(),desc:o.desc,sn:o.sn,qty:o.qty,val:o.val,cond:'ใช้งานได้ดี'}));C.ahand.push(a);S.sel.ahd=a.id;save();render()};
ACT.hrdAhi=b=>{const a=(CO().ahand||[]).find(x=>x.id===b.dataset.id);if(!a)return;(a.items=a.items||[]).push(Object.assign({id:uid()},NEW.ahi()));save();render()};
ACT.hrdTools=b=>{const a=(CO().ahand||[]).find(x=>x.id===b.dataset.id);if(!a)return;const have=new Set((a.items||[]).map(ahKey));
  const T=(CO().tools||[]).filter(t=>t.holder===a.staff&&t.status!=='store'&&!have.has(String(t.serial||t.name||'').trim().toLowerCase()));
  if(!T.length){toast('ไม่มีเครื่องมือในทะเบียนที่พนักงานคนนี้ยืมอยู่');return}(a.items=a.items||[]).push(...T.map(t=>({id:uid(),desc:[t.code,t.name].filter(Boolean).join(' '),sn:t.serial||'',qty:1,val:n(t.value)||'',cond:'ใช้งานได้ดี'})));save();render();toast(`เพิ่ม ${T.length} รายการจากทะเบียนเครื่องมือ`)};
ACT.hrdOut=b=>{const a=(CO().ahand||[]).find(x=>x.id===b.dataset.id);if(!a)return;const have=new Set((a.items||[]).map(ahKey));
  const O=ahOut(a.staff).filter(o=>!have.has(ahKey(o)));(a.items=a.items||[]).push(...O.map(o=>({id:uid(),desc:o.desc,sn:o.sn,qty:o.qty,val:o.val,cond:'ใช้งานได้ดี'})));save();render();toast(O.length?`เพิ่ม ${O.length} รายการ`:'ไม่มีรายการค้างคืน')};
ACT.hrdAhDel=b=>{const A=CO().ahand||[],a=A.find(x=>x.id===b.dataset.id);if(!a||!confirm(`ลบ ${a.no}?`))return;A.splice(A.indexOf(a),1);S.sel.ahd='';save();render()};

/* ---- tab, resignation link, search ---- */
{const sb=subTabs;subTabs=function(k,list){if(k==='hr'&&hrdOn()&&list.some(x=>x[0]==='staff')&&!list.some(x=>x[0]==='hrdoc'))list=[...list,['hrdoc','เอกสารพนักงาน']];return sb(k,list)}}
if(typeof hrSubOk==='function'){const f=hrSubOk;hrSubOk=k=>k==='hrdoc'&&hrdOn()||f(k)}
{const f=CVIEWS.hr;CVIEWS.hr=()=>{if(S.sub.hr!=='hrdoc'||!hrdOn())return f();hrdCfg();return hrTabs()+hrdPage()}}
// ใบลาออก / พ้นสภาพ: company property still out, with a button for the return form
{const f=hrQuit;hrQuit=function(){let h=f.apply(this,arguments);const C=CO(),L=C.quits||[],u=me(),mine=u&&!canHR()&&!isHead(u);
  const sel=L.find(q=>q.id===S.sel.quit)||L.find(q=>!['ok','no'].includes(q.status))||L.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)))[0];if(!sel||!sel.staff||mine)return h;
  const O=ahOut(sel.staff);if(!O.length)return h;
  return h.replace('<h3 style="margin:14px 0 6px">รายการเคลียร์งานก่อนออก</h3>',m=>`${m}<p class="hint" style="color:var(--warn-c);margin:0 0 6px">ยังไม่คืนทรัพย์สินตามใบส่งมอบ ${O.length} รายการ: ${O.map(o=>esc([o.desc,o.sn].filter(Boolean).join(' '))).join(', ')} <button type="button" class="btn sm" data-a="hrdQuitRet" data-id="${sel.staff}">ทำใบรับคืนทรัพย์สิน</button></p>`)}}
ACT.hrdQuitRet=b=>{S.mode='co';S.ctab='hr';S.sub.hr='hrdoc';S.sel.hrds=b.dataset.id;ACT.hrdAh({dataset:{k:'ret'}})};
if(typeof DOC_EN==='object')DOC_EN.unshift([/^สัญญาจ้างงาน/,'EMPLOYMENT CONTRACT'],[/^สัญญารักษาความลับ/,'NON-DISCLOSURE AGREEMENT'],[/^บัตรลงเวลา/,'TIME CARD'],[/^ใบ(ส่งมอบ|รับคืน)ทรัพย์สิน/,'ASSET HANDOVER'],[/^ข้อบังคับเกี่ยวกับการทำงาน/,'WORK RULES']);
if(typeof SBSUB!=='undefined'&&SBSUB['co.hr']&&!/\bhrdoc=/.test(SBSUB['co.hr']))SBSUB['co.hr']+='|hrdoc=เอกสารพนักงาน';
if(typeof SBKW!=='undefined')SBKW['co.hr.hrdoc']='เอกสารพนักงาน สัญญาจ้าง สัญญาจ้างงาน สัญญารักษาความลับ NDA บัตรลงเวลา time card ใบส่งมอบทรัพย์สิน รับคืนทรัพย์สิน ข้อบังคับเกี่ยวกับการทำงาน ระเบียบบริษัท';
