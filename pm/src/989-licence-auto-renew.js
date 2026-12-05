/* ---------- 4.99.137, 4.99.139 ต่ออายุอัตโนมัติ (ORIEN renews by itself) and a lock for an overdue invoice ----------
   ORIEN can renew a company's code by itself before it ends and send the invoice (payload ar:1), and lock it again when that
   invoice stays unpaid (a code that ended 8 days ago with od:1; paying sends the next one). The banner and the licence card
   say so, instead of "contact ORIEN to renew" or "expired". Nothing else changes: renewals still arrive through licAuto. */
{const f=licBanner;licBanner=function(){const h=f.apply(this,arguments),p=licP(),st=licState(),admin=!S.me;if(!h||!p)return h;
  if(p.od&&(st==='ro'||st==='grace'))return `<div class="lic-ban bad">แก้ไขไม่ได้ชั่วคราว เพราะมีใบแจ้งหนี้ค่าเช่าค้างชำระเกินกำหนด ข้อมูลเปิดดู พิมพ์ และดาวน์โหลดไฟล์สำรองได้ ข้อมูลไม่ถูกลบ เมื่อผู้ให้บริการได้รับชำระแล้ว โปรแกรมจะกลับมาแก้ไขได้เอง ไม่ต้องใส่รหัสใหม่${admin?'':' แจ้งผู้ดูแลระบบ'}</div>`;
  if(p.ar&&st==='warn')return `<div class="lic-ban warn">ต่ออายุอัตโนมัติ: สิทธิ์การใช้งานครบกำหนด ${thDL(p.exp)} (อีก ${diffD(today(),p.exp)} วัน) ผู้ให้บริการจะต่ออายุให้เองและส่งใบแจ้งหนี้ทางอีเมล ไม่ต้องใส่รหัสใหม่ ถ้าต้องการหยุดหรือเปลี่ยนแพ็กเกจ แจ้งผู้ให้บริการก่อนวันนั้น</div>`;
  return h}}
{const f=licInfo;licInfo=function(p){const h=f.apply(this,arguments);if(!p||!(p.ar||p.od))return h;
  return h.replace(/<\/dl>$/,`<div><dt>การต่ออายุ</dt><dd>${p.od?'<span class="pill bad">ค้างชำระ</span>':'ต่ออายุอัตโนมัติ'}</dd></div></dl>`)}}
// licAuto's "อัปเดตสิทธิ์การใช้งานแล้ว … ใช้ได้ถึง" would read like a renewal when the new code is the overdue lock
{const f=toast;toast=function(m){const p=typeof m==='string'&&m.startsWith('อัปเดตสิทธิ์การใช้งานจากผู้ให้บริการแล้ว')&&licP();
  if(p&&p.od)m='มีใบแจ้งหนี้ค่าเช่าค้างชำระ โปรแกรมแก้ไขไม่ได้ชั่วคราว ข้อมูลเปิดดูและพิมพ์ได้ ข้อมูลไม่ถูกลบ';return f.apply(this,[m].concat([].slice.call(arguments,1)))}}
// 4.99.139 a renewal ORIEN presses now shows up soon: look again when PM comes back to the front after 5 minutes (was 30) and every 15 minutes while open
if(!DEMOPG){document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-(licAuto.t||0)>5*60e3)licAuto()});
  setInterval(()=>{if(!document.hidden&&Date.now()-(licAuto.t||0)>15*60e3)licAuto()},60e3)}
