/* ---------- 4.99.150 ใบเสนอราคา › แดชบอร์ด: totals and charts (user: "เพิ่มแดชบอร์ดสรุปยอดและกราฟสวยๆดีไหม",
   "แยกยอดร่าง ส่งลูกค้าแล้ว ได้งานแล้วอะไรประมาณนี้") ----------
   1. A row of cards above the quotation list, in every ดูแบบ: ทั้งหมด, ร่าง, ส่งลูกค้าแล้ว, ได้งาน, ไม่ได้งาน (count and value before
      VAT, share of the value), then อัตราได้งาน (won of the quotes that reached the customer: sent + won + lost) and the average gross
      profit (Σ(price − cost) / Σ price; and of won quotes). A status card is the สถานะ heading's filter (973): press it to show
      only that status, ทั้งหมด clears it. The cards follow every other filter of the list but not the status one, so all
      statuses stay visible while one is chosen.
   2. ดูแบบ › แดชบอร์ด swaps the list for charts: value (or number of quotes) per month stacked by status, a status ring,
      top customers, quoters and kinds of work (971's word rules) as bars stacked by status, the spread of gross profit %, and
      the biggest open quotes to follow up. A period (ทั้งหมด / ปีนี้ / 12 เดือน / ไตรมาสนี้ / เดือนนี้) narrows the cards and charts.
      Every bar and ring part has a hover / tap note with the numbers. The quote editor below the list is left out there.
   This file is named 989-zz so its wrapper of salesQuote runs after all the others (it removes the list table in that view). */
const QD_ST=[['won','ได้งาน'],['sent','ส่งลูกค้าแล้ว'],['draft','ร่าง'],['lost','ไม่ได้งาน']];
const qdSt=q=>(QST.find(s=>s[0]===q.status)||QST[0])[0];
const qdStL=k=>(QST.find(s=>s[0]===k)||QST[0])[1];
const qdK=v=>{const a=Math.abs(v);return a>=1e6?fmt(v/1e6,a>=1e8?0:1)+' ล้าน':a>=1e3?fmt(v/1e3,0)+' พัน':fmt(v,0)};
const qdPc=(a,b)=>b?fmt(a*100/b,b&&Math.abs(a*100/b)<10?1:0)+'%':'–';
const qdE=s=>esc(String(s)).replace(/\n/g,'&#10;');
// quotes the cards count: every list filter except สถานะ
function qdBase(){const F=qColF(),st=F.st;delete F.st;try{return CO().quotes.filter(qByOk)}finally{if(st)F.st=st}}
const QD_PER=[['all','ทั้งหมด'],['y','ปีนี้'],['12','12 เดือน'],['q','ไตรมาสนี้'],['m','เดือนนี้']];
function qdRange(){const p=QD_PER.some(x=>x[0]===S.qdPer)?S.qdPer:'all',t=today(),m=+t.slice(5,7),y=t.slice(0,4);
  if(p==='y')return [y+'-01',ym(t)];if(p==='12')return [ymAdd(ym(t),-11),ym(t)];if(p==='q'){const s=m-(m-1)%3;return [`${y}-${String(s).padStart(2,'0')}`,ymAdd(`${y}-${String(s).padStart(2,'0')}`,2)]}
  if(p==='m')return [ym(t),ym(t)];return null}
function qdRows(Q,per){const R=per?qdRange():null;
  return Q.map(q=>{const c=qCalc(q);return {q,st:qdSt(q),v:n(c.net),g:n(c.grand),cost:n(c.cost),m:okD(q.date)?ym(q.date):''}}).filter(r=>!R||(r.m&&r.m>=R[0]&&r.m<=R[1]))}
const qdSum=(L,st)=>{const A=st?L.filter(r=>r.st===st):L;return {n:A.length,v:sum(A,r=>r.v),g:sum(A,r=>r.g)}};
// 1. the cards
const QD_IC={all:'<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="2" rx="2"/><path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" stroke-width="2"/>',
  draft:'<path d="M5 19l1-4L16 5l3 3L9 18z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  sent:'<path d="M3 11l18-7-7 18-3-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  won:'<path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  lost:'<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  rate:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>',
  gp:'<path d="M4 18l5-6 4 3 7-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'};
