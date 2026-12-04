/* ---------- 4.99.131 ชุดเอกสารส่งงวด: หน้าไม่โล่ง ----------
   User (2026-12-04, two print screenshots): the last page of site photos held one row of 2 photos and blank paper below, and
   each picture attached as เอกสารแนบท้าย (photos from LINE) took a whole A4 page of its own with half of it empty.
   Pictures attached as files (not PDF pages) now print 6 to a page (2 × 3) like the site photos, captioned with their title:
   - when the set prints site photos, they carry straight on in the photo pages, so the free slots on the last page fill up;
   - otherwise they get their own pages at the end of the set.
   PDF pages (reports, PO scans) still print one per sheet. */
const sfPics=b=>satFiles(b).filter(f=>!/\.pdf$/i.test(f.name||'')),sfOn=b=>!!subPk(b).att&&sfPics(b).length>0;
const sfList=b=>sfPics(b).flatMap(f=>{const t=satTitle(f)||'เอกสารแนบ',n=f.pages.length;return f.pages.map((k,i)=>({k,t:n>1?`${t} (${i+1}/${n})`:t}))});
// the site photos are printed and the pictures go with them
const sfMerge=(b,x)=>sfOn(b)&&subPk(b).ph&&subPhotos(b,x).length>0;
const sfCap=(h,L)=>L.reduce((s,p)=>s.replace(new RegExp(`(data-ph="${p.k}"[^>]*>)(<figcaption[^>]*>)[^<]*`),(m,a,c)=>a+c+esc(p.t)),h);
{const f=subPh;subPh=function(b,x){if(!sfMerge(b,x))return f.apply(this,arguments);
  const g=subPhotos,A=sfList(b);subPhotos=function(){const L=g.apply(this,arguments),M=L.concat(A.map(p=>({k:p.k,d:'',cap:''})));M.lo=L.lo;M.hi=L.hi;return M};
  let h;try{h=f.apply(this,arguments)}finally{subPhotos=g}return sfCap(h,A)}}
// own 2 × 3 pages after the set when there are no site photos to join
function sfPages(b){const A=sfList(b),pg=[];for(let i=0;i<A.length;i+=6)pg.push(A.slice(i,i+6));
  const fig=p=>`<figure style="margin:0;flex:1 1 0;min-width:0"><img data-ph="${p.k}" alt="" style="display:block;width:100%;height:76mm;object-fit:cover;border:1px solid #ccd"><figcaption style="font-size:11.5px;line-height:1.35;height:4.6mm;overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${esc(p.t)}</figcaption></figure>`;
  return pg.map((P6,j)=>{let r='';for(let i=0;i<P6.length;i+=2)r+=`<div class="sph-r" style="display:flex;gap:8px;margin:0 0 3mm;break-inside:avoid;page-break-inside:avoid">${fig(P6[i])}${P6[i+1]?fig(P6[i+1]):'<div style="flex:1 1 0"></div>'}</div>`;
    return `<div class="sph sf-pg"><div style="font-size:12px;color:#55666C;margin:0 0 2mm">เอกสารแนบท้าย${pg.length>1?` · หน้า ${j+1}/${pg.length}`:''}</div>${r}</div>`}).join(subBr)}
{const f=PRINT.subm;PRINT.subm=id=>{let h=f(id);const b=P.bills.find(y=>y.id===id);if(!b||!sfOn(b))return h;
  // take the one-per-sheet pictures out (989-claim-attach put every page there)
  for(const p of sfList(b)){const one=`<div class="sat-pg"><img data-ph="${p.k}" alt=""></div>`;
    h=h.includes(subBr+one)?h.replace(subBr+one,''):h.replace(one,'')}
  if(h.startsWith(subBr))h=h.slice(subBr.length);
  if(sfMerge(b,subInfo(b)))return h;const g=sfPages(b);return h?h+subBr+g:g}}
