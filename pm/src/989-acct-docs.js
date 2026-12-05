/* ---------- 4.99.137 เอกสารการเงิน: ใบลดหนี้ ใบเพิ่มหนี้ ใบรับรองแทนใบเสร็จ ใบสำคัญรับเงิน ใบสำคัญจ่าย บิลเงินสด ใบรับวางบิล ----------
   User (2026-12-05): compared PM with an SME form pack and picked "A: 50ทวิ+การเงิน", "เราทำให้ดีที่สุดเลยนะ".
   One company list DB.co.adocs, page บัญชีการเงิน › เอกสารการเงิน; each kind numbers itself (PFX, can be renamed in ตั้งค่า):
     cn ใบลดหนี้ CN- / dn ใบเพิ่มหนี้ DN-   against a tax invoice PM issued (a project bill) or typed in: the original value,
        the lines that change it, the correct value, the difference and its VAT, and the reason the Revenue Code asks for
        (มาตรา 86/9, 86/10). Printed as ต้นฉบับ and สำเนา. They go into รายงานภาษีขาย of their month (credit note minus).
     rl ใบรับรองแทนใบเสร็จรับเงิน RL-  money paid where no receipt can be had (dated lines), signed by the person who paid.
     rv ใบสำคัญรับเงิน RV-  a person without receipts of their own signs that they were paid; withholding (ภ.ง.ด.3).
     pv ใบสำคัญจ่าย PE-  the company's voucher for any other payment: payee, VAT, withholding, cash/transfer/cheque.
        (PV- stays with the subcontractor voucher of 989-sub-voucher.js, which numbers only its own.)
     cb บิลเงินสด CB-  a cash sale: lines with quantity × price.
     br ใบรับวางบิล BR-  the company received a supplier's bills: their invoice numbers, dates, due dates, the payment date.
   rl/rv/pv charged to a project are that project's other costs (one row each, kept in step like travel claims, so
   withholding, input VAT, budgets and cash flow read them); without a project rv/pv still reach ภาษีหัก ณ ที่จ่าย (50 ทวิ)
   and pv with VAT reaches รายงานภาษีซื้อ. A cancelled document (ยกเลิก) keeps its number and counts nowhere.
   Also บัญชีการเงิน › เงินสดรับ-จ่าย: a monthly cash book of the money PM knows went in and out, by date, with a running
   balance from an opening balance typed per month, printable and copied to Excel. */
const AD_K={cn:{t:'ใบลดหนี้',en:'CREDIT NOTE',pre:'CN-',ic:'➖',d:'ลดยอดใบกำกับภาษีที่ออกไปแล้ว'},dn:{t:'ใบเพิ่มหนี้',en:'DEBIT NOTE',pre:'DN-',ic:'➕',d:'เพิ่มยอดใบกำกับภาษีที่ออกไปแล้ว'},
  rl:{t:'ใบรับรองแทนใบเสร็จรับเงิน',en:'RECEIPT SUBSTITUTE',pre:'RL-',ic:'🧾',d:'จ่ายแล้วแต่ไม่มีใบเสร็จ'},rv:{t:'ใบสำคัญรับเงิน',en:'RECEIPT VOUCHER',pre:'RV-',ic:'✍',d:'ผู้รับเงินที่ไม่มีใบเสร็จของตัวเองเซ็นรับ'},
  pv:{t:'ใบสำคัญจ่าย',en:'PAYMENT VOUCHER',pre:'PE-',ic:'💸',d:'จ่ายค่าใช้จ่ายทั่วไปของบริษัท'},cb:{t:'บิลเงินสด',en:'CASH SALE',pre:'CB-',ic:'💵',d:'ขายสด รับเงินทันที'},
  br:{t:'ใบรับวางบิล',en:'BILLING RECEIPT',pre:'BR-',ic:'📥',d:'รับวางบิลจากผู้ขาย/ผู้รับเหมา'}};
const AD_ORD=['cn','dn','rl','rv','pv','cb','br'];
PFX.push(...AD_ORD.map(k=>[AD_K[k].pre,AD_K[k].t]));
if(typeof DOC_EN==='object')DOC_EN.unshift(...AD_ORD.map(k=>[new RegExp('^'+AD_K[k].t),AD_K[k].en]),[/^รายงานเงินสดรับ-จ่าย/,'CASH RECEIPTS AND PAYMENTS']);
// form codes (938): ฝ่ายบัญชีและการเงิน AC-17 … AC-24
if(typeof FM_LIST!=='undefined'&&!FM_LIST.some(e=>e[0]==='adcn')){const i=FM_LIST.findIndex(e=>e[0]==='vat')+1;
  FM_LIST.splice(i||FM_LIST.length,0,...AD_ORD.map((k,j)=>['ad'+k,'AC',17+j,AD_K[k].t,new RegExp('^'+AD_K[k].t)]),['adcbk','AC',24,'รายงานเงินสดรับ-จ่าย',/^รายงานเงินสดรับ-จ่าย/])}
const AD_PAY=[['cash','เงินสด'],['tr','โอนเงิน'],['chq','เช็ค']];
const AD_PJ={id:'__adoc',name:'ไม่ระบุโครงการ',spay:[],costs:[],pos:[],bills:[],subs:[],info:{}};
function adEnsure(){const C=DB.co;C.adocs=C.adocs||[];C.cbk=C.cbk||{}}
const adR=v=>Math.round(n(v)*100)/100;
const adCo=()=>!!String((CO()||{}).tax||'').trim();
NEW.adocs=arr=>{const k=AD_K[S.sel.adk]?S.sel.adk:'pv',u=me()||{};
  const o={kind:k,no:nextNo(AD_K[k].pre,arr.filter(x=>x.kind===k)),date:today(),st:'ok',proj:'',adl:[],by:u.id||''};
  if(k==='cn'||k==='dn')Object.assign(o,{ref:'',refNo:'',refDate:'',cust:'',cname:'',ctax:'',cbranch:'',caddr:'',orig:0,vat:true,reason:''});
  if(k==='rl')Object.assign(o,{staff:u.id||'',pos:u.role||''});
  if(k==='rv')Object.assign(o,{pname:'',ptax:'',paddr:'',phone:'',whtp:0,m:'cash',bank:'',chq:'',chqDate:''});
  if(k==='pv')Object.assign(o,{pname:'',ptax:'',paddr:'',pent:'co',vat:false,taxNo:'',whtp:0,m:'tr',bank:'',chq:'',chqDate:''});
  if(k==='cb')Object.assign(o,{cust:'',cname:'',ctax:'',caddr:'',m:'cash'});
  if(k==='br')Object.assign(o,{vname:'',vtax:'',vaddr:'',payDate:'',rcvBy:u.name||''});
  return o};
NEW.adl=()=>{const e=adCur();return e&&e.kind==='rl'?{d:today(),desc:'',amt:'',note:''}:e&&e.kind==='cb'?{desc:'',qty:1,unit:'',price:''}:e&&e.kind==='br'?{ref:'',d:'',due:'',desc:'',amt:''}:{desc:'',amt:''}};
const adCur=()=>(CO().adocs||[]).find(x=>x.id===S.sel.adoc);
// sums of one document
function adTot(e){const L=e.adl||[],k=e.kind,base=adR(k==='cb'?sum(L,x=>n(x.qty)*n(x.price)):sum(L,x=>n(x.amt)));
  const vat=adR((k==='pv'&&e.vat)||((k==='cn'||k==='dn')&&e.vat!==false)?base*7/100:0),wht=adR(k==='rv'||k==='pv'?base*n(e.whtp)/100:0);
  const r={base,vat,wht,net:adR(base+vat-wht)};if(k==='cn'||k==='dn'){r.orig=adR(e.orig);r.corr=adR(k==='cn'?r.orig-base:r.orig+base)}return r}