const qdIc=k=>`<span class="qd-ic qd-c-${k}" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18">${QD_IC[k]}</svg></span>`;
function qdStrip(L){const F=qColF(),on=Array.isArray(F.st)&&F.st.length===1?F.st[0]:'',T=qdSum(L);
  const card=(k,lab,x)=>{const act=k==='all'?!Array.isArray(F.st):on===qdStL(k);
    const tip=`${lab}\n${x.n} ใบ\nราคาไม่รวม VAT ${fmt(x.v,0)} บาท\nราคารวม VAT ${fmt(x.g,0)} บาท${k==='all'?'':`\n${qdPc(x.v,T.v)} ของมูลค่าทั้งหมด`}`;
    return `<button type="button" class="qd-k qd-c-${k}${act?' on':''}" data-a="qdSt" data-k="${k}" aria-pressed="${act}" data-qdt="${qdE(tip)}">
      <span class="qd-kh">${qdIc(k)}<span class="qd-kl">${lab}</span></span><span class="qd-kv">${fmt(x.v,0)}</span>
      <span class="qd-ks"><b>${x.n}</b> <span>ใบ</span>${k==='all'?` · <span>รวม VAT</span> ${fmt(x.g,0)}`:` · ${qdPc(x.v,T.v)}`}</span>
      ${k==='all'?'':`<span class="qd-kb" aria-hidden="true"><i style="width:${T.v?Math.max(0,x.v*100/T.v):0}%"></i></span>`}</button>`};
  const W=qdSum(L,'won'),sentEver=L.filter(r=>r.st!=='draft'),sv=sum(sentEver,r=>r.v);
  const P=L.filter(r=>r.v>0),gp=sum(P,r=>r.v-r.cost),pv=sum(P,r=>r.v),PW=P.filter(r=>r.st==='won'),gw=sum(PW,r=>r.v-r.cost),vw=sum(PW,r=>r.v);
  const rateTip=`อัตราได้งาน\nได้งาน ${W.n} จาก ${sentEver.length} ใบที่ส่งลูกค้าแล้ว\nตามมูลค่า ${qdPc(W.v,sv)}`;
  const gpTip=`กำไรขั้นต้นเฉลี่ย\n(ราคา − ต้นทุน) ÷ ราคา ของทุกใบ ${qdPc(gp,pv)}\nเฉพาะงานที่ได้ ${qdPc(gw,vw)}`;
  return `<div class="qd-strip qd-root" role="group" aria-label="สรุปยอดตามสถานะ">${card('all','ทั้งหมด',T)}${['draft','sent','won','lost'].map(k=>card(k,qdStL(k),qdSum(L,k))).join('')}
    <div class="qd-k qd-c-rate qd-ro" data-qdt="${qdE(rateTip)}"><span class="qd-kh">${qdIc('rate')}<span class="qd-kl">อัตราได้งาน</span></span><span class="qd-kv">${qdPc(W.n,sentEver.length)}</span>
      <span class="qd-ks"><span>ได้งาน</span> <b>${W.n}</b> / ${sentEver.length} <span>ใบที่ส่งแล้ว</span></span><span class="qd-kb" aria-hidden="true"><i style="width:${sentEver.length?W.n*100/sentEver.length:0}%"></i></span></div>
    <div class="qd-k qd-c-gp qd-ro" data-qdt="${qdE(gpTip)}"><span class="qd-kh">${qdIc('gp')}<span class="qd-kl">กำไรขั้นต้นเฉลี่ย</span></span><span class="qd-kv${gp<0?' qg-neg':''}">${qdPc(gp,pv)}</span>
      <span class="qd-ks"><span>งานที่ได้</span> <b${gw<0?' class="qg-neg"':''}>${qdPc(gw,vw)}</b></span><span class="qd-kb" aria-hidden="true"><i style="width:${pv?Math.max(0,Math.min(100,gp*100/pv*2)):0}%"></i></span></div></div>`}
ACT.qdSt=b=>{const F=qColF(),k=b.dataset.k;if(k==='all'||(Array.isArray(F.st)&&F.st.length===1&&F.st[0]===qdStL(k)))delete F.st;else F.st=[qdStL(k)];
  if(S.qView==='d')S.qView='';render()};
// 2. the charts
const qdMet=()=>S.qdMet==='n'?'n':'v';
const qdTipSt=(head,L)=>{const T=qdSum(L),m=qdMet();return `${head}\nรวม ${m==='n'?T.n+' ใบ':fmt(T.v,0)+' บาท'}${m==='n'?` · ${fmt(T.v,0)} บาท`:` · ${T.n} ใบ`}`+QD_ST.map(([k,l])=>{const x=qdSum(L,k);return x.n?`\n${l}: ${x.n} ใบ · ${fmt(x.v,0)} บาท`:''}).join('')};
const qdVal=(L,st)=>{const x=qdSum(L,st);return qdMet()==='n'?x.n:x.v};
const qdFmt=v=>qdMet()==='n'?fmt(v,0):qdK(v);
// value per month, stacked by status
// round gridlines: 1, 2, 2.5 or 5 × 10ⁿ apart, whole numbers when counting quotes
const qdTicks=v=>{const raw=Math.max(v,1e-9)/4,p=10**Math.floor(Math.log10(raw));let st=[1,2,2.5,5,10].map(x=>x*p).find(x=>x>=raw-1e-9);if(qdMet()==='n')st=Math.max(1,Math.ceil(st));
  const top=Math.max(st,Math.ceil(v/st-1e-9)*st),T=[];for(let x=st;x<=top+st/1e3;x+=st)T.push(x);return {top,T}};
