/* ---------- 4.99.152 แผนงานฟอร์ม Gantt + S-Curve รายวัน (A3) ----------
   User (2026-12-31, KCE SM Exposure: "งั้นเพิ่มฟอร์มนี้เข้า PM ด้วย", with the A3 plan made outside PM): one landscape A3 page
   from the project's แผนงาน, laid out like that sheet: ลำดับ, รายการงาน, น้ำหนัก (%), ทำได้จริง (%), เริ่ม, เสร็จ, วัน, then one
   column per day (per week for jobs longer than 12 weeks) with thin bars and milestones, the planned S-Curve (red) and the actual
   curve (blue, from P.hist and today's %) drawn over the bars, weekly planned / cumulative / actual rows, legend and two
   signature boxes. Weights are the schedule's own (sched().R[id].w), so the page agrees with the S-Curve elsewhere in PM.
   Everything is laid out in mm, so the curves are drawn without measuring the page. Printed from พิมพ์แผนงาน › ฟอร์ม A3. */
function spfHTML(){const s=sched(),T=P.tasks||[],td=today(),O=s.O,R=s.R;if(!T.length)return '<p>ยังไม่มีแผนงาน</p>';
  let a=s.st,b=s.fin;T.forEach(t=>{if(okD(t.bs)&&t.bs<a)a=t.bs;if(okD(t.bf)&&t.bf>b)b=t.bf});
  const ad=pd(a);ad.setDate(ad.getDate()-((ad.getDay()+6)%7));a=iso(ad);
  const ndays=diffD(a,b)+1,wk=ndays>84,C=[];for(let d=a;d<=b;d=addD(d,wk?7:1))C.push([d,wk?(addD(d,6)>b?b:addD(d,6)):d]);
  const NC=C.length,W=s.W||1,wOf=t=>R[t.id].sum?0:100*R[t.id].w/W;
  // weight of a summary row = its leaves
  const wSum={};T.forEach((t,i)=>{if(!R[t.id].sum)O.anc[t.id].forEach(id=>wSum[id]=(wSum[id]||0)+wOf(t))});
  const WEEKS=[];for(let d=a;d<=b;d=addD(d,7))WEEKS.push([d,addD(d,6)>b?b:addD(d,6)]);
  // page geometry (mm): A3 landscape 420 x 297, 8 mm margins
  const PW=404,FX=[9,118,13,13,15,15,8],FXW=FX.reduce((x,y)=>x+y,0),AX=9,DA=PW-FXW-AX,cw=DA/NC;
  const avail=297-16-31-13-3*4.4-30,h=Math.max(2.7,Math.min(4.6,avail/T.length)),fs=Math.min(7.2,h*1.75),HH=[5,4,4],HT=HH.reduce((x,y)=>x+y,0),BH=T.length*h;
  const colOf=d=>{if(d<a)return 0;if(d>b)return NC;return wk?Math.floor(diffD(a,d)/7):diffD(a,d)},xs=d=>colOf(d)*cw,xe=d=>(colOf(d)+1)*cw;
  const DOW=['อา','จ','อ','พ','พฤ','ศ','ส'];
  const cols=FX.map(w=>`<col style="width:${w}mm">`).join('')+`<col style="width:${DA}mm"><col style="width:${AX}mm">`;
  const wkHead=WEEKS.map(([x,y],i)=>{const k=colOf(y)-colOf(x)+1;return `<div class="spf-w" style="left:${xs(x)}mm;width:${k*cw}mm">สป.${i+1}${k*cw>16?' · '+pd(x).toLocaleDateString('th-TH',{day:'numeric',month:'short'}):''}</div>`}).join('');
  const dHead=C.map(([x],i)=>`<div class="spf-d${!wk&&pd(x).getDay()===0?' su':''}" style="left:${i*cw}mm;width:${cw}mm">${wk?pd(x).toLocaleDateString('th-TH',{day:'numeric',month:'short'}):pd(x).getDate()}</div>`).join('');
  const dowHead=wk?'':C.map(([x],i)=>`<div class="spf-d${pd(x).getDay()===0?' su':''}" style="left:${i*cw}mm;width:${cw}mm">${DOW[pd(x).getDay()]}</div>`).join('');
  const grid=`background-image:repeating-linear-gradient(to right,transparent 0,transparent ${cw-0.15}mm,#e3e8ed ${cw-0.15}mm,#e3e8ed ${cw}mm)`;
  const tdx=td>=a&&td<=b?`<i class="spf-td" style="left:${xs(td)+cw/2}mm"></i>`:'';
  const rows=T.map((t,i)=>{const r=R[t.id],sm=r.sum,lv=O.lv[i],d=sm?r.d:durOf(t),es=r.es,ef=r.ef,w=sm?wSum[t.id]||0:wOf(t),p=Math.min(100,n(t.pct));
    const bar=sm?`<i class="spf-b sum" style="left:${xs(es)}mm;width:${xe(ef)-xs(es)}mm"></i>`:d>0?`<i class="spf-b${w>0.0001?'':' z'}" style="left:${xs(es)}mm;width:${xe(ef)-xs(es)}mm"></i>`:`<i class="spf-ms" style="left:${xs(es)+cw/2}mm"></i>`;
    return `<tr class="${sm?'s':''}"><td class="c">${O.wbs[t.id]}</td><td class="nm" style="padding-left:${1+lv*2.5}mm">${esc(t.name)}</td><td class="r">${w>0.0001?fmt(w,2):'-'}</td><td class="r a">${p?fmt(p,0):''}</td><td class="c">${thD(es)}</td><td class="c">${thD(ef)}</td><td class="c">${d||'-'}</td><td class="tl" style="${grid}">${bar}</td><td></td></tr>`}).join('');
  // weekly figures: planned % in the week, planned cumulative at its end, actual cumulative from P.hist (latest entry up to then)
  const H=Object.keys(P.hist||{}).filter(okD).sort(),cur=s.act(),actAt=d=>{if(d>=td)return td<=b?cur:null;const k=H.filter(x=>x<=d).pop();return k!=null?n(P.hist[k]):null};
  let prev=0;const WF=WEEKS.map(([x,y])=>{const c=s.planAt(y),o={x,y,wk:c-prev,cum:c,act:x<=td?actAt(y<td?y:td):null};prev=c;return o});
  const srow=(lab,f,cls,tot)=>`<tr class="sr ${cls}"><td></td><td colspan="2">${lab}</td><td class="r">${tot||''}</td><td colspan="3"></td><td class="tl">${WF.map(o=>{const v=f(o);return `<div class="spf-wv" style="left:${xs(o.x)}mm;width:${xe(o.y)-xs(o.x)}mm">${v==null?'':fmt(v,2)}</div>`}).join('')}</td><td></td></tr>`;
  const last=WF.filter(o=>o.act!=null).pop();
  // curves, in mm inside the bar area
  const Y=v=>BH*(1-Math.max(0,Math.min(100,v))/100);let pth=`M0,${Y(0)}`;
  C.forEach(([,y],i)=>{pth+=` L${(i+1)*cw},${Y(s.planAt(y))}`});
  const A=[[s.st,0],...H.filter(d=>d>=s.st&&d<td).map(d=>[d,n(P.hist[d])]),...(td>=s.st&&td<=b?[[td,cur]]:[])].map(([d,v])=>[d===s.st&&v===0?xs(d):xe(d)-cw/2,Y(v)]);
  const apth=A.length>1?`<path d="M${A.map(q=>q.join(',')).join(' L')}" fill="none" stroke="#1d4ed8" stroke-width=".55"/>`+A.slice(1).map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r=".8" fill="#1d4ed8" stroke="#fff" stroke-width=".25"/>`).join(''):'';
  const gl=[0,20,40,60,80,100].map(v=>`<line x1="0" x2="${DA}" y1="${Y(v)}" y2="${Y(v)}" stroke="#b91c1c" stroke-opacity=".2" stroke-width=".2" stroke-dasharray="1 1"/><text x="${DA+1}" y="${v===100?Y(v)+2.4:Y(v)+.9}" font-size="2.4" fill="#b91c1c">${v}%</text>`).join('');
  const svg=`<svg class="spf-cv" style="left:${FXW}mm;top:${HT}mm;width:${DA+AX}mm;height:${BH}mm" viewBox="0 0 ${DA+AX} ${BH}">${gl}<path d="${pth}" fill="none" stroke="#fff" stroke-width="1.1" stroke-opacity=".8"/><path d="${pth}" fill="none" stroke="#b91c1c" stroke-width=".55"/>${apth}</svg>`;
  const I=P.info,cn=I.company||DB.co.name||'',cl=I.client||'';
  const meta=`<table class="spf-meta"><tr><td>โครงการ</td><td>${esc(P.name)}</td></tr>${cl?`<tr><td>ผู้ว่าจ้าง</td><td>${esc(cl)}</td></tr>`:''}${I.contractNo?`<tr><td>สัญญา</td><td>${esc(I.contractNo)}</td></tr>`:''}<tr><td>ระยะเวลา</td><td>${thD(s.st)} – ${thD(s.fin)} (${fmt(diffD(s.st,s.fin)+1)} วัน) · พิมพ์ ${thD(td)}</td></tr></table>`;
  return `<style>@page{size:A3 landscape;margin:8mm}</style><div class="spf" style="--h:${h}mm;--fs:${fs}pt">
  <div class="spf-top"><div class="spf-co">${DB.co.logo?`<img src="${DB.co.logo}" alt="">`:''}<b>${esc(cn)}</b></div><div class="spf-ttl"><h2>แผนงาน (Gantt Chart และ S-Curve)</h2><div>ผลงานสะสมตามแผน <b class="pl">${fmt(s.planAt(td),2)}%</b> · ทำได้จริง <b class="ac">${fmt(cur,2)}%</b> ณ ${thD(td)}</div></div>${meta}</div>
  <div class="spf-wrap"><table class="spf-t"><colgroup>${cols}</colgroup>
  <thead><tr style="height:${HH[0]}mm"><th rowspan="3">ลำดับ</th><th rowspan="3">รายการงาน</th><th rowspan="3">น้ำหนัก<br>(%)</th><th rowspan="3">ทำได้จริง<br>(%)</th><th rowspan="3">เริ่ม</th><th rowspan="3">เสร็จ</th><th rowspan="3">วัน</th><th class="tl">${wkHead}</th><th rowspan="3"></th></tr>
  <tr style="height:${HH[1]}mm"><th class="tl dd">${dHead}</th></tr><tr style="height:${HH[2]}mm"><th class="tl dd">${dowHead}</th></tr></thead>
  <tbody>${rows}${srow(`ผลงานตามแผน รายสัปดาห์ที่ 1-${WEEKS.length} (%)`,o=>o.wk,'','100.00')}${srow('ผลงานตามแผน สะสม (%)',o=>o.cum,'pl')}${srow(`ผลงานจริง สะสม (%)${last?' · ณ '+thD(last.y<td?last.y:td):''}`,o=>o.act,'ac',fmt(cur,2))}</tbody></table>${svg}${tdx?`<div class="spf-tdw" style="left:${FXW}mm;top:${HT}mm;height:${BH}mm">${tdx}</div>`:''}</div>
  <div class="spf-lg"><span><i></i>งานที่มีน้ำหนัก</span><span><i class="z"></i>งานไม่มีน้ำหนัก</span><span><i class="m"></i>หมุดหมาย</span><span><i class="cv"></i>ผลงานสะสมตามแผน (แกนขวา 0-100%)</span><span><i class="cv a"></i>ผลงานจริงสะสม</span>${tdx?'<span><i class="tdk"></i>วันนี้</span>':''}</div>
  <div class="spf-foot"><div class="spf-n"><b>หมายเหตุ</b><br>น้ำหนักงานและเปอร์เซ็นต์ทำได้จริงมาจากหน้าแผนงานใน PENUM PM · ผลงานจริงสะสมแต่ละสัปดาห์ใช้ค่าที่บันทึกไว้ล่าสุดในสัปดาห์นั้น</div>
  <div class="spf-sig"><div><span>จัดทำโดย</span><span>(................................)<br>${esc(cn)}<br>วันที่ ...../...../.....</span></div><div><span>อนุมัติโดย</span><span>(................................)<br>${esc(cl||'ผู้ว่าจ้าง')}<br>วันที่ ...../...../.....</span></div></div></div></div>`}
{const f=PRINT.sched;PRINT.sched=id=>String(id||'')==='F'?spfHTML():f(id)}
{const f=ACT.print;ACT.print=b=>{const r=f(b);if(b.dataset.k==='sched'&&!b.dataset.id){const g=document.querySelector('#dlg [data-a="gpGo"][data-f="A4"]');
  if(g&&!document.querySelector('#dlg [data-a="spfGo"]'))g.insertAdjacentHTML('afterend','<button type="button" class="btn" data-a="spfGo" title="แบบตาราง น้ำหนักงาน % ทำได้จริง แถบรายวัน และเส้น S-Curve ในหน้าเดียว">ฟอร์ม A3 รายวัน + S-Curve</button>')}return r}}
ACT.spfGo=()=>{const d=$('#dlg');if(d&&d.open)d.close();ACT.print({dataset:{k:'sched',id:'F'}})};
document.head.insertAdjacentHTML('beforeend',`<style>
#print .spf{font-family:inherit;color:#1d2733;-webkit-print-color-adjust:exact;print-color-adjust:exact;width:404mm}
#print .spf-top{display:flex;gap:6mm;align-items:center;margin-bottom:2.5mm}
#print .spf-co{display:flex;align-items:center;gap:3mm;width:95mm;font-size:10pt}#print .spf-co img{max-height:15mm;max-width:40mm}
#print .spf-ttl{flex:1;text-align:center}#print .spf-ttl h2{margin:0 0 1mm;font-size:15pt;color:#14532d}#print .spf-ttl div{font-size:8.5pt}#print .spf-ttl .pl{color:#b91c1c}#print .spf-ttl .ac{color:#1d4ed8}
#print .spf-meta{border-collapse:collapse;font-size:8pt;width:120mm}#print .spf-meta td{border:.6pt solid #b8c2cc;padding:.6mm 2mm}#print .spf-meta td:first-child{background:#eef4f0;white-space:nowrap}
#print .spf-wrap{position:relative}
#print .spf-t{border-collapse:collapse;table-layout:fixed;width:404mm}
#print .spf-t th{background:#1f6f43;color:#fff;font-weight:500;font-size:7pt;border:.3pt solid #c3ccd5;padding:0;text-align:center;line-height:1.05}
#print .spf-t th.tl{position:relative;background:#2f8a57;overflow:hidden}#print .spf-t th.dd{background:#e9f1ec;color:#1d2733}
#print .spf-t tbody tr{height:var(--h)}
#print .spf-t td{border:.3pt solid #c3ccd5;padding:0 .8mm;height:var(--h);font-size:var(--fs);line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
#print .spf-t td.c{text-align:center}#print .spf-t td.r{text-align:right}#print .spf-t td.a{background:#fffbea}
#print .spf-t tr.s td{background:#dcebe2;font-weight:600;color:#14532d}#print .spf-t tr.s td.tl{background-color:#dcebe2}
#print .spf-t td.tl{position:relative;padding:0;overflow:visible}
#print .spf-w,#print .spf-d,#print .spf-wv{position:absolute;top:0;bottom:0;display:flex;align-items:center;justify-content:center;white-space:nowrap;overflow:hidden;box-sizing:border-box}
#print .spf-w{border-left:.4pt solid #fff;font-size:6.3pt}#print .spf-d{font-size:5.2pt;border-left:.2pt solid #c3ccd5}#print .spf-d.su{color:#b91c1c}
#print .spf-b{position:absolute;top:28%;bottom:28%;background:#2f8a57}#print .spf-b.z{background:#8aa0b3}#print .spf-b.sum{top:38%;bottom:38%;background:#14532d}
#print .spf-ms{position:absolute;top:50%;width:2.2mm;height:2.2mm;background:#c2410c;transform:translate(-50%,-50%) rotate(45deg)}
#print .spf-t tr.sr td{background:#f4f7f9;font-weight:600}#print .spf-wv{border-left:.3pt solid #c3ccd5;font-size:6.6pt}
#print .spf-t tr.pl .spf-wv{color:#b91c1c}#print .spf-t tr.ac .spf-wv{color:#1d4ed8;background:#fffbea}
#print .spf-cv{position:absolute;overflow:visible;pointer-events:none}
#print .spf-tdw{position:absolute;width:0}#print .spf-td{position:absolute;top:0;bottom:0;border-left:.5pt dashed #b91c1c}
#print .spf-lg{display:flex;gap:6mm;font-size:7.5pt;margin-top:1.5mm}#print .spf-lg i{display:inline-block;width:7mm;height:2mm;background:#2f8a57;vertical-align:middle;margin-right:1.2mm}
#print .spf-lg i.z{background:#8aa0b3}#print .spf-lg i.m{width:2.2mm;height:2.2mm;background:#c2410c;transform:rotate(45deg)}#print .spf-lg i.cv{height:0;border-top:1.3pt solid #b91c1c;background:none}#print .spf-lg i.cv.a{border-color:#1d4ed8}#print .spf-lg i.tdk{width:0;height:3mm;border-left:1pt dashed #b91c1c;background:none}
#print .spf-foot{display:flex;gap:6mm;margin-top:2mm;font-size:7.5pt;line-height:1.4}#print .spf-n{flex:1}
#print .spf-sig{display:flex;gap:3mm}#print .spf-sig div{width:52mm;height:22mm;border:.6pt solid #b8c2cc;padding:1.5mm;display:flex;flex-direction:column;justify-content:space-between;text-align:center}
</style>`);