const adLive=e=>e&&e.st!=='void';
// บัญชี › ดูยอดของ one project or job (972 acWith): only documents of the projects in view
const adIn=e=>typeof acNarrow==='undefined'||!acNarrow||!!(e.proj&&DB.projects[e.proj]);
const adPayee=e=>e.kind==='rl'?(stf(e.staff).name||''):e.kind==='br'?e.vname:e.kind==='cn'||e.kind==='dn'||e.kind==='cb'?e.cname:e.pname;
const adWhat=e=>(e.adl||[]).map(x=>x.desc).filter(Boolean).join(', ').slice(0,120);

/* ---- links to the rest of PM ---- */
// rl/rv/pv on a project: that project's other costs (the row object is kept, so its 50 ทวิ number stays)
function adSync(){const L=(DB.co.adocs||[]).filter(e=>['rl','rv','pv'].includes(e.kind)&&adLive(e)&&e.proj);
  Object.values(DB.projects).forEach(p=>{if(!p.costs)return;const old=new Map(p.costs.filter(c=>c.adoc).map(c=>[c.adoc,c]));let ch=false;
    const want=L.filter(e=>e.proj===p.id).map(e=>{const t=adTot(e),c=old.get(e.id)||{id:'ad-'+e.id,adoc:e.id,g:''};
      const v={date:e.date,desc:`${AD_K[e.kind].t} ${e.no}${adWhat(e)?' · '+adWhat(e):''}`,who:adPayee(e),amt:t.base,ref:e.no,vat:e.kind==='pv'&&!!e.vat,whtp:e.kind==='rl'?0:n(e.whtp),
        tax:e.kind==='rl'?'':String(e.ptax||''),ent:e.kind==='pv'?(e.pent||'co'):'ind',taxNo:e.kind==='pv'?String(e.taxNo||''):''};
      Object.keys(v).forEach(k=>{if(c[k]!==v[k]){c[k]=v[k];ch=true}});if(!old.has(e.id))ch=true;old.delete(e.id);return c});
    if(old.size)ch=true;if(ch)p.costs=[...p.costs.filter(c=>!c.adoc),...want]})}
{const r=render;render=function(){if(typeof DB!=='undefined'&&DB&&DB.co){adEnsure();adSync()}return r.apply(this,arguments)}}
// withholding: names, numbers and addresses of document payees; documents without a project are listed as they are
{const f=whtRows;whtRows=function(m){const A=DB.co.adocs||[],R=f.apply(this,arguments);
  R.forEach(r=>{const e=r.kind==='costs'&&r.x&&r.x.adoc&&A.find(y=>y.id===r.x.adoc);if(e)Object.assign(r,{addr:e.paddr||'',tax:r.tax||e.ptax||'',ent:e.kind==='pv'?(e.pent||'co'):'ind',what:adWhat(e)||r.what})});
  A.filter(e=>(e.kind==='rv'||e.kind==='pv')&&adLive(e)&&adIn(e)&&!e.proj&&n(e.whtp)>0&&ym(e.date)===m).forEach(e=>{const t=adTot(e);
    R.push({x:e,p:AD_PJ,kind:'adoc',date:e.date,who:e.pname||'',tax:e.ptax||'',addr:e.paddr||'',ent:e.kind==='pv'?(e.pent||'co'):'ind',what:adWhat(e)||AD_K[e.kind].t,a:t.base,rate:n(e.whtp),w:t.wht})});
  return R.sort((a,b)=>String(a.date).localeCompare(String(b.date)))}}
// input VAT of a payment voucher without a project
{const f=vatExtra;vatExtra=function(m){const R=f.apply(this,arguments);
  (DB.co.adocs||[]).filter(e=>e.kind==='pv'&&e.vat&&adLive(e)&&adIn(e)&&!e.proj&&ym(e.date)===m).forEach(e=>{const t=adTot(e);
    R.push({id:e.id,p:AD_PJ,path:`co.adocs.${e.id}`,no:e.taxNo||'',ref:e.no,date:e.date,who:e.pname||'',tax:e.ptax||'',base:t.base,vat:t.vat})});return R}}
// output VAT: credit notes take off, debit notes add, in the month they are dated
let adVatOn=false;
{const f=arRows;arRows=function(){const R=f.apply(this,arguments);if(!adVatOn)return R;
  (DB.co.adocs||[]).filter(e=>(e.kind==='cn'||e.kind==='dn')&&adLive(e)&&adIn(e)).forEach(e=>{const t=adTot(e),sg=e.kind==='cn'?-1:1,rp=DB.projects[e.proj];
    const p=Object.assign(Object.create(rp||AD_PJ),{info:Object.assign({},(rp||AD_PJ).info,{cust:e.cust||'',client:e.cname||''})});
    R.push({p,b:{id:e.id,no:`${e.no} (${AD_K[e.kind].t} อ้างอิง ${e.refNo||'–'})`,date:e.date,status:'ok'},c:{base:sg*t.base,vat:sg*t.vat,net:sg*(t.base+t.vat)}})});return R}}
{const f=acctVat;acctVat=function(){adVatOn=true;try{return f.apply(this,arguments)}finally{adVatOn=false}}}

/* ---- picking an invoice or a customer fills the document ---- */
function adInvOpts(){return arRows().map(x=>{const c=CO().customers.find(y=>y.id===x.p.info.cust)||{};
  return {k:`${x.p.id}:${x.b.id}`,l:`${x.b.no||'(ไม่มีเลข)'} · ${thD(x.b.date)} · ${c.name||x.p.info.client||''} · ${fmt(x.c.base,2)}`,p:x.p,b:x.b,c:x.c,cu:c}})}
HOOK.push((path,v)=>{const m=/^co\.adocs\.([^.]+)\.(ref|cust|staff|proj)$/.exec(path);if(!m)return;const e=(CO().adocs||[]).find(x=>x.id===m[1]);if(!e)return;
  if(m[2]==='ref'){const o=adInvOpts().find(x=>x.k===v);if(!o)return;Object.assign(e,{refNo:o.b.no||'',refDate:o.b.date||'',orig:adR(o.c.base),proj:o.p.id,cust:o.cu.id||'',cname:o.cu.name||o.p.info.client||'',ctax:o.cu.tax||'',cbranch:o.cu.branch||'',caddr:o.cu.addr||''});
    if(!e.adl.length)e.adl.push(Object.assign({id:uid()},{desc:'',amt:0}))}
  if(m[2]==='cust'){const c=CO().customers.find(x=>x.id===v);if(c)Object.assign(e,{cname:c.name||'',ctax:c.tax||'',cbranch:c.branch||'',caddr:c.addr||''})}
  if(m[2]==='staff'){const s=stf(v);if(s)e.pos=s.role||''}});