function qdMonths(L){let R=qdRange();if(!R){const M=L.map(r=>r.m).filter(Boolean).sort();if(!M.length)return '';R=[M[0],M[M.length-1]>ym(today())?M[M.length-1]:ym(today())];if(ymAdd(R[0],23)<R[1])R[0]=ymAdd(R[1],-23)}
  const ms=[];for(let m=R[0];m<=R[1]&&ms.length<36;m=ymAdd(m,1))ms.push(m);
  const C=ms.map(m=>{const A=L.filter(r=>r.m===m);return {m,A,t:qdVal(A)}}),{top:mx,T:gl}=qdTicks(Math.max(...C.map(c=>c.t)));
  return `<div class="qd-col-ch" style="--qd-n:${ms.length}"><div class="qd-gl" aria-hidden="true">${gl.map(v=>`<span style="bottom:${v/mx*100}%"><em>${qdFmt(v)}</em></span>`).join('')}<span class="qd-base" style="bottom:0"></span></div>
    <div class="qd-cols">${C.map(c=>`<div class="qd-col" tabindex="0" data-qdt="${qdE(qdTipSt(thM(c.m),c.A))}" aria-label="${qdE(qdTipSt(thM(c.m),c.A))}">
      <div class="qd-stk" style="height:${c.t/mx*100}%">${c.t&&ms.length<=14?`<b class="qd-top">${qdFmt(c.t)}</b>`:''}${QD_ST.map(([k])=>{const v=qdVal(c.A,k);return v?`<i class="qd-seg qd-c-${k}" style="flex:${v} 0 0"></i>`:''}).join('')}</div>
      <span class="qd-xl">${thM(c.m)}</span></div>`).join('')}</div></div>`}
// status ring
function qdRing(L){const m=qdMet(),T=m==='n'?L.length:sum(L,r=>r.v),R=70,C=2*Math.PI*R;let off=0;
  const segs=QD_ST.map(([k,l])=>{const v=qdVal(L,k);if(!v||!T)return '';const len=v/T*C,g=len>6?3:0,s=`<circle class="qd-arc qd-c-${k}" r="${R}" cx="100" cy="100" stroke-dasharray="${Math.max(.5,len-g)} ${C}" stroke-dashoffset="${-off}" tabindex="0" data-qdt="${qdE(`${l}\n${qdSum(L,k).n} ใบ · ${fmt(qdSum(L,k).v,0)} บาท\n${qdPc(v,T)} ของ${m==='n'?'จำนวนใบ':'มูลค่า'}`)}"/>`;off+=len;return s}).join('');
  return `<div class="qd-ring"><svg viewBox="0 0 200 200" role="img" aria-label="สัดส่วนตามสถานะ"><defs><radialGradient id="qdShine" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <circle r="${R}" cx="100" cy="100" class="qd-arc-bg"/><g transform="rotate(-90 100 100)" class="qd-arcs">${segs}</g><circle r="${R+15}" cx="100" cy="100" fill="url(#qdShine)" pointer-events="none" opacity=".55"/>
    <text x="100" y="96" class="qd-rv">${m==='n'?fmt(T,0):qdK(T)}</text><text x="100" y="118" class="qd-rl">${m==='n'?'ใบเสนอราคา':'บาท ไม่รวม VAT'}</text></svg>
    <table class="qd-lg"><tbody>${QD_ST.map(([k,l])=>{const x=qdSum(L,k);return `<tr><td><span class="qd-sw qd-c-${k}"></span>${l}</td><td class="r"><b>${x.n}</b> <span>ใบ</span></td><td class="r">${fmt(x.v,0)}</td><td class="r muted">${qdPc(qdVal(L,k),T)}</td></tr>`}).join('')}</tbody></table></div>`}
// horizontal bars stacked by status, one per group
function qdBars(L,key,lab,max=8){const M=new Map();L.forEach(r=>{const k=key(r)||'',g=M.get(k)||M.set(k,{k,A:[]}).get(k);g.A.push(r)});
  let G=[...M.values()].map(g=>Object.assign(g,{t:qdVal(g.A)})).sort((a,b)=>b.t-a.t);
  if(G.length>max){const rest=G.slice(max-1);G=G.slice(0,max-1).concat({k:'\u0001',A:rest.flatMap(g=>g.A),t:sum(rest,g=>g.t),more:rest.length})}
  const mx=Math.max(1e-9,...G.map(g=>g.t));if(!G.length)return '<p class="hint">ยังไม่มีข้อมูล</p>';
  return `<div class="qd-hb">${G.map(g=>{const nm=g.more?`อื่น ๆ (${g.more})`:lab(g.k),W=qdSum(g.A,'won'),d=g.A.filter(r=>r.st!=='draft').length;
    return `<div class="qd-hr" tabindex="0" data-qdt="${qdE(qdTipSt(nm,g.A)+(d?`\nอัตราได้งาน ${qdPc(W.n,d)} (${W.n}/${d} ใบที่ส่งแล้ว)`:''))}"><span class="qd-hn" title="${esc(nm)}">${esc(nm)}</span>
      <span class="qd-ht"><span class="qd-hs" style="width:${g.t/mx*100}%">${QD_ST.map(([k])=>{const v=qdVal(g.A,k);return v?`<i class="qd-seg qd-c-${k}" style="flex:${v} 0 0"></i>`:''}).join('')}</span></span>
      <span class="qd-hv"><b>${qdFmt(g.t)}</b>${W.n?` <small class="qd-won">${qdMet()==='n'?W.n:qdK(W.v)} <span>ได้งาน</span></small>`:''}</span></div>`}).join('')}</div>`}
