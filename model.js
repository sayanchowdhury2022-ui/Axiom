export const STATUSES=['Not started','In progress','Completed','Revision needed','Mastered'];
export const LEVELS=['Unit','Chapter','Topic','Subtopic'];
export const localDate=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const shiftDate=(date,n)=>{const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+n);return localDate(d)};
export const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T12:00:00Z'))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
export const daysLeft=(date,now=localDate())=>Math.round((Date.parse(date+'T12:00:00Z')-Date.parse(now+'T12:00:00Z'))/86400000);
export const minutes=ss=>ss.reduce((n,s)=>n+s.minutes,0);
export const fresh=()=>({version:2,exams:[],subjects:[],topics:[],tasks:[],sessions:[],goals:[],profile:{name:'',level:'Class 12',school:'',ambition:'',complete:false},prefs:{name:'',goal:'A little progress, every day.',daily:120,focus:25,short:5,long:15,cycles:4,theme:'light',motion:true,sound:true},updatedAt:0});
export function normalize(data){
 const s=structuredClone(data),f=fresh();s.version=2;s.profile={...f.profile,...s.profile};s.prefs={...f.prefs,...s.prefs};s.goals||=[];
 if(!s.profile.name&&s.prefs.name&&s.prefs.name!=='Scholar')s.profile.name=s.prefs.name;
 s.updatedAt||=0;
 for(const t of s.tasks){t.estimate=Number(t.estimate)||30;t.type||='Study';t.topicId||='';}
 for(const t of s.topics){t.revisions||=0;t.estimate=Number(t.estimate)||60;t.difficulty||='Medium';t.level||='Topic';t.notes||='';}
 for(const e of s.exams){e.time||='09:00';e.category||='Custom deadline';e.archived=!!e.archived;}
 return s;
}
export function descendants(items,id){const found=new Set([id]);let changed=true;while(changed){changed=false;for(const t of items)if(t.parentId&&found.has(t.parentId)&&!found.has(t.id)){found.add(t.id);changed=true}}return found;}
export function leafItems(items){const parents=new Set(items.map(t=>t.parentId).filter(Boolean));return items.filter(t=>!parents.has(t.id));}
export function progress(items){const leaves=leafItems(items);return leaves.length?Math.round(leaves.filter(t=>['Completed','Mastered'].includes(t.status)).length/leaves.length*100):0;}
export function branchProgress(items,id){const ids=descendants(items,id);return progress(items.filter(t=>ids.has(t.id)));}
export function nextExam(exams,now=localDate()){return exams.filter(e=>!e.archived&&daysLeft(e.date,now)>=0).sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||a.date.localeCompare(b.date)||a.time.localeCompare(b.time))[0];}
export function streak(sessions,now=localDate()){const dates=new Set(sessions.filter(s=>s.minutes>0).map(s=>s.date));let d=dates.has(now)?now:shiftDate(now,-1),n=0;while(dates.has(d)){n++;d=shiftDate(d,-1)}return n;}
export function timerElapsed(timer,now=Date.now()){return timer?Math.max(0,timer.elapsed+(timer.running?Math.max(0,now-timer.started)/1000:0)):0;}
export function timerRemaining(timer,defaultMinutes=25,now=Date.now()){if(!timer)return defaultMinutes*60;const e=timerElapsed(timer,now);return timer.mode==='Stopwatch'?e:Math.max(0,timer.duration-e);}
export function timerMinutes(timer,completed=false,now=Date.now()){const elapsed=timerElapsed(timer,now);return Math.floor(Math.min(1440*60,completed?timer.duration:timer.mode==='Stopwatch'?elapsed:Math.min(timer.duration,elapsed))/60);}
export function goalValue(s,g){const match=x=>x.date>=g.start&&x.date<=g.deadline&&(!g.subjectId||x.subjectId===g.subjectId);if(g.type==='Study time')return minutes(s.sessions.filter(match))/60;if(g.type==='Completed tasks')return s.tasks.filter(t=>t.done&&match({...t,date:t.completedDate||t.date})).length;return leafItems(s.topics.filter(t=>!g.subjectId||t.subjectId===g.subjectId)).filter(t=>['Completed','Mastered'].includes(t.status)&&t.completedDate>=g.start&&t.completedDate<=g.deadline).length;}
export function removeRecord(s,kind,id){
 const key=kind==='topic'?'topics':kind+'s';if(!s[key])return;
 if(kind==='topic'){const ids=descendants(s.topics,id);s.topics=s.topics.filter(t=>!ids.has(t.id));for(const x of [...s.tasks,...s.sessions])if(ids.has(x.topicId))x.topicId='';return;}
 s[key]=s[key].filter(x=>x.id!==id);
 if(kind==='subject'){const ids=new Set(s.topics.filter(t=>t.subjectId===id).map(t=>t.id));s.topics=s.topics.filter(t=>t.subjectId!==id);for(const x of [...s.tasks,...s.sessions,...s.goals]){if(x.subjectId===id)x.subjectId='';if(ids.has(x.topicId))x.topicId='';}}
 if(kind==='exam')for(const x of s.subjects)if(x.examId===id)x.examId='';
 if(kind==='task')for(const x of s.sessions)if(x.taskId===id)x.taskId='';
}
export function validWorkspace(d){
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),list=x=>Array.isArray(x)&&x.length<=20000;
 if(!record(d)||![1,2].includes(d.version)||!record(d.prefs)||!['exams','subjects','topics','tasks','sessions'].every(k=>list(d[k])))return false;
 if(d.goals!==undefined&&!list(d.goals)||d.version===2&&(!record(d.profile)||!list(d.goals))||d.profile!==undefined&&!record(d.profile))return false;
 const str=(v,max=5000)=>v===undefined||typeof v==='string'&&v.length<=max,num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 const optional=(v,check)=>v===undefined||check(v),choice=(v,values)=>v===undefined||v===''||values.includes(v),flag=v=>optional(v,x=>typeof x==='boolean'),stamp=v=>optional(v,x=>Number.isSafeInteger(x)&&x>=0),date=v=>v===undefined||v===''||validDate(v);
 const priorities=['High','Medium','Low'],p=d.prefs;
 if(!str(p.name,100)||!str(p.goal,200)||!['dark','light','navy'].includes(p.theme)||!num(p.daily,1,1440)||!num(p.focus,1,180)||!num(p.short,1,60)||!num(p.long,1,120)||!num(p.cycles,1,12)||!Number.isInteger(p.cycles)||!flag(p.motion)||!flag(p.sound)||!stamp(d.updatedAt))return false;
 if(d.profile&&(!str(d.profile.name,100)||!str(d.profile.level,100)||!str(d.profile.school,200)||!str(d.profile.ambition,200)||!flag(d.profile.complete)))return false;
 const goals=d.goals||[],all=[...d.exams,...d.subjects,...d.topics,...d.tasks,...d.sessions,...goals];
 if(!all.every(x=>record(x)&&typeof x.id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(x.id)&&str(x.notes)&&str(x.name,200))||new Set(all.map(x=>x.id)).size!==all.length)return false;
 const exams=new Map(d.exams.map(x=>[x.id,x])),subjects=new Map(d.subjects.map(x=>[x.id,x])),topics=new Map(d.topics.map(x=>[x.id,x])),tasks=new Map(d.tasks.map(x=>[x.id,x]));
 const link=(value,items)=>value===undefined||value===''||typeof value==='string'&&items.has(value),named=x=>typeof x.name==='string'&&!!x.name.trim(),topicLink=x=>link(x.topicId,topics)&&(!x.topicId||topics.get(x.topicId).subjectId===x.subjectId);
 if(!d.exams.every(x=>named(x)&&validDate(x.date)&&(x.time===undefined||x.time===''||typeof x.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time))&&str(x.category,100)&&choice(x.priority,priorities)&&flag(x.pinned)&&flag(x.archived)))return false;
 if(!d.subjects.every(x=>named(x)&&num(x.target,0.25,10000)&&link(x.examId,exams)&&choice(x.color,['blue','teal','violet','amber','rose'])))return false;
 if(!d.topics.every(x=>named(x)&&STATUSES.includes(x.status)&&typeof x.subjectId==='string'&&subjects.has(x.subjectId)&&num(x.estimate,1,100000)&&choice(x.level,LEVELS)&&choice(x.difficulty,['Easy','Medium','Hard'])&&link(x.parentId,topics)&&(!x.parentId||topics.get(x.parentId).subjectId===x.subjectId)&&optional(x.revisions,n=>Number.isInteger(n)&&num(n,0,100000))&&date(x.completedDate)&&date(x.lastStudied)&&date(x.nextRevision)))return false;
 const checked=new Set();
 for(const x of d.topics){const path=new Set();let t=x;while(t&&!checked.has(t.id)){if(path.has(t.id))return false;path.add(t.id);t=topics.get(t.parentId);}for(const id of path)checked.add(id);}
 if(!d.tasks.every(x=>named(x)&&validDate(x.date)&&priorities.includes(x.priority)&&link(x.subjectId,subjects)&&topicLink(x)&&optional(x.estimate,n=>num(n,1,1440))&&date(x.completedDate)&&flag(x.done)&&choice(x.type,['Study','Revision','Practice','Mock test','Assignment'])))return false;
 if(!d.sessions.every(x=>validDate(x.date)&&num(x.minutes,1,1440)&&link(x.subjectId,subjects)&&topicLink(x)&&link(x.taskId,tasks)&&choice(x.mode,['Focus','Stopwatch','Manual'])&&stamp(x.createdAt)))return false;
 return goals.every(x=>named(x)&&['Study time','Completed tasks','Completed topics'].includes(x.type)&&num(x.target,0.25,100000)&&validDate(x.start)&&validDate(x.deadline)&&x.start<=x.deadline&&link(x.subjectId,subjects));
}
export function recoverWorkspaceLinks(data){
 const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),keys=['exams','subjects','topics','tasks','sessions'];
 if(!record(data)||!keys.every(k=>Array.isArray(data[k])&&data[k].length<=20000&&data[k].every(record))||data.goals!==undefined&&(!Array.isArray(data.goals)||data.goals.length>20000||!data.goals.every(record)))return null;
 const s=structuredClone(data),goals=s.goals||[],exams=new Map(s.exams.map(x=>[x.id,x])),subjects=new Map(s.subjects.map(x=>[x.id,x])),topics=new Map(s.topics.map(x=>[x.id,x])),tasks=new Map(s.tasks.map(x=>[x.id,x]));
 // Repair only recognizable IDs. Invalid field types and malformed IDs still fail validation.
 const clearMissing=(x,key,items)=>{const value=x[key];if(typeof value==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(value)&&!items.has(value))x[key]='';};
 for(const x of s.subjects)clearMissing(x,'examId',exams);
 for(const x of [...s.tasks,...s.sessions,...goals]){clearMissing(x,'subjectId',subjects);clearMissing(x,'topicId',topics);clearMissing(x,'taskId',tasks);}
 for(const x of [...s.tasks,...s.sessions]){const t=topics.get(x.topicId);if(t&&t.subjectId!==x.subjectId)x.topicId='';}
 // Validate before normalization so defaults cannot conceal corrupted structural values.
 return validWorkspace(s)?normalize(s):null;
}