/* ---- page ---- */
const adSees=()=>canAcc()||isMgt();
function adList(k){const L=(CO().adocs||[]).filter(e=>e.kind===k).slice().sort((a,b)=>String(b.date+b.no).localeCompare(String(a.date+a.no)));
  if(!L.length)return `<p class="hint">ยังไม่มี${AD_K[k].t}</p>`;
  return `<div class="tw"><table><thead><tr><th>เลขที่</th><th>วันที่</th><th>${k==='br'?'ผู้วางบิล':k==='cn'||k==='dn'||k==='cb'?'ลูกค้า':k==='rl'?'ผู้รับรอง':'ผู้รับเงิน'}</th><th>รายการ</th><th>โครงการ</th><th class="r">${k==='cn'||k==='dn'?'ผลต่าง + VAT':k==='br'?'ยอดตามบิล':'จำนวนเงิน'}</th><th></th></tr></thead><tbody>
  ${L.map(e=>{const t=adTot(e),p=DB.projects[e.proj];return `<tr class="${e.id===S.sel.adoc?'ad-on':''}${adLive(e)?'':' ad-void'}"><td><b>${esc(e.no)}</b>${adLive(e)?'':' <span class="pill bad">ยกเลิก</span>'}</td><td>${thD(e.date)}</td><td>${esc(adPayee(e)||'–')}</td><td><small>${esc(adWhat(e)||'')}</small></td><td><small>${p?pjCell(p):'–'}</small></td>
    <td class="r">${fmt(k==='cn'||k==='dn'?t.base+t.vat:t.net,2)}</td><td style="white-space:nowrap"><button type="button" class="btn sm" data-a="sel" data-k="adoc" data-id="${e.id}">เปิด</button> <button type="button" class="btn sm" data-a="print" data-k="adoc" data-id="${e.id}">🖨</button></td></tr>`}).join('')}
  <tr class="tot"><td colspan="5">รวม ${L.filter(adLive).length} ใบ (ไม่นับที่ยกเลิก)</td><td class="r">${fmt(sum(L.filter(adLive),e=>{const t=adTot(e);return k==='cn'||k==='dn'?t.base+t.vat:t.net}),2)}</td><td></td></tr></tbody></table></div>`}