// spread of gross profit %
function qdMargin(L){const P=L.filter(r=>r.v>0),B=[['< 0%',-1e9,0],['0–10%',0,10],['10–20%',10,20],['20–30%',20,30],['30–40%',30,40],['≥ 40%',40,1e9]];
  const C=B.map(([l,a,b])=>{const A=P.filter(r=>{const p=(r.v-r.cost)*100/r.v;return p>=a&&p<b});return {l,A,neg:b<=0}}),mx=Math.max(1,...C.map(c=>c.A.length));
  const gp=sum(P,r=>r.v-r.cost),pv=sum(P,r=>r.v);
  return `<div class="qd-col-ch qd-mg" style="--qd-n:${B.length}"><div class="qd-cols">${C.map((c,i)=>`<div class="qd-col" tabindex="0" data-qdt="${qdE(`กำไรขั้นต้น ${c.l}\n${c.A.length} ใบ${c.A.length?'\n'+c.A.slice(0,8).map(r=>`${r.q.no} · ${fmt((r.v-r.cost)*100/r.v,1)}%`).join('\n')+(c.A.length>8?`\n… อีก ${c.A.length-8} ใบ`:''):''}`)}">
      <div class="qd-stk" style="height:${c.A.length/mx*100}%">${c.A.length?`<b class="qd-top">${c.A.length}</b><i class="qd-seg ${c.neg?'qd-c-lost':'qd-c-mg'}" style="flex:1 0 0;--qd-o:${c.neg?1:.45+i*.11}"></i>`:''}</div>
      <span class="qd-xl">${c.l}</span></div>`).join('')}</div></div>
    <p class="hint qd-note"><span>เฉลี่ยทุกใบ</span> <b${gp<0?' class="qg-neg"':''}>${qdPc(gp,pv)}</b> · <span>จำนวนใบในแต่ละช่วงกำไร</span></p>`}
// open quotes to follow up
function qdFollow(L){const td=today(),A=L.filter(r=>r.st==='draft'||r.st==='sent').sort((a,b)=>b.v-a.v),top=A.slice(0,7);
  if(!top.length)return '<p class="hint">ไม่มีใบเสนอราคาค้าง</p>';
  return `<div class="qd-fl">${top.map(r=>{const exp=addD(r.q.date,n(r.q.valid)),d=okD(exp)?diffD(td,exp):null;
    return `<button type="button" class="qd-fr" data-a="qdOpen" data-id="${r.q.id}"><span class="qd-sw qd-c-${r.st}" aria-hidden="true"></span><b>${esc(r.q.no)}</b><span class="qd-fn">${esc(custName(r.q.cust)||r.q.title||'')}<small>${esc(r.q.title||'')}</small></span>
      <span class="qd-fv">${fmt(r.v,0)}</span>${d==null?'<span></span>':d<0?`<span class="pill bad">หมดอายุ ${-d} วัน</span>`:d<=7?`<span class="pill warn">อีก ${d} วัน</span>`:`<span class="pill">อีก ${d} วัน</span>`}</button>`}).join('')}</div>
    <p class="hint qd-note"><b>${A.length}</b> <span>ใบค้าง</span> · <span>มูลค่ารวม</span> ${fmt(sum(A,r=>r.v),0)} · <button type="button" class="btn sm ghost" data-a="qgView" data-k="a">ดูทั้งหมดในวิเคราะห์ →</button></p>`}
