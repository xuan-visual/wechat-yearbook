const fs=require('node:fs'),path=require('node:path')
const base=path.join(__dirname,'..')
const read=f=>fs.readFileSync(path.join(base,f),'utf8')
const demo=JSON.parse(read('references/report.template.json'))
function check(d){
 let at='报告'
 const need=(ok,msg)=>{if(!ok)throw Error(at+'：'+msg)}
 const text=x=>typeof x==='string'&&x.length<=2000
 const n=x=>Number.isSafeInteger(x)&&x>=0
 const num=x=>n(x)||(text(x)&&/^\d{1,10}(\.\d{1,3})?%?$/.test(x))
 const val=x=>text(x)||Number.isFinite(x)
 const list=(a,f,max=60)=>Array.isArray(a)&&a.length>0&&a.length<=max&&a.every(f)
 const row=(...fs)=>r=>Array.isArray(r)&&r.length===fs.length&&fs.every((f,i)=>f(r[i]))
 const pairs=a=>list(a,row(text,n)), months=a=>list(a,n)&&a.length===12
 const modern=d?.schemaVersion===2
 const seenArt=new Set()
 function pathOK(s){
  if(typeof s!=='string'||s.length>4000||!/^M[0-9MLHVQCZ.,\s]+$/.test(s))return false
  let drawn=false
  for(const seg of s.split(/(?=[MLHVQCZ])/)){
   const cmd=seg[0],args=seg.slice(1).trim(),size={M:2,L:2,H:1,V:1,Q:4,C:6,Z:0}[cmd]
   if(cmd==='Z'){if(args)return false;continue}
   if(!/^\d+(?:\.\d+)?(?:(?:\s*,\s*|\s+)\d+(?:\.\d+)?)*$/.test(args))return false
   const values=args.split(/[\s,]+/)
   if(!size||values.length%size||values.some(v=>Number(v)>100))return false
   if(cmd!=='M'||values.length>2)drawn=true
  }
  return drawn
 }
 const artOK=a=>!modern&&n(a)&&a<8||a&&typeof a==='object'&&text(a.alt)&&a.alt.trim()&&pathOK(a.ink)&&[a.wash,a.accent].every(v=>v===undefined||v===''||pathOK(v))
 const types={
 lead:row(text),note:row(text),bubbles:row(),quote:row(text,text),big:row(num,text),duo:row(num,text,num,text),share:row(n,n),
 rows:row(a=>list(a,row(text,val))),bars:row(pairs),tags:row(pairs),chat:row(a=>list(a,row(text,text,text))),
 events:row(a=>list(a,row(text,text,text))),table:row(a=>list(a,text),a=>list(a,r=>list(r,val))),
 award:row(artOK,text,text,text),switchBars:row(a=>list(a,row(text,pairs))),
 friends:row(a=>list(a,row(text,n,n,n,n,n,n,n)),n),
 months:row(a=>list(a,row(n,n,x=>Number.isFinite(x)&&x>=0))&&a.length===12),
 moments:row(a=>list(a,row(n,n,n,n,n,n))&&a.length===12),
 topics:row(a=>list(a,row(text,months))),
 cards:row(a=>list(a,row(text,b=>list(b,row(text,text,c=>list(c,row(text,text)))))))
 }
 need(d&&list(d.chapters,Boolean,6)&&d.chapters.length===6,'需要六章，请选择按模板生成的 report.json，不要选择微信原始文件。')
 need(n(d.year)&&d.year>=1000&&d.year<=9999,'year 请填四位整数')
 for(const k of ['owner','title','period'])need(text(d[k])&&d[k].trim(),k+' 不能为空')
 d.chapters.forEach((c,i)=>{
 at='第 '+(i+1)+' 章'
 need(text(c.name)&&c.name.trim()&&list(c.pages,Boolean,80),'缺少章节名称或页面')
 c.color=demo.chapters[i].color
 c.pages.forEach((p,j)=>{
 at='第 '+(i+1)+' 章第 '+(j+1)+' 页'
 need(text(p.title)&&list(p.blocks,Array.isArray,20),'请检查 title 和 blocks')
 if(p.timeline)need(p.blocks.some(b=>b[0]==='events'),'时间轴缺少 events')
 p.blocks.forEach((b,k)=>{
 at='第 '+(i+1)+' 章第 '+(j+1)+' 页第 '+(k+1)+' 块'
 const [t,...args]=b
 if(t==='award'){
  need(artOK(b[1]),'请检查奖项插画的 alt 和 ink，路径只使用大写 M L H V Q C Z 和 0 至 100 的坐标。')
  if(modern){
   need(i===5&&p.blocks.length===1&&b.slice(2).every(x=>text(x)&&x.trim()),'请在第六章每页单独填写一个奖项、获奖人和颁奖词。')
   const key=b[1].ink.replace(/[\s,]+/g,' ').trim()
   need(!seenArt.has(key),'请为每个奖项设计不同的主线稿。')
   seenArt.add(key)
  }
 }
 need(text(t)&&Object.hasOwn(types,t)&&types[t](args),'请对照模板检查 '+String(t).slice(0,24)+' 的类型、列数和数据')
 if(t==='share')need(b[2]>0&&b[1]<=b[2],'发出数不能大于总数，总数须大于零')
 if(t==='friends')need(b[2]>0&&b[1][0][1]>0&&b[1].every(r=>r[2]<=r[1]&&r[1]<=b[2]&&r[5]+r[6]===r[4]&&r[4]<=r[3]),'请核对收发量和互发日的先后手天数')
 if(t==='table')need(b[2].every(r=>r.length===b[1].length),'表头与数据列数不一致')
 })
 })
 })
 at='年度颁奖典礼'
 if(modern)need(seenArt.size>=5&&seenArt.size<=8,'新版报告需要 5—8 项奖，每项都要有独立插画。')
}
const [src,dest]=process.argv.slice(2)
if(!src||!dest||!dest.endsWith('.html'))throw Error('node render.cjs report.json report.html')
if(fs.statSync(src).size>=5000000)throw Error('JSON 必须小于 5 MB')
const d=JSON.parse(fs.readFileSync(src,'utf8').replace(/^\uFEFF/,''))
check(d)
for(const [i,c] of d.chapters.entries()){
 if(c.name!==demo.chapters[i].name)throw Error('章节名或顺序有误')
 for(const p of c.pages){
  if(p.timeline&&p.blocks[0][0]!=='events')throw Error('时间轴首块须为 events')
  if(p.month!=null&&(!Number.isInteger(p.month)||p.month<1||p.month>12))throw Error('月份无效')
  for(const b of p.blocks)if(b[0]==='note')throw Error('删除 note')
 }
}
const clean=JSON.stringify(d).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026')
if(/1[3-9]\d{9}(?!\d)|\b\d{17}[\dXx]\b|wxid_[a-zA-Z0-9]+|https?:\/\//i.test(clean))throw Error('疑似联系方式、证件或链接，先检查并脱敏')
const out=read('assets/reader.html').replace('__REPORT_JSON__',()=>clean)
fs.writeFileSync(dest,out,{flag:'wx',mode:0o600})