function adEditor(e){const k=e.kind,K=AD_K[k],b=`co.adocs.${e.id}`,t=adTot(e),ed=adSees()&&adLive(e);
  const v=f=>esc(e[f]??''),fl=(lbl,h,w)=>`<label class="ad-fl${w?' w':''}"><span>${lbl}</span>${h}</label>`;
  const I=(f,ph,ty)=>ed?`<input${ty?` type="${ty}"`:''} data-p="${b}.${f}" value="${v(f)}"${ph?` placeholder="${esc(ph)}"`:''}>`:`<div class="ad-ro">${ty==='date'?thD(e[f]):v(f)||'–'}</div>`;
  const N=(f,ph)=>ed?`<input class="r" inputmode="decimal" data-t="num" data-p="${b}.${f}" value="${v(f)}"${ph?` placeholder="${ph}"`:''}>`:`<div class="ad-ro r">${fmt(e[f],2)}</div>`;
  const T=f=>ed?`<textarea rows="2" data-p="${b}.${f}">${v(f)}</textarea>`:`<div class="ad-ro">${v(f)||'–'}</div>`;
  const Sel=(f,O)=>ed?`<select data-p="${b}.${f}">${O.map(([a,l])=>`<option value="${esc(a)}"${String(a)===String(e[f]??'')?' selected':''}>${esc(l)}</option>`).join('')}</select>`:`<div class="ad-ro">${esc((O.find(o=>String(o[0])===String(e[f]))||['',''])[1]||'–')}</div>`;
  const C=f=>`<label class="ad-ck"><input type="checkbox" data-t="chk" data-p="${b}.${f}"${e[f]?' checked':''}${ed?'':' disabled'}> `;
  const pjO=[['','– ไม่ระบุโครงการ –'],...projects().map(p=>[p.id,p.name])],cuO=[['','– เลือกลูกค้า –'],...CO().customers.map(c=>[c.id,c.name])];
  const pay=()=>`${fl('จ่ายโดย',Sel('m',AD_PAY))}${e.m==='tr'||e.m==='chq'?fl('ธนาคาร',I('bank','เช่น กสิกรไทย')):''}${e.m==='chq'?fl('เลขที่เช็ค',I('chq'))+fl('ลงวันที่',I('chqDate','','date')):''}`;
  let F='';
  if(k==='cn'||k==='dn'){const io=adInvOpts();F=`${fl('อ้างอิงใบกำกับภาษีที่ออกใน PM',ed?`<select data-p="${b}.ref"><option value="">– เลือก หรือพิมพ์เลขที่เองด้านล่าง –</option>${io.map(o=>`<option value="${esc(o.k)}"${o.k===e.ref?' selected':''}>${esc(o.l)}</option>`).join('')}</select>`:`<div class="ad-ro">${v('refNo')}</div>`,1)}
    ${fl('เลขที่ใบกำกับภาษีเดิม',I('refNo'))}${fl('ลงวันที่',I('refDate','','date'))}${fl('มูลค่าสินค้า/บริการตามใบกำกับเดิม (ก่อน VAT)',N('orig'))}
    ${fl('ลูกค้า',Sel('cust',cuO))}${fl('ชื่อผู้ซื้อ',I('cname'),1)}${fl('เลขประจำตัวผู้เสียภาษี',I('ctax'))}${fl('สาขา',I('cbranch','สำนักงานใหญ่'))}${fl('ที่อยู่',T('caddr'),1)}
    ${fl(`เหตุที่${k==='cn'?'ลด':'เพิ่ม'}หนี้ (ต้องระบุ)`,T('reason'),1)}<div class="ad-fl">${C('vat')}มีภาษีมูลค่าเพิ่ม 7%</label></div>${fl('โครงการ',Sel('proj',pjO))}`}
  if(k==='rl')F=`${fl('ผู้จ่ายเงินและรับรอง',Sel('staff',[['','–'],...staffOpts().slice(1)]))}${fl('ตำแหน่ง',I('pos'))}${fl('โครงการ (ลงเป็นค่าใช้จ่ายของโครงการ)',Sel('proj',pjO),1)}`;
  if(k==='rv')F=`${fl('ชื่อผู้รับเงิน',I('pname'),1)}${fl('เลขประจำตัวประชาชน',I('ptax','13 หลัก'))}${fl('โทร',I('phone'))}${fl('ที่อยู่',T('paddr'),1)}
    ${fl('หัก ณ ที่จ่าย %',N('whtp','0'))}${pay()}${fl('โครงการ (ลงเป็นค่าใช้จ่ายของโครงการ)',Sel('proj',pjO),1)}`;
  if(k==='pv')F=`${fl('จ่ายให้',I('pname'),1)}${fl('เลขประจำตัวผู้เสียภาษี',I('ptax','13 หลัก'))}${fl('ประเภทผู้รับเงิน',Sel('pent',typeof ENT!=='undefined'?ENT:[['co','นิติบุคคล'],['ind','บุคคลธรรมดา']]))}${fl('ที่อยู่',T('paddr'),1)}
    <div class="ad-fl">${C('vat')}มีภาษีมูลค่าเพิ่ม 7% (ภาษีซื้อ)</label></div>${e.vat?fl('เลขที่ใบกำกับภาษีของผู้ขาย',I('taxNo')):''}${fl('หัก ณ ที่จ่าย %',N('whtp','0'))}${pay()}${fl('โครงการ (ลงเป็นค่าใช้จ่ายของโครงการ)',Sel('proj',pjO),1)}`;
  if(k==='cb')F=`${fl('ลูกค้า',Sel('cust',cuO))}${fl('ชื่อลูกค้า',I('cname'),1)}${fl('เลขประจำตัวผู้เสียภาษี',I('ctax'))}${fl('ที่อยู่',T('caddr'),1)}${fl('รับชำระโดย',Sel('m',AD_PAY))}${fl('โครงการ',Sel('proj',pjO))}`;
  if(k==='br')F=`${fl('ผู้วางบิล (ผู้ขาย/ผู้รับเหมา)',I('vname'),1)}${fl('เลขประจำตัวผู้เสียภาษี',I('vtax'))}${fl('นัดชำระเงินวันที่',I('payDate','','date'))}${fl('ที่อยู่',T('vaddr'),1)}${fl('ผู้รับวางบิล',I('rcvBy'))}${fl('โครงการ',Sel('proj',pjO))}`;
  const cols=k==='rl'?[{k:'d',h:'วัน เดือน ปี',t:'date'},{k:'desc',h:'รายละเอียดรายจ่าย',w:260},{k:'amt',h:'จำนวนเงิน',t:'num',w:110,sum:x=>x.amt},{k:'note',h:'หมายเหตุ',w:140}]
    :k==='cb'?[{k:'desc',h:'รายการ',w:280},{k:'qty',h:'จำนวน',t:'num',w:70},{k:'unit',h:'หน่วย',w:70},{k:'price',h:'ราคาต่อหน่วย',t:'num',w:100},{h:'จำนวนเงิน',t:'calc',r:1,f:x=>fmt(n(x.qty)*n(x.price),2),sum:x=>n(x.qty)*n(x.price)}]
    :k==='br'?[{k:'ref',h:'เลขที่ใบแจ้งหนี้/ใบวางบิล',w:130},{k:'d',h:'ลงวันที่',t:'date'},{k:'due',h:'ครบกำหนด',t:'date'},{k:'desc',h:'รายละเอียด',w:200},{k:'amt',h:'จำนวนเงิน',t:'num',w:110,sum:x=>x.amt}]
    :[{k:'desc',h:k==='cn'||k==='dn'?`รายการที่${k==='cn'?'ลด':'เพิ่ม'} (ก่อน VAT)`:'รายการ',w:320},{k:'amt',h:'จำนวนเงิน',t:'num',w:120,sum:x=>x.amt}];
  const lines=ed?gtable(`${b}.adl`,e.adl||[],cols,{empty:'ยังไม่มีรายการ'})+`<div class="row" style="margin-top:6px"><button type="button" class="btn sm" data-a="add" data-c="${b}.adl">+ เพิ่มรายการ</button></div>`
    :`<div class="tw"><table><thead><tr>${cols.map(c=>`<th>${c.h}</th>`).join('')}</tr></thead><tbody>${(e.adl||[]).map(x=>`<tr>${cols.map(c=>`<td>${c.t==='calc'?c.f(x):c.t==='num'?fmt(x[c.k],2):c.t==='date'?thD(x[c.k]):esc(x[c.k]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const sm=[];if(k==='cn'||k==='dn')sm.push(['มูลค่าตามใบกำกับเดิม',t.orig],['มูลค่าที่ถูกต้อง',t.corr],[`ผลต่าง (${k==='cn'?'ลด':'เพิ่ม'})`,t.base],['ภาษีมูลค่าเพิ่ม 7%',t.vat],[`รวม${k==='cn'?'ลด':'เพิ่ม'}หนี้`,t.base+t.vat,1]);
  else{sm.push(['รวม',t.base]);if(t.vat)sm.push(['ภาษีมูลค่าเพิ่ม 7%',t.vat]);if(t.wht)sm.push([`หัก ณ ที่จ่าย ${fmtq(e.whtp)}%`,-t.wht]);sm.push([k==='br'?'รวมยอดวางบิล':k==='cb'?'รวมรับเงิน':'จ่ายสุทธิ',t.net,1])}
  const warn=[];if((k==='cn'||k==='dn')&&!String(e.reason||'').trim())warn.push('ต้องระบุเหตุที่'+(k==='cn'?'ลด':'เพิ่ม')+'หนี้');if((k==='cn'||k==='dn')&&!e.refNo)warn.push('ยังไม่ได้อ้างอิงใบกำกับภาษีเดิม');
  if(k==='cn'&&t.corr<0)warn.push('ลดหนี้เกินมูลค่าเดิม');if(k==='cb'&&adCo())warn.push('บริษัทจดทะเบียน VAT การขายต้องออกใบกำกับภาษี บิลเงินสดใช้ได้เฉพาะรายการที่ไม่ต้องออกใบกำกับ');
  if(k==='rv'&&n(e.whtp)>0&&!e.ptax)warn.push('หัก ณ ที่จ่ายแล้วต้องมีเลขประจำตัวประชาชนสำหรับ 50 ทวิ');
  return `<section class="card ad-doc"><header class="ad-hd"><div><small>${K.ic} ${K.t}</small><h2>${esc(e.no)} ${adLive(e)?'':'<span class="pill bad">ยกเลิกแล้ว</span>'}</h2></div>
    <div class="ad-dt">${fl('วันที่',I('date','','date'))}</div><div class="ad-big"><small>${sm[sm.length-1][0]}</small><b>${fmt(sm[sm.length-1][1],2)}</b><span>บาท</span></div>
    <button type="button" class="ad-x" data-a="sel" data-k="adoc" data-id="" title="ปิด" aria-label="ปิด">✕</button></header>
  ${warn.length?`<p class="ad-warn">⚠ ${warn.map(esc).join(' · ')}</p>`:''}
  <div class="ad-g">${F}</div><h3 class="ad-sh">รายการ</h3>${lines}
  <dl class="ad-sum">${sm.map(([l,x,bb])=>`<div${bb?' class="b"':''}><dt>${l}</dt><dd>${fmt(x,2)}</dd></div>`).join('')}<div class="w"><dt>ตัวอักษร</dt><dd>(${esc(bahtText(Math.abs(sm[sm.length-1][1])))})</dd></div></dl>
  <div class="row ad-act"><button type="button" class="btn pri" data-a="print" data-k="adoc" data-id="${e.id}">🖨 พิมพ์ / PDF</button>
    ${adSees()?(adLive(e)?`<button type="button" class="btn" data-a="adVoid" data-id="${e.id}">ยกเลิกเอกสาร</button>`:`<button type="button" class="btn" data-a="adVoid" data-id="${e.id}">นำกลับมาใช้</button>`)+`<span class="sp"></span><button type="button" class="btn ghost del" data-a="adDel" data-id="${e.id}">ลบ</button>`:''}</div></section>`}
function adPage(){adEnsure();const A=CO().adocs,k=AD_K[S.sel.adk]?S.sel.adk:'pv';S.sel.adk=k;const e=A.find(x=>x.id===S.sel.adoc);if(e&&e.kind!==k)S.sel.adk=e.kind;const kk=S.sel.adk;
  return `<div class="ad-kinds">${AD_ORD.map(x=>`<button type="button" class="ad-kd${x===kk?' on':''}" data-a="adK" data-k="${x}"><span>${AD_K[x].ic}</span><b>${AD_K[x].t}</b><small>${AD_K[x].d}</small><i>${A.filter(y=>y.kind===x&&adLive(y)).length}</i></button>`).join('')}</div>
  ${e?adEditor(e):''}
  <section class="card"><h2><span>${AD_K[kk].t}</span><small>${AD_K[kk].d} · เลขที่ ${AD_K[kk].pre}xxx</small><span class="sp"></span>${adSees()?`<button type="button" class="btn sm pri" data-a="add" data-c="co.adocs" data-sel="adoc">+ ${AD_K[kk].t}ใหม่</button>`:''}</h2>${adList(kk)}
  <p class="hint" style="margin-top:8px">${{cn:'ใบลดหนี้ลดภาษีขายในเดือนที่ออก (รายงานภาษีขาย) · ใช้เมื่อคืนสินค้า ลดราคา หรือคิดเงินเกินตามใบกำกับภาษีที่ออกไปแล้ว',dn:'ใบเพิ่มหนี้เพิ่มภาษีขายในเดือนที่ออก · ใช้เมื่อเพิ่มราคาหรือคิดเงินขาดจากใบกำกับภาษีที่ออกไปแล้ว',
    rl:'ใช้กับรายจ่ายที่ไม่มีใบเสร็จ เช่น ค่ารถรับจ้าง ค่าแรงรายวัน ร้านค้าข้างทาง · ถ้าเลือกโครงการ ยอดจะลงค่าใช้จ่ายอื่นของโครงการ',rv:'ให้ผู้รับเงินเซ็นรับและแนบสำเนาบัตรประชาชน · หัก ณ ที่จ่ายแล้วจะอยู่ใน ภ.ง.ด.3 และพิมพ์ 50 ทวิ ได้ที่แท็บภาษีหัก ณ ที่จ่าย',
    pv:'ติ๊ก VAT แล้วจะเข้ารายงานภาษีซื้อ หัก ณ ที่จ่ายแล้วจะเข้า ภ.ง.ด.3/53 · ถ้าเลือกโครงการ ยอดจะลงค่าใช้จ่ายอื่นของโครงการ',cb:'บิลเงินสดเข้ารายงานเงินสดรับ-จ่าย',br:'ใช้ตอนผู้ขายหรือผู้รับเหมามาวางบิล นัดวันชำระเงิน แล้วให้ผู้วางบิลเก็บสำเนาไว้'}[kk]}</p></section>`}
ACT.adK=b=>{S.sel.adk=b.dataset.k;const e=adCur();if(e&&e.kind!==b.dataset.k)S.sel.adoc='';render()};
{const f=ACT.add;ACT.add=b=>{if(b&&b.dataset&&b.dataset.c==='co.adocs'){adEnsure()}const r=f(b);if(b&&b.dataset&&b.dataset.c==='co.adocs')setTimeout(()=>{const d=document.querySelector('.ad-doc');if(d)d.scrollIntoView({behavior:'smooth',block:'start'})},30);return r}}
ACT.adVoid=b=>{const e=(CO().adocs||[]).find(x=>x.id===b.dataset.id);if(!e||!adSees())return;
  if(adLive(e)){const why=prompt(`ยกเลิก ${e.no}? เลขที่เดิมจะถูกเก็บไว้และไม่นับในรายงาน\nเหตุผล:`,'');if(why==null)return;e.st='void';e.voidWhy=why.trim();e.voidAt=today();e.voidBy=whoName()}else{e.st='ok';delete e.voidWhy}save();render()};
ACT.adDel=b=>{const A=CO().adocs||[],e=A.find(x=>x.id===b.dataset.id);if(!e||!adSees())return;if(!confirm(`ลบ ${e.no} ทิ้ง? ถ้าเคยส่งเอกสารนี้ไปแล้ว ควรกด “ยกเลิกเอกสาร” แทน เพื่อเก็บเลขที่ไว้`))return;A.splice(A.indexOf(e),1);S.sel.adoc='';save();render()};

/* ---- the printouts ---- */
const AD_CSS=`<style>#print .adp{font-size:12.5px;line-height:1.45}#print .adp+.adp{break-before:page;page-break-before:always}
#print .adp-cp{text-align:right;font-weight:700;letter-spacing:.06em;font-size:12px;margin:-4px 0 4px}
#print .adp-pt{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;border:1px solid #999;border-radius:6px;padding:7px 10px;margin:0 0 8px}#print .adp-pt .w{grid-column:1/-1}
#print .adp-pt span{color:#555;font-size:11px;display:block}#print .adp-pt b{font-weight:600}
#print table.adp-t{width:100%;border-collapse:collapse;font-size:12px}#print table.adp-t th{background:#eef3f4!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print table.adp-t td,#print table.adp-t th{border:1px solid #999;padding:4px 6px}#print .adp-t .r{text-align:right;white-space:nowrap}#print .adp-t .c{text-align:center}
#print .adp-s{display:grid;grid-template-columns:1fr 78mm;gap:12px;margin-top:6px;align-items:start}#print .adp-wd{border:1px solid #999;border-radius:6px;padding:6px 10px;background:#f6f8f8;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#print .adp-s dl{margin:0;border:1px solid #999;border-radius:6px;overflow:hidden}#print .adp-s dl>div{display:flex;justify-content:space-between;padding:3px 8px;border-bottom:1px solid #ddd}#print .adp-s dl>div:last-child{border-bottom:0}
#print .adp-s dl>div.b{font-weight:700;background:#eef3f4;-webkit-print-color-adjust:exact;print-color-adjust:exact}#print .adp-s dt{margin:0}#print .adp-s dd{margin:0;text-align:right}
#print .adp-note{border:1px dashed #999;border-radius:6px;padding:6px 10px;margin-top:8px}#print .adp-ck{display:inline-block;width:3.4mm;height:3.4mm;border:1px solid #000;margin:0 4px 0 10px;vertical-align:-1px;text-align:center;line-height:3.2mm;font-size:10px;font-weight:700}
#print .adp-sg{display:grid;gap:0;border:1px solid #999;margin-top:14px;page-break-inside:avoid;break-inside:avoid}#print .adp-sg>div{border-right:1px solid #999;padding:26px 6px 6px;text-align:center;font-size:11.5px}#print .adp-sg>div:last-child{border-right:0}
#print .adp-sg p{margin:0}#print .adp-l{border-bottom:1px dotted #000;min-height:16px;margin:0 6px 2px!important}#print .adp-sg b{display:block;margin:2px 0}
#print .adp-void{border:2px solid #c0392b;color:#c0392b;font-weight:700;text-align:center;padding:4px;margin-bottom:8px;letter-spacing:.1em}
#print .adp-body{margin:0 0 8px;text-indent:2em}
</style>`;
const adSg=(L,names)=>`<div class="adp-sg" style="grid-template-columns:repeat(${L.length},1fr)">${L.map((l,i)=>`<div><p class="adp-l">&nbsp;</p><p>( ${names&&names[i]?esc(names[i]):'..............................'} )</p><b>${l}</b><p>วันที่ ........./........./.........</p></div>`).join('')}</div>`;
const adBox=on=>`<span class="adp-ck">${on?'✓':''}</span>`;
const adPayLine=e=>`ชำระโดย${AD_PAY.map(([k,l])=>`${adBox(e.m===k)}${l}`).join('')}${e.bank?` &nbsp; ธนาคาร ${esc(e.bank)}`:''}${e.m==='chq'?` &nbsp; เช็คเลขที่ ${esc(e.chq||'..........')} ลงวันที่ ${okD(e.chqDate)?thDL(e.chqDate):'..........'}`:''}`;
function adDoc(e,copy){const k=e.kind,K=AD_K[k],t=adTot(e),C=CO(),p=DB.projects[e.proj],J=p&&typeof pjJob==='function'?pjJob(p):null;
  const pj=p?(J&&J.pj?[['โครงการ',esc(J.pj)],['งาน',esc(J.job)]]:[['โครงการ',esc(p.name)]]):[];
  const ex=[['วันที่',thDL(e.date)],...pj];if(k==='cn'||k==='dn')ex.push(['อ้างอิงใบกำกับภาษี',`${esc(e.refNo||'–')}${okD(e.refDate)?' ลงวันที่ '+thDL(e.refDate):''}`]);if(k==='br'&&okD(e.payDate))ex.push(['นัดชำระเงิน',thDL(e.payDate)]);
  let h=ohead(`${K.t} ${e.no}`,'',ex);
  const party=(rows)=>`<div class="adp-pt">${rows.filter(Boolean).map(([l,v,w])=>`<div${w?' class="w"':''}><span>${l}</span><b>${v||'&nbsp;'}</b></div>`).join('')}</div>`;
  if(k==='cn'||k==='dn'||k==='cb')h+=party([['ผู้ซื้อ / ลูกค้า',esc(e.cname)+(e.cbranch?` (${esc(e.cbranch)})`:''),1],['ที่อยู่',esc(e.caddr),1],['เลขประจำตัวผู้เสียภาษี',esc(e.ctax)],k==='cb'?['รับชำระโดย',esc((AD_PAY.find(x=>x[0]===e.m)||['',''])[1])]:['ผู้ขาย',`${esc(C.name||'')}${C.branch?` (${esc(C.branch)})`:''}`]]);
  if(k==='rv'||k==='pv')h+=party([[k==='rv'?'ผู้รับเงิน':'จ่ายให้',esc(e.pname),1],['ที่อยู่',esc(e.paddr),1],[k==='rv'?'เลขประจำตัวประชาชน':'เลขประจำตัวผู้เสียภาษี',esc(e.ptax)],e.phone?['โทร',esc(e.phone)]:k==='pv'&&e.vat?['ใบกำกับภาษีของผู้ขาย',esc(e.taxNo)]:null]);
  if(k==='br')h+=party([['ผู้วางบิล',esc(e.vname),1],['ที่อยู่',esc(e.vaddr),1],['เลขประจำตัวผู้เสียภาษี',esc(e.vtax)],['นัดชำระเงิน',okD(e.payDate)?thDL(e.payDate):'']]);
  if(k==='rl'){const s=stf(e.staff);h+=`<p class="adp-body">ข้าพเจ้า <b>${esc(s.name||'..............................')}</b> ตำแหน่ง <b>${esc(e.pos||'..............')}</b> ขอรับรองว่า ได้จ่ายเงินในนามของ <b>${esc(C.name||'')}</b> ไปตามรายการข้างล่างนี้ ซึ่งไม่อาจเรียกเก็บใบเสร็จรับเงินจากผู้รับได้</p>`}
  if(k==='rv')h+=`<p class="adp-body">ข้าพเจ้า <b>${esc(e.pname||'..............................')}</b> ได้รับเงินจาก <b>${esc(C.name||'')}</b> ตามรายการต่อไปนี้</p>`;
  if(k==='br')h+=`<p class="adp-body">${esc(C.name||'')} ได้รับใบแจ้งหนี้ / ใบวางบิลจาก <b>${esc(e.vname||'')}</b> ไว้เพื่อตรวจสอบและชำระเงิน ตามรายการต่อไปนี้</p>`;
  const L=e.adl||[],r2=v=>fmt(v,2);
  const th=k==='rl'?['ลำดับ','วัน เดือน ปี','รายละเอียดรายจ่าย','จำนวนเงิน','หมายเหตุ']:k==='cb'?['ลำดับ','รายการ','จำนวน','หน่วย','ราคาต่อหน่วย','จำนวนเงิน']:k==='br'?['ลำดับ','เลขที่ใบแจ้งหนี้','ลงวันที่','ครบกำหนด','รายละเอียด','จำนวนเงิน']:['ลำดับ',k==='cn'||k==='dn'?`รายการที่${k==='cn'?'ลด':'เพิ่ม'}`:'รายการ','จำนวนเงิน'];
  const tr=(x,i)=>k==='rl'?`<td class="c">${i+1}</td><td class="c">${thD(x.d)}</td><td>${esc(x.desc||'')}</td><td class="r">${r2(x.amt)}</td><td>${esc(x.note||'')}</td>`
    :k==='cb'?`<td class="c">${i+1}</td><td>${esc(x.desc||'')}</td><td class="r">${fmtq(x.qty)}</td><td class="c">${esc(x.unit||'')}</td><td class="r">${r2(x.price)}</td><td class="r">${r2(n(x.qty)*n(x.price))}</td>`
    :k==='br'?`<td class="c">${i+1}</td><td>${esc(x.ref||'')}</td><td class="c">${thD(x.d)}</td><td class="c">${thD(x.due)}</td><td>${esc(x.desc||'')}</td><td class="r">${r2(x.amt)}</td>`
    :`<td class="c" style="width:12mm">${i+1}</td><td>${esc(x.desc||'')}</td><td class="r" style="width:34mm">${r2(x.amt)}</td>`;
  const pad=Math.max(0,(k==='cn'||k==='dn'?4:6)-L.length);
  h+=`<table class="adp-t"><thead><tr>${th.map((x,i)=>`<th${i===th.length-1&&k!=='rl'||x==='จำนวนเงิน'?' class="r"':''}>${x}</th>`).join('')}</tr></thead><tbody>${L.map((x,i)=>`<tr>${tr(x,i)}</tr>`).join('')}${Array.from({length:pad},()=>`<tr>${th.map(()=>'<td>&nbsp;</td>').join('')}</tr>`).join('')}</tbody></table>`;
  const sm=[];if(k==='cn'||k==='dn')sm.push(['มูลค่าสินค้า/บริการตามใบกำกับภาษีเดิม',t.orig],['มูลค่าที่ถูกต้อง',t.corr],[`ผลต่าง`,t.base],['ภาษีมูลค่าเพิ่ม 7%',t.vat],[`รวม${k==='cn'?'ลด':'เพิ่ม'}หนี้ทั้งสิ้น`,t.base+t.vat,1]);
  else{sm.push(['รวมเงิน',t.base]);if(t.vat)sm.push(['ภาษีมูลค่าเพิ่ม 7%',t.vat]);if(t.wht)sm.push([`หัก ณ ที่จ่าย ${fmtq(e.whtp)}%`,-t.wht]);sm.push([k==='br'?'รวมยอดวางบิล':k==='cb'?'รวมเงินที่รับ':k==='rl'?'รวมเงินที่จ่าย':k==='rv'?'รับเงินสุทธิ':'จ่ายสุทธิ',t.net,1])}
  const last=sm[sm.length-1][1];
  h+=`<div class="adp-s"><div><div class="adp-wd"><span style="font-size:11px;color:#555">จำนวนเงิน (ตัวอักษร)</span><br><b>(${esc(bahtText(Math.abs(last)))})</b></div>
    ${k==='cn'||k==='dn'?`<div class="adp-note"><b>เหตุที่${k==='cn'?'ลด':'เพิ่ม'}หนี้:</b> ${esc(e.reason||'')}</div>`:''}
    ${k==='rv'||k==='pv'?`<div class="adp-note">${adPayLine(e)}</div>`:''}${k==='rv'?'<div class="adp-note" style="border-style:solid">แนบ: สำเนาบัตรประชาชนของผู้รับเงิน พร้อมลงชื่อรับรองสำเนาถูกต้อง</div>':''}</div>
    <dl>${sm.map(([l,v,b])=>`<div${b?' class="b"':''}><dt>${l}</dt><dd>${fmt(v,2)}</dd></div>`).join('')}</dl></div>`;
  const sg={cn:[['ผู้รับเอกสาร (ลูกค้า)','ผู้มีอำนาจลงนาม'],[e.cname,'']],dn:[['ผู้รับเอกสาร (ลูกค้า)','ผู้มีอำนาจลงนาม'],[e.cname,'']],rl:[['ผู้รับรองการจ่าย','ผู้อนุมัติ'],[stf(e.staff).name,'']],
    rv:[['ผู้รับเงิน','ผู้จ่ายเงิน','ผู้อนุมัติ'],[e.pname,'','']],pv:[['ผู้จัดทำ','ผู้ตรวจสอบ','ผู้อนุมัติ','ผู้รับเงิน'],['','','',e.pname]],cb:[['ผู้รับเงิน','ลูกค้า'],['',e.cname]],br:[['ผู้รับวางบิล','ผู้วางบิล'],[e.rcvBy,'']]}[k];
  h+=adSg(sg[0],sg[1]);
  return `<div class="adp" data-doc-name="${esc([K.t,e.no,adPayee(e)].filter(Boolean).join(' '))}">${copy?`<div class="adp-cp">${copy}</div>`:''}${adLive(e)?'':`<div class="adp-void">ยกเลิกแล้ว ${okD(e.voidAt)?thDL(e.voidAt):''}${e.voidWhy?' · '+esc(e.voidWhy):''}</div>`}${h}</div>`}
PRINT.adoc=id=>{const e=(CO().adocs||[]).find(x=>x.id===id);if(!e)return '';return AD_CSS+(e.kind==='cn'||e.kind==='dn'||e.kind==='cb'||e.kind==='br'?adDoc(e,'ต้นฉบับ')+adDoc(e,'สำเนา'):adDoc(e,''))};

/* ---- เงินสดรับ-จ่าย: the month's money in and out that PM knows about ---- */
function cbkRows(m){const R=[],add=(date,no,desc,pj,inn,out,src)=>{if(!okD(date)||ym(date)!==m||!(n(inn)||n(out)))return;R.push({date,no:no||'',desc:desc||'',pj:pj||'',inn:adR(inn),out:adR(out),src})};
  projects().forEach(p=>withP(p,()=>{
    (p.bills||[]).filter(b=>b.status!=='draft').forEach(b=>{const cu=custName(p.info.cust)||p.info.client||'';billRcList(b).forEach(x=>add(x.date,b.no,`รับเงินตามใบแจ้งหนี้ ${cu}`,p.name,x.amt,0,'ลูกหนี้'))});
    (p.pos||[]).filter(po=>po.paid).forEach(po=>add(po.paidDate||po.date,po.no,`จ่ายค่าสินค้า ${vName(po.vid)}`,p.name,0,poTotal(po).t,'เจ้าหนี้'));
    (p.spay||[]).filter(x=>typeof spsPaid!=='function'||spsPaid(x)).forEach(x=>add(x.paidAt||x.date,x.pvNo||'',`จ่ายผู้รับเหมาช่วง ${subName(x.sub)} ${x.desc||''}`,p.name,0,payCalc(x).net,'ผู้รับเหมาช่วง'));
    (p.costs||[]).forEach(x=>add(x.date,x.ref||'',`${x.desc||''}${x.who?' · '+x.who:''}`,p.name,0,payCalc(x).net,'ค่าใช้จ่ายโครงการ'))}));
  (DB.co.adocs||[]).filter(e=>adLive(e)&&adIn(e)).forEach(e=>{const t=adTot(e);if(e.kind==='cb')add(e.date,e.no,`ขายสด ${e.cname||''}`,(DB.projects[e.proj]||{}).name,t.net,0,'บิลเงินสด');
    if(['rl','rv','pv'].includes(e.kind)&&!e.proj)add(e.date,e.no,`${AD_K[e.kind].t} ${adPayee(e)} ${adWhat(e)}`,'',0,t.net,AD_K[e.kind].t)});
  (typeof acNarrow!=='undefined'&&acNarrow?[]:DB.co.payrun||[]).filter(r=>r.status==='locked'&&r.rows&&r.m===m).forEach(r=>{const d=iso(new Date(+m.slice(0,4),+m.slice(5,7),0));add(r.payDate||d,'',`เงินเดือนพนักงาน ${r.rows.length} คน (โอนสุทธิ)`,'',0,sum(r.rows,x=>n(x.net)),'เงินเดือน')});
  return R.sort((a,b)=>String(a.date).localeCompare(String(b.date))||(b.inn-a.inn))}
function cbkPage(){adEnsure();const m=S.sel.vatm||ym(today()),R=cbkRows(m),C=CO(),o=C.cbk[m]=C.cbk[m]||{open:''},mo=pd(m+'-01').toLocaleDateString('th-TH',{month:'long',year:'numeric'});
  let bal=n(o.open);const L=R.map(r=>(bal=adR(bal+r.inn-r.out),Object.assign({bal},r)));
  const cols=[{h:'วันที่',f:r=>thD(r.date),tv:r=>r.date},{h:'เลขที่เอกสาร',f:r=>esc(r.no),tv:r=>r.no},{h:'รายการ',f:r=>`${esc(r.desc)}${r.pj?`<br><small class="muted">${esc(r.pj)}</small>`:''}`,tv:r=>r.desc+(r.pj?' · '+r.pj:'')},{h:'ที่มา',f:r=>`<small>${esc(r.src)}</small>`,tv:r=>r.src},
    {h:'รับ',r:1,f:r=>r.inn?fmt(r.inn,2):'',tv:r=>r.inn?r.inn.toFixed(2):''},{h:'จ่าย',r:1,f:r=>r.out?fmt(r.out,2):'',tv:r=>r.out?r.out.toFixed(2):''},{h:'คงเหลือ',r:1,f:r=>`<b${r.bal<0?' style="color:var(--danger)"':''}>${fmt(r.bal,2)}</b>`,tv:r=>r.bal.toFixed(2)}];
  TABLES.cbk={rows:()=>L,cols:cols.map(c=>Object.assign({t:'calc'},c))};
  const ti=sum(R,r=>r.inn),to=sum(R,r=>r.out);
  return `<div class="row" style="margin-bottom:-4px"><button type="button" class="btn sm" data-a="vatM" data-d="-1">‹ เดือนก่อน</button><b style="font-family:var(--f-display);font-size:16px">${mo}</b><button type="button" class="btn sm" data-a="vatM" data-d="1">เดือนถัดไป ›</button><span class="sp" style="flex:1"></span><button type="button" class="btn sm" data-a="print" data-k="cbk" data-id="${m}">🖨 พิมพ์รายงาน</button></div>
  <dl class="stats"><div><dt>ยอดยกมา</dt><dd><input class="r" inputmode="decimal" data-t="num" data-p="co.cbk.${m}.open" value="${esc(o.open)}" placeholder="0" style="font-size:18px;max-width:160px" aria-label="ยอดยกมา"></dd></div><div><dt>รับ</dt><dd>${fmt(ti,2)}</dd></div><div><dt>จ่าย</dt><dd>${fmt(to,2)}</dd></div><div><dt>คงเหลือยกไป</dt><dd${bal<0?' style="color:var(--danger)"':''}>${fmt(bal,2)}</dd></div></dl>
  <section class="card"><h2><span>รายงานเงินสดรับ-จ่าย</span><small>เงินที่รับและจ่ายจริงที่บันทึกใน PM ของเดือนนี้ เรียงตามวันที่ · ใส่ยอดยกมาเองเดือนละครั้ง</small><span class="sp"></span>${copyBtn('cbk')}</h2>
  <div class="tw"><table><thead><tr>${cols.map(c=>`<th class="${c.r?'r':''}">${c.h}</th>`).join('')}</tr></thead><tbody><tr><td colspan="6"><b>ยอดยกมา</b></td><td class="r"><b>${fmt(n(o.open),2)}</b></td></tr>
  ${L.length?L.map(r=>`<tr>${cols.map(c=>`<td class="${c.r?'r':''}">${c.f(r)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="7" class="empty">ไม่มีรายการรับจ่ายในเดือนนี้</td></tr>`}
  <tr class="tot"><td colspan="4">รวม ${L.length} รายการ</td><td class="r">${fmt(ti,2)}</td><td class="r">${fmt(to,2)}</td><td class="r">${fmt(bal,2)}</td></tr></tbody></table></div>
  <p class="hint" style="margin-top:8px">รวม: รับเงินตามใบแจ้งหนี้ บิลเงินสด จ่ายใบสั่งซื้อที่บันทึกจ่ายแล้ว จ่ายผู้รับเหมาช่วง ค่าใช้จ่ายอื่นของโครงการ (รวมเงินสดย่อย ค่าเดินทาง ใบสำคัญจ่าย) เอกสารการเงินที่ไม่ระบุโครงการ และเงินเดือนที่ล็อกแล้ว · ตรวจกับสมุดบัญชีธนาคารก่อนส่งผู้ทำบัญชี</p></section>`}
PRINT.cbk=m=>{const R=cbkRows(m),o=(CO().cbk||{})[m]||{};let bal=n(o.open);const mo=pd(m+'-01').toLocaleDateString('th-TH',{month:'long',year:'numeric'});
  return AD_CSS+`<div class="adp">${ohead('รายงานเงินสดรับ-จ่าย','',[['ประจำเดือน',mo]])}<table class="adp-t"><thead><tr><th>วันที่</th><th>เลขที่เอกสาร</th><th>รายการ</th><th class="r">รับ</th><th class="r">จ่าย</th><th class="r">คงเหลือ</th></tr></thead><tbody>
  <tr><td></td><td></td><td><b>ยอดยกมา</b></td><td></td><td></td><td class="r"><b>${fmt(bal,2)}</b></td></tr>
  ${R.map(r=>{bal=adR(bal+r.inn-r.out);return `<tr><td class="c">${thD(r.date)}</td><td>${esc(r.no)}</td><td>${esc(r.desc)}${r.pj?` <small>(${esc(r.pj)})</small>`:''}</td><td class="r">${r.inn?fmt(r.inn,2):''}</td><td class="r">${r.out?fmt(r.out,2):''}</td><td class="r">${fmt(bal,2)}</td></tr>`}).join('')}
  <tr><td colspan="3"><b>รวม ${R.length} รายการ</b></td><td class="r"><b>${fmt(sum(R,r=>r.inn),2)}</b></td><td class="r"><b>${fmt(sum(R,r=>r.out),2)}</b></td><td class="r"><b>${fmt(bal,2)}</b></td></tr></tbody></table>
  ${adSg(['ผู้จัดทำ','ผู้ตรวจสอบ'])}</div>`};

/* ---- tabs ---- */
{const sb=subTabs;subTabs=function(k,list){if(k==='acct'&&!list.some(x=>x[0]==='adoc')){const i=list.findIndex(x=>x[0]==='wht');const add=[['adoc','เอกสารการเงิน'],['cbk','เงินสดรับ-จ่าย']];
  list=i<0?[...list,...add]:[...list.slice(0,i+1),...add,...list.slice(i+1)]}return sb(k,list)}}
{const f=CVIEWS.acct;CVIEWS.acct=()=>{const s=S.sub.acct;if(s!=='adoc'&&s!=='cbk')return f();
  const {html}=subTabs('acct',[['ar','ลูกหนี้ (เงินรับ)'],['bn','ใบวางบิล'],['ap','เจ้าหนี้ (เงินจ่าย)'],['cf','กระแสเงินสด'],['vat','ภาษีซื้อ-ภาษีขาย'],['wht','ภาษีหัก ณ ที่จ่าย']]);return html+(s==='adoc'?adPage():cbkPage())}}
if(typeof SBSUB!=='undefined'&&SBSUB['co.acct']&&!/\badoc=/.test(SBSUB['co.acct']))SBSUB['co.acct']=SBSUB['co.acct'].replace(/(wht=[^|]*)/,'$1|adoc=เอกสารการเงิน|cbk=เงินสดรับ-จ่าย');
if(typeof SBKW!=='undefined'){SBKW['co.acct.adoc']='เอกสารการเงิน ใบลดหนี้ credit note ใบเพิ่มหนี้ debit note ใบรับรองแทนใบเสร็จ ไม่มีใบเสร็จ ใบสำคัญรับเงิน ใบสำคัญจ่าย payment voucher บิลเงินสด cash sale ใบรับวางบิล รับวางบิล';
  SBKW['co.acct.cbk']='รายงานเงินสดรับจ่าย เงินสดรับ-จ่าย สมุดเงินสด cash book ยอดยกมา'}
document.head.insertAdjacentHTML('beforeend',`<style>
.ad-kinds{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin-bottom:12px}
.ad-kd{position:relative;display:grid;grid-template-columns:auto 1fr;gap:0 8px;text-align:left;border:1px solid var(--line,#d9e2e4);background:var(--card,#fff);border-radius:12px;padding:10px 12px;cursor:pointer;font:inherit;color:inherit}
.ad-kd span{grid-row:1/3;font-size:20px;line-height:1.2}.ad-kd b{font-size:14px}.ad-kd small{color:var(--muted);font-size:11.5px;line-height:1.3}
.ad-kd i{position:absolute;top:6px;right:8px;font-style:normal;font-size:11px;color:var(--muted);background:var(--bg2,#eef3f4);border-radius:10px;padding:0 7px}
.ad-kd.on{border-color:var(--acc,#3F8C96);box-shadow:0 0 0 2px color-mix(in srgb,var(--acc,#3F8C96) 25%,transparent)}
.ad-doc .ad-hd{display:flex;align-items:center;gap:14px;flex-wrap:wrap;border-bottom:1px solid var(--line,#d9e2e4);padding-bottom:10px;margin-bottom:10px;position:relative}
.ad-hd h2{margin:0;font-size:20px}.ad-hd small{color:var(--muted)}.ad-dt{margin-left:auto}.ad-big{text-align:right}.ad-big small{display:block;color:var(--muted);font-size:11.5px}.ad-big b{font-size:22px}.ad-big span{font-size:12px;color:var(--muted);margin-left:4px}
.ad-x{border:0;background:none;font-size:16px;cursor:pointer;color:var(--muted)}
.ad-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px 12px}.ad-fl{display:grid;gap:3px;font-size:13px}.ad-fl>span{color:var(--muted);font-size:12px}.ad-fl.w{grid-column:span 2}
.ad-fl textarea{min-height:40px}.ad-ck{display:flex;align-items:center;gap:6px;font-size:13px;margin-top:18px}.ad-ck input{width:auto}.ad-ro{padding:6px 0}
.ad-sh{font-size:15px;margin:14px 0 6px}.ad-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px;margin:10px 0 0}.ad-sum>div{background:var(--bg2,#eef3f4);border-radius:8px;padding:6px 10px}.ad-sum dt{font-size:11.5px;color:var(--muted)}.ad-sum dd{margin:0;font-weight:600}
.ad-sum>div.b{background:color-mix(in srgb,var(--acc,#3F8C96) 14%,transparent)}.ad-sum>div.w{grid-column:1/-1}.ad-act{margin-top:12px}
.ad-warn{background:#fff4e0;color:#8a5300;border-radius:8px;padding:6px 10px;margin:0 0 10px;font-size:13px}
tr.ad-on td{background:color-mix(in srgb,var(--acc,#3F8C96) 9%,transparent)}tr.ad-void td{color:var(--muted);text-decoration:line-through}tr.ad-void td:last-child{text-decoration:none}
@media (max-width:700px){.ad-fl.w{grid-column:auto}}
</style>`);