ACT.qdOpen=b=>{S.qView='';S.sel.quote=b.dataset.id;render();setTimeout(()=>{const t=document.querySelector('.q-list tr.sel');if(t)t.scrollIntoView({block:'center'})},60)};
ACT.qdPer=b=>{S.qdPer=b.dataset.k;render()};
ACT.qdMet=b=>{S.qdMet=b.dataset.k;render()};
function qdDash(L){const p=QD_PER.some(x=>x[0]===S.qdPer)?S.qdPer:'all',m=qdMet(),R=qdRange();
  const chip=(a,k,l,on)=>`<button type="button" class="btn sm${on?' pri':''}" data-a="${a}" data-k="${k}" aria-pressed="${on}">${l}</button>`;
  const card=(cls,t,sub,body)=>`<div class="qd-card ${cls}"><h3><span>${t}</span>${sub?`<small>${sub}</small>`:''}</h3>${body}</div>`;
  return `<div class="qd-root qd-dash"><div class="qd-bar"><span class="qg-sw"><small class="muted">ช่วงเวลา</small>${QD_PER.map(([k,l])=>chip('qdPer',k,l,p===k)).join('')}</span>
      <span class="qg-sw"><small class="muted">กราฟแสดง</small>${chip('qdMet','v','มูลค่า',m==='v')}${chip('qdMet','n','จำนวนใบ',m==='n')}</span>
      <span class="qd-leg" aria-label="สีของสถานะ">${QD_ST.map(([k,l])=>`<span><span class="qd-sw qd-c-${k}"></span>${l}</span>`).join('')}</span></div>
    ${R?`<p class="hint qd-note"><span>ช่วง</span> ${thM(R[0])}${R[1]!==R[0]?' – '+thM(R[1]):''} · <b>${L.length}</b> <span>ใบ</span></p>`:''}
    ${qdStrip(L)}
    <div class="qd-grid">${card('qd-w8',m==='n'?'จำนวนใบเสนอราคารายเดือน':'มูลค่าเสนอราคารายเดือน',m==='n'?'แยกตามสถานะ':'บาท ไม่รวม VAT · แยกตามสถานะ',qdMonths(L)||'<p class="hint">ยังไม่มีข้อมูล</p>')}
      ${card('qd-w4','สัดส่วนตามสถานะ','',qdRing(L))}
      ${card('qd-w6','ลูกค้าที่เสนอราคามากที่สุด','',qdBars(L,r=>r.q.cust,k=>custName(k)||'(ไม่ระบุลูกค้า)'))}
      ${card('qd-w6','ผู้เสนอราคา','',qdBars(L,r=>String(r.q.by||'').trim(),k=>k||'(ไม่ระบุ)'))}
      ${card('qd-w4','ประเภทงาน','แยกจากคำในชื่องาน',qdBars(L,r=>siWt(r.q),siWtL))}
      ${card('qd-w4','กำไรขั้นต้น','',qdMargin(L))}
      ${card('qd-w4','ใบเสนอราคาค้าง ตามปิดงาน','ร่างและส่งแล้ว · มูลค่ามากสุด',qdFollow(L))}</div></div>`}
{const f=salesQuote;salesQuote=function(){let h=f.apply(this,arguments);const d=S.qView==='d';
  h=h.replace('<small class="muted">ดูแบบ</small>',`$&<button type="button" class="btn sm${d?' pri':''} qd-vb" data-a="qgView" data-k="d" aria-pressed="${d}"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg> แดชบอร์ด</button>`);
  const i=h.indexOf('<div class="tw"><table class="q-list">');if(i<0)return h;let ins='';
  try{ins=d?qdDash(qdRows(qdBase(),1)):qdStrip(qdRows(qdBase()))}catch(e){ins=`<p class="hint">สรุปยอดไม่ได้: ${esc(e.message)}</p>`}
  if(!d)return h.slice(0,i)+ins+h.slice(i);
  h=h.replace(/(data-a="qgView" data-k="" aria-pressed=")true"/,'$1false"').replace(/class="btn sm pri"( data-a="qgView" data-k="")/,'class="btn sm"$1');
  const j=h.indexOf('</table></div></section>',i);if(j<0)return h;
  return h.slice(0,h.indexOf('<div class="tw"><table class="q-list">'))+ins+'</section>'}}
// hover / tap notes on the cards and charts
{let tip=null;const hide=()=>{if(tip)tip.hidden=true};
  const show=(el,x,y)=>{if(!tip){tip=document.createElement('div');tip.id='qdTip';tip.setAttribute('role','tooltip');document.body.appendChild(tip)}
    const tr=s=>typeof LANG!=='undefined'&&LANG!=='th'&&typeof trS==='function'?trS(s):s;
    tip.innerHTML=el.dataset.qdt.split('\n').map((s,i)=>i?`<div>${esc(tr(s))}</div>`:`<b>${esc(tr(s))}</b>`).join('');tip.hidden=false;
    const w=tip.offsetWidth,hh=tip.offsetHeight;tip.style.left=Math.max(6,Math.min(x+14,innerWidth-w-6))+'px';tip.style.top=Math.max(6,y-hh-12<6?y+18:y-hh-12)+'px'};
  document.addEventListener('mousemove',e=>{const el=e.target.closest&&e.target.closest('[data-qdt]');if(el)show(el,e.clientX,e.clientY);else hide()});
  document.addEventListener('focusin',e=>{const el=e.target.closest&&e.target.closest('[data-qdt]');if(el){const r=el.getBoundingClientRect();show(el,r.left+r.width/2,r.top)}else hide()});
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;const el=e.target.closest&&e.target.closest('[data-qdt]');if(el)show(el,e.clientX,e.clientY);else hide()});
  addEventListener('scroll',hide,true);
  {const r=render;render=function(){hide();return r.apply(this,arguments)}}}
