"""Read exported data only. No extraction, network access or external dependencies."""
import argparse,io,csv,zipfile,json,datetime as dt,collections as C,pathlib,os,re
a=argparse.ArgumentParser()
for k in ['chat','moments','year','me','out']:a.add_argument(k)
a.add_argument('--rules')
q=a.parse_args()
year=int(q.year)
assert q.me.strip() and 1000<=year<=9999
rules=json.loads(pathlib.Path(q.rules).read_text(encoding='utf8')) if q.rules else {}
out=pathlib.Path(q.out)
out.mkdir(mode=0o700,parents=True,exist_ok=False)
def write(name,x):
 (out/name).write_text(json.dumps(x,ensure_ascii=False),encoding='utf8')
def files(src,tail):
 with zipfile.ZipFile(src) as z:
  entries=[f for f in z.infolist() if not f.is_dir() and not f.filename.startswith('__MACOSX/') and not f.filename.split('/')[-1].startswith('._') and (f.filename.lower().endswith('.csv') if tail=='csv' else f.filename.split('/')[-1]=='data.json')]
  if not entries or (tail!='csv' and len(entries)!=1):raise ValueError('需要聊天 CSV 和唯一的朋友圈 data.json，请检查输入顺序')
  if len(entries)>10000 or sum(x.file_size for x in entries)>1024**3 or any(x.flag_bits&1 or x.file_size>512*1024**2 for x in entries):raise ValueError('请先拆分大包或移除压缩密码')
  for i,f in enumerate(entries,1):
   with z.open(f) as stream:yield i,io.TextIOWrapper(stream,encoding='utf-8-sig',newline='')
tz=dt.timezone(dt.timedelta(hours=8))
def date(t):
 s=str(t).strip().replace('/','-')
 if s.isdigit() and len(s) in [10,13]:return dt.datetime.fromtimestamp(int(s)/(1000 if len(s)==13 else 1),tz).replace(tzinfo=None)
 try:v=dt.datetime.fromisoformat(s.replace('Z','+00:00'))
 except ValueError:v=dt.datetime.strptime(s,'%Y-%m-%d %H:%M:%S')
 return v.astimezone(tz).replace(tzinfo=None) if v.tzinfo else v
csv.field_size_limit(16000000)
seen=set();people={};names={};tot=C.Counter(); months=[[0,0] for _ in range(12)]
drop=set(rules.get('skip_rows',[]));omit=set(rules.get('exclude',[]));allow=set(rules.get('direct',[]))
with (out/'messages.jsonl').open('w',encoding='utf8') as log:
 for i,f in files(q.chat,'csv'):
  rd=csv.DictReader(f,strict=True)
  keys='时间 会话 发送者 类型 内容 消息ID'.split()
  if not set(keys)<=set(rd.fieldnames or []):raise ValueError('聊天 CSV 缺列，需 '+str(keys))
  for j,r in enumerate(rd,1):
   t,name,user,kind,body,mid=[r[k] for k in keys]
   if None in r or None in (t,name,user,kind,body,mid):raise ValueError('CSV 行不完整')
   stamp=date(t);day=(stamp-dt.timedelta(hours=4)).date()
   if day.year!=year:continue
   sid=names.setdefault((i,name),str(len(names)+1));row=f'{i}:{j}'
   if sid in omit or row in drop:continue
   if mid.strip() not in ('','0','-1'):
    if (sid,mid) in seen:tot['duplicates']+=1;continue
    seen.add((sid,mid))
   mine=user.strip()==q.me.strip()
   stats=people.setdefault(sid,dict(name=name,count=0,sent=0,days={},senders=set()))
   stats['count']+=1;stats['sent']+=int(mine);stats['senders'].add(user)
   log.write(json.dumps([row,sid,t,user,kind,body],ensure_ascii=False)+'\n')
   tot['rows']+=1;tot['mine']+=int(mine)
   if sid not in allow:continue
   m=months[day.month-1];m[0]+=int(mine);m[1]+=1
   first=stats['days'].setdefault(day,{})
   first[mine]=min(first.get(mine,(stamp,j)),(stamp,j))
if not tot['rows'] or not tot['mine']:raise ValueError('年份或本人发送者名无匹配，请核对')
friends=[]
for sid,v in people.items():
 days=v.pop('days');v['senders']=sorted(v['senders'])[:6]
 if not days:continue
 both=[d for d in days.values() if len(d)==2]
 if any(d[True][0]==d[False][0] for d in both):tot['tied_first']+=1
 streak=best=0;prev=None
 for d in sorted(days):
  streak=streak+1 if prev and (d-prev).days==1 else 1;prev=d;best=max(best,streak)
 first=sum(d[True]<d[False] for d in both)
 friends.append([v['name'],v['count'],v['sent'],len(days),len(both),first,len(both)-first,best])
for _,f in files(q.moments,'json'):data=json.load(f)
if not isinstance(data.get('items'),list):raise ValueError('朋友圈缺少 items')
items=[];ids=set();mc=[[0,0,0] for _ in range(12)]
for j,x in enumerate(data['items']):
 t=date(x.get('time_str') or x.get('create_time'))
 if t.year!=year or j in rules.get('skip_posts',[]):continue
 k=x.get('id') or x.get('sns_id') or x.get('post_id')
 if k and k in ids:continue
 if k:ids.add(k)
 items.append([j,x]);m=mc[t.month-1];m[0]+=1;m[1]+=len(x.get('likes') or []);m[2]+=len(x.get('comments') or [])
write('moments.json',dict(owner=data.get('owner'),items=items))
write('stats.json',dict(year=year,counts=tot,sessions=people,monthly_sent_total=months,friends=sorted(friends,key=lambda v:-v[1]),monthly_posts_likes_comments=mc))
print('已处理',tot['rows'],'条消息，',len(items),'条动态，已选单聊',len(friends))