document.head.insertAdjacentHTML('beforeend',`<style>
.qd-root{--qd-won:var(--good);--qd-sent:var(--accent);--qd-draft:var(--muted);--qd-lost:var(--danger);--qd-all:var(--accent-2);--qd-rate:#F59E0B;--qd-gp:#8B5CF6}
:root[data-theme="dark"] .qd-root{--qd-draft:#7C8BA1;--qd-rate:#FBBF24;--qd-gp:#A78BFA}
.qd-c-won{--c:var(--qd-won)}.qd-c-sent{--c:var(--qd-sent)}.qd-c-draft{--c:var(--qd-draft)}.qd-c-lost{--c:var(--qd-lost)}.qd-c-all{--c:var(--qd-all)}.qd-c-rate{--c:var(--qd-rate)}.qd-c-gp,.qd-c-mg{--c:var(--qd-gp)}
.qd-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(168px,1fr));gap:12px;margin:2px 0 14px}
.qd-k{position:relative;display:flex;flex-direction:column;gap:4px;text-align:left;font:inherit;color:var(--ink);cursor:pointer;padding:12px 14px 14px;border-radius:14px;border:1px solid var(--line);
  background:linear-gradient(160deg,color-mix(in srgb,var(--c) 16%,var(--surface)) 0%,var(--surface) 62%);box-shadow:var(--shadow),inset 0 1px 0 rgba(255,255,255,.08);transition:transform .15s,box-shadow .15s,border-color .15s;overflow:hidden;min-width:0}
.qd-k::before{content:"";position:absolute;inset:0 0 auto 0;height:3px;background:linear-gradient(90deg,var(--c),color-mix(in srgb,var(--c) 40%,transparent))}
.qd-k:hover{transform:translateY(-2px);box-shadow:var(--shadow-hi),0 10px 24px -14px var(--c)}.qd-k.qd-ro{cursor:default}
.qd-k.on{border-color:var(--c);box-shadow:var(--shadow-hi),0 0 0 2px color-mix(in srgb,var(--c) 45%,transparent)}
.qd-k:focus-visible{outline:2px solid var(--c);outline-offset:2px}
.qd-kh{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--muted);font-weight:500}.qd-kl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qd-ic{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;flex:none;color:#fff;
  background:radial-gradient(circle at 32% 28%,color-mix(in srgb,var(--c) 45%,#fff) 0%,var(--c) 55%,color-mix(in srgb,var(--c) 70%,#000) 100%);box-shadow:0 4px 10px -3px color-mix(in srgb,var(--c) 70%,transparent),inset 0 -2px 3px rgba(0,0,0,.18)}
.qd-kv{font-family:var(--f-display);font-size:clamp(18px,1.32vw,25px);font-weight:700;letter-spacing:-.01em;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qd-ks{font-size:12.5px;color:var(--muted);line-height:1.45}.qd-ks b{color:var(--ink)}
.qd-kb{height:6px;border-radius:99px;background:var(--line-2);overflow:hidden;margin-top:4px}.qd-kb i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 70%,#fff),var(--c))}
.qd-vb svg{vertical-align:-2px}
.qd-bar{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center;margin:0 0 10px}.qd-leg{display:inline-flex;flex-wrap:wrap;gap:4px 14px;font-size:12.5px;color:var(--muted);margin-left:auto}.qd-leg>span{display:inline-flex;align-items:center;gap:6px}
.qd-sw{display:inline-block;width:11px;height:11px;border-radius:3px;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 65%,#fff),var(--c));flex:none;margin-right:6px;vertical-align:-1px}
.qd-note{margin:-4px 0 10px}.qd-card .qd-note{margin:8px 0 0}
.qd-grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}
.qd-card{grid-column:span 12;border:1px solid var(--line);border-radius:14px;padding:14px 16px 16px;background:linear-gradient(180deg,color-mix(in srgb,var(--accent) 4%,var(--surface)),var(--surface));box-shadow:var(--shadow);min-width:0}
.qd-card h3{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 12px;font-size:15px}.qd-card h3 small{font-weight:400;font-size:12.5px;color:var(--muted)}
@media (min-width:900px){.qd-w8{grid-column:span 8}.qd-w6{grid-column:span 6}.qd-w4{grid-column:span 4}}
@media (min-width:900px) and (max-width:1300px){.qd-w4{grid-column:span 6}.qd-w8{grid-column:span 12}.qd-ring{flex-direction:row}}
.qd-seg{display:block;min-width:0;min-height:0;background:linear-gradient(90deg,color-mix(in srgb,var(--c) 78%,#000) 0%,var(--c) 30%,color-mix(in srgb,var(--c) 72%,#fff) 55%,var(--c) 80%,color-mix(in srgb,var(--c) 82%,#000) 100%);opacity:var(--qd-o,1)}
.qd-col-ch{position:relative;height:300px;padding:18px 0 26px 54px}
.qd-gl span{position:absolute;left:54px;right:0;border-top:1px dashed var(--line)}.qd-gl span.qd-base{border-top:1px solid var(--muted);opacity:.5}.qd-gl{position:absolute;inset:18px 0 26px 0}.qd-gl em{position:absolute;right:calc(100% + 6px);top:-8px;font-style:normal;font-size:11px;color:var(--muted);white-space:nowrap}
.qd-cols{position:relative;display:grid;grid-template-columns:repeat(var(--qd-n),minmax(0,1fr));gap:clamp(3px,1vw,14px);height:100%;align-items:end}
.qd-col{position:relative;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;cursor:default;border-radius:6px}
.qd-col:hover,.qd-col:focus-visible{background:color-mix(in srgb,var(--accent) 7%,transparent);outline:none}
.qd-stk{position:relative;width:min(100%,46px);display:flex;flex-direction:column-reverse;gap:2px;min-height:0;filter:drop-shadow(0 6px 8px rgba(0,0,0,.18))}
.qd-stk .qd-seg:last-of-type{border-radius:5px 5px 0 0}.qd-stk .qd-seg{background:linear-gradient(90deg,color-mix(in srgb,var(--c) 70%,#000) 0%,var(--c) 28%,color-mix(in srgb,var(--c) 68%,#fff) 50%,var(--c) 75%,color-mix(in srgb,var(--c) 80%,#000) 100%)}
.qd-top{position:absolute;bottom:calc(100% + 3px);left:50%;transform:translateX(-50%);font-size:11px;font-weight:600;white-space:nowrap;color:var(--ink)}
.qd-xl{position:absolute;top:100%;margin-top:6px;font-size:11.5px;color:var(--muted);white-space:nowrap}
.qd-mg.qd-col-ch{padding-left:0;height:210px}
.qd-ring{display:flex;flex-direction:column;align-items:center;gap:12px}.qd-ring svg{width:min(220px,100%);height:auto;overflow:visible}
.qd-arc-bg{fill:none;stroke:var(--line-2);stroke-width:30}.qd-arc{fill:none;stroke:var(--c);stroke-width:30;transition:stroke-width .15s;cursor:default;filter:drop-shadow(0 3px 4px rgba(0,0,0,.25))}.qd-arc:hover,.qd-arc:focus-visible{stroke-width:36;outline:none}
.qd-rv{text-anchor:middle;font:700 24px var(--f-display);fill:var(--ink)}.qd-rl{text-anchor:middle;font-size:11.5px;fill:var(--muted)}
.qd-lg{width:100%;font-size:13px;border-collapse:collapse}.qd-lg td{padding:5px 4px;border-bottom:1px solid var(--line-2);white-space:nowrap}.qd-lg td.r{text-align:right}
.qd-hb{display:grid;gap:9px}.qd-hr{display:grid;grid-template-columns:minmax(90px,200px) 1fr minmax(84px,auto);gap:10px;align-items:center;font-size:13px;border-radius:6px;padding:1px 2px}
.qd-hr:hover,.qd-hr:focus-visible{background:color-mix(in srgb,var(--accent) 7%,transparent);outline:none}
.qd-hn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qd-ht{height:18px;border-radius:5px;background:var(--line-2)}
.qd-hs{display:flex;height:100%;gap:2px;border-radius:5px;overflow:hidden;box-shadow:0 4px 8px -4px rgba(0,0,0,.35)}
.qd-hs .qd-seg{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 62%,#fff) 0%,var(--c) 45%,color-mix(in srgb,var(--c) 78%,#000) 100%)}
.qd-hv{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.qd-won{color:var(--good);font-weight:600}
.qd-w4 .qd-hr{grid-template-columns:minmax(80px,140px) 1fr auto}
.qd-fl{display:grid;gap:6px}.qd-fr{display:grid;grid-template-columns:auto auto 1fr auto auto;gap:8px;align-items:center;text-align:left;font:inherit;font-size:13px;color:var(--ink);background:var(--sunk);border:1px solid var(--line-2);border-radius:10px;padding:7px 10px;cursor:pointer}
.qd-fr:hover{border-color:var(--accent)}.qd-fr .qd-sw{margin:0}.qd-fn{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qd-fn small{display:block;color:var(--muted);overflow:hidden;text-overflow:ellipsis}.qd-fv{font-weight:600;font-variant-numeric:tabular-nums}
#qdTip{position:fixed;z-index:9999;pointer-events:none;max-width:320px;padding:8px 11px;border-radius:10px;font-size:12.5px;line-height:1.5;color:var(--ink);background:color-mix(in srgb,var(--surface) 94%,transparent);border:1px solid var(--line);box-shadow:var(--shadow-hi);backdrop-filter:blur(6px)}
#qdTip b{display:block;margin-bottom:2px}
@media (max-width:640px){.qd-strip{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.qd-k{padding:10px 11px 11px}.qd-strip>.qd-k:last-child{grid-column:span 2}.qd-ic{width:26px;height:26px}.qd-kv{font-size:18px}
  .qd-hr,.qd-w4 .qd-hr{grid-template-columns:1fr auto}.qd-hr .qd-ht{grid-column:1/-1;grid-row:2}.qd-col-ch{height:210px;padding-left:44px}.qd-gl span{left:44px}.qd-leg{margin-left:0}
  .qd-fr{grid-template-columns:auto auto 1fr auto}.qd-fr .pill{grid-column:2/-1;justify-self:start}.qd-xl{font-size:10px}.qd-col-ch:not(.qd-mg) .qd-top{display:none}}
@media print{#qdTip{display:none}}
</style>`);
Object.assign(SBKW,{'co.sales.quote':(SBKW['co.sales.quote']||'')+' แดชบอร์ด สรุปยอด กราฟ ยอดร่าง ยอดส่งลูกค้า ยอดได้งาน อัตราได้งาน กำไรเฉลี่ย รายเดือน'});
if(typeof I18N==='object'&&I18N.en&&I18N.en.x)Object.assign(I18N.en.x,{'แดชบอร์ด':'Dashboard','สรุปยอดตามสถานะ':'Totals by status','ทั้งหมด':'All','ใบ':'quotes','รวม VAT':'incl. VAT','อัตราได้งาน':'Win rate',
  'ใบที่ส่งแล้ว':'sent','กำไรขั้นต้นเฉลี่ย':'Avg. gross profit','งานที่ได้':'Won jobs','ช่วงเวลา':'Period','ปีนี้':'This year','12 เดือน':'12 months','ไตรมาสนี้':'This quarter','เดือนนี้':'This month',
  'กราฟแสดง':'Chart shows','มูลค่า':'Value','จำนวนใบ':'Number of quotes','สีของสถานะ':'Status colours','ช่วง':'Period','มูลค่าเสนอราคารายเดือน':'Value quoted per month','จำนวนใบเสนอราคารายเดือน':'Quotes per month',
  'บาท ไม่รวม VAT · แยกตามสถานะ':'Baht before VAT · by status','แยกตามสถานะ':'By status','สัดส่วนตามสถานะ':'Share by status','ใบเสนอราคา':'Quotations','บาท ไม่รวม VAT':'baht before VAT',
  'ลูกค้าที่เสนอราคามากที่สุด':'Top customers','ผู้เสนอราคา':'Quoted by','ประเภทงาน':'Kind of work','แยกจากคำในชื่องาน':'From words in the job title','กำไรขั้นต้น':'Gross profit',
  'ใบเสนอราคาค้าง ตามปิดงาน':'Open quotations to follow up','ร่างและส่งแล้ว · มูลค่ามากสุด':'Drafts and sent · biggest first','ได้งาน':'Won','ใบค้าง':'open','มูลค่ารวม':'Total value',
  'ดูทั้งหมดในวิเคราะห์ →':'See all in Analysis →','ดูแบบ':'View','ตามลูกค้า':'By customer','วิเคราะห์':'Analysis','เฉลี่ยทุกใบ':'Average of all','จำนวนใบในแต่ละช่วงกำไร':'Quotes in each profit band','ไม่มีใบเสนอราคาค้าง':'No open quotations',
  '(ไม่ระบุ)':'(not set)','ราคาไม่รวม VAT':'Price before VAT','ราคารวม VAT':'Price incl. VAT','ของจำนวนใบ':'of quotes','ของมูลค่า':'of value'});
if(typeof I18N==='object'&&I18N.en&&I18N.en.p)Object.assign(I18N.en.p,{'{0} ล้าน':'{0}M','{0} พัน':'{0}K','{0} ใบ':'{0} quotes','รวม {0} ใบ':'Total {0} quotes','รวม {0} บาท':'Total {0} baht',
  'ราคาไม่รวม VAT {0} บาท':'Before VAT {0} baht','ราคารวม VAT {0} บาท':'Incl. VAT {0} baht','{0} ของมูลค่าทั้งหมด':'{0} of all value','ได้งาน {0} จาก {1} ใบที่ส่งลูกค้าแล้ว':'Won {0} of {1} sent quotes',
  'ตามมูลค่า {0}':'By value {0}','(ราคา − ต้นทุน) ÷ ราคา ของทุกใบ {0}':'(price − cost) ÷ price, all quotes {0}','เฉพาะงานที่ได้ {0}':'Won jobs only {0}','อัตราได้งาน {0} ({1}/{2} ใบที่ส่งแล้ว)':'Win rate {0} ({1}/{2} sent)',
  'กำไรขั้นต้น {0}':'Gross profit {0}','… อีก {0} ใบ':'… {0} more','อื่น ๆ ({0})':'Others ({0})','{0} ของ{1}':'{0} of {1}','หมดอายุ {0} วัน':'Expired {0} days','อีก {0} วัน':'{0} days left'});
