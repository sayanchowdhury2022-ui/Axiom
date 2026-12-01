import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,validDate,validWorkspace,normalize,progress,branchProgress,nextExam,daysLeft,streak,timerMinutes,goalValue,removeRecord,recoverWorkspaceLinks} from './model.js';
const subject={id:'s',name:'Math',target:40};
const entry=(id,status='Not started',parentId='')=>({id,name:id,status,parentId,subjectId:'s',estimate:60,level:'Topic',difficulty:'Medium',revisions:0});
test('Calendar arithmetic rejects rolled-over dates and crosses years exactly',()=>{assert.equal(validDate('2026-02-30'),false);assert.equal(validDate('2028-02-29'),true);assert.equal(daysLeft('2027-01-01','2026-12-31'),1);assert.equal(daysLeft('2026-03-09','2026-03-08'),1)});
test('Syllabus counts leaf topics once and derives parent completion',()=>{const items=[entry('chapter','Not started'),entry('a','Completed','chapter'),entry('b','Mastered','chapter')];assert.equal(progress(items),100);assert.equal(branchProgress(items,'chapter'),100);items[2].status='Revision needed';assert.equal(progress(items),50);assert.equal(progress([]),0)});
test('Nearest upcoming exam excludes a pinned past exam and archived milestones',()=>{const exams=[{id:'old',date:'2026-10-09',time:'09:00',pinned:true},{id:'new',date:'2026-10-12',time:'09:00'},{id:'arch',date:'2026-10-11',time:'09:00',archived:true}];assert.equal(nextExam(exams,'2026-10-10').id,'new');assert.equal(nextExam(exams,'2026-10-13'),undefined)});
test('Streak can continue from yesterday but cannot bridge a missing day',()=>{assert.equal(streak([{date:'2026-10-08',minutes:25},{date:'2026-10-09',minutes:10}],'2026-10-10'),2);assert.equal(streak([{date:'2026-10-07',minutes:25},{date:'2026-10-09',minutes:10}],'2026-10-10'),1)});
test('Background timer caps focus at its duration and supports paused/stopwatch time',()=>{const t={mode:'Focus',duration:1500,elapsed:120,running:true,started:0};assert.equal(timerMinutes(t,false,7200000),25);assert.equal(timerMinutes({...t,mode:'Stopwatch'},false,7200000),122);assert.equal(timerMinutes({...t,running:false},false,7200000),2);assert.equal(timerMinutes({...t,elapsed:0,started:60000},false,30000),0)});
test('Goals respect date window, completion date, subject and leaf counts',()=>{const s=fresh();s.subjects=[subject];s.sessions=[{date:'2026-10-10',subjectId:'s',minutes:120},{date:'2026-10-09',subjectId:'s',minutes:120},{date:'2026-10-10',subjectId:'other',minutes:120}];const g={type:'Study time',start:'2026-10-10',deadline:'2026-10-12',subjectId:'s'};assert.equal(goalValue(s,g),2);s.tasks=[{done:true,date:'2026-10-09',completedDate:'2026-10-10',subjectId:'s'}];assert.equal(goalValue(s,{...g,type:'Completed tasks'}),1);s.topics=[{...entry('chapter','Completed'),completedDate:'2026-10-10'},{...entry('leaf','Completed','chapter'),completedDate:'2026-10-10'}];assert.equal(goalValue(s,{...g,type:'Completed topics'}),1)});
test('Deleting a subject preserves study records and clears all dependent links',()=>{const s=fresh();s.subjects=[subject];s.topics=[entry('t')];s.tasks=[{id:'task',subjectId:'s',topicId:'t'}];s.sessions=[{id:'log',subjectId:'s',topicId:'t',minutes:25}];s.goals=[{id:'goal',subjectId:'s'}];removeRecord(s,'subject','s');assert.equal(s.topics.length,0);assert.equal(s.sessions.length,1);assert.equal(s.sessions[0].subjectId,'');assert.equal(s.tasks[0].topicId,'');assert.equal(s.goals[0].subjectId,'')});
test('Backup validation prevents cycles, duplicates, dangling links and invalid dates',()=>{const s=fresh();s.subjects=[subject];s.topics=[entry('a'),entry('b','Not started','a')];assert.equal(validWorkspace(s),true);s.topics[0].parentId='b';assert.equal(validWorkspace(s),false);s.topics[0].parentId='';s.topics[1].id='a';assert.equal(validWorkspace(s),false);s.topics[1].id='b';s.tasks=[{id:'task',name:'Study',date:'2026-02-30',priority:'High'}];assert.equal(validWorkspace(s),false);s.tasks[0].date='2026-10-10';s.tasks[0].subjectId='missing';assert.equal(validWorkspace(s),false)});
test('Version 1 migration preserves all existing records',()=>{const s=fresh();s.version=1;delete s.profile;delete s.goals;s.prefs.name='Sample Student';s.subjects=[subject];s.topics=[entry('t')];assert.equal(validWorkspace(s),true);const n=normalize(s);assert.equal(n.version,2);assert.equal(n.profile.name,'Sample Student');assert.equal(n.topics[0].id,'t');assert.equal(validWorkspace(n),true)});

const linkedWorkspace=()=>({...fresh(),subjects:[{...subject,color:'blue'}],topics:[entry('t')],tasks:[{id:'task',name:'Practice',date:'2026-10-24',priority:'High',subjectId:'s',topicId:'t',done:false}],sessions:[{id:'log',date:'2026-10-24',minutes:25,subjectId:'s',topicId:'t',taskId:'task',mode:'Focus',createdAt:123}],exams:[{id:'exam',name:'Final',date:'2026-10-25',time:'09:00',priority:'High',pinned:false,archived:false}]});

test('Malformed JSON structures are rejected without throwing',()=>{
 const values=[null,[],false,0,'workspace'];
 for(const value of values)assert.equal(validWorkspace(value),false);
 for(const [key,value]of [['prefs',[]],['profile',[]],['goals',{}],['goals','bad'],['exams',[null]],['subjects',[false]],['topics',[1]],['tasks',['bad']],['sessions',[[]]]]){
  const s=fresh();s[key]=value;assert.equal(validWorkspace(s),false,`${key}: ${JSON.stringify(value)}`);
 }
 const legacy=fresh();legacy.version=1;legacy.goals={};assert.equal(validWorkspace(legacy),false);
});

test('Backup fields used in HTML rendering reject injected enum values',()=>{
 for(const [kind,key,value]of [['subjects','color','\"><img src=x onerror=alert(1)>'],['exams','priority','<img src=x onerror=alert(1)>'],['sessions','mode','<b>Focus</b>'],['tasks','type','unknown']]){
  const s=linkedWorkspace();s[kind][0][key]=value;assert.equal(validWorkspace(s),false,`${kind}.${key}`);
 }
 assert.equal(validWorkspace(linkedWorkspace()),true);
});

test('Backup flags and timestamps retain their documented types',()=>{
 for(const [kind,key,value]of [['prefs','motion','false'],['prefs','sound',0],['profile','complete','yes'],['exams','pinned','false'],['exams','archived',1],['tasks','done',[]],['sessions','createdAt','123']]){
  const s=linkedWorkspace();(Array.isArray(s[kind])?s[kind][0]:s[kind])[key]=value;assert.equal(validWorkspace(s),false,`${kind}.${key}`);
 }
 for(const value of ['123',-1,{},null]){const s=fresh();s.updatedAt=value;assert.equal(validWorkspace(s),false,`updatedAt ${JSON.stringify(value)}`)}
});

test('Optional dates and links reject wrong types and invalid dates',()=>{
 for(const [kind,key,value]of [['topics','nextRevision','2026-02-30'],['topics','lastStudied',{}],['topics','completedDate','tomorrow'],['topics','parentId',0],['tasks','subjectId',false],['tasks','topicId',0],['tasks','completedDate',null],['subjects','examId',[]],['sessions','taskId',false]]){
  const s=linkedWorkspace();s[kind][0][key]=value;assert.equal(validWorkspace(s),false,`${kind}.${key}`);
 }
});

test('A session topic must belong to the session subject',()=>{
 const s=linkedWorkspace();s.subjects.push({id:'other',name:'Physics',target:40});s.sessions[0].subjectId='other';assert.equal(validWorkspace(s),false);
 s.sessions[0].subjectId='';assert.equal(validWorkspace(s),false);
 s.sessions[0].subjectId='s';assert.equal(validWorkspace(s),true);
});

test('Minimal v1 and v2 records keep optional legacy fields valid',()=>{
 for(const version of [1,2]){
  const s=linkedWorkspace();s.version=version;delete s.updatedAt;delete s.subjects[0].color;delete s.tasks[0].done;delete s.sessions[0].mode;delete s.sessions[0].createdAt;delete s.exams[0].time;delete s.exams[0].priority;delete s.exams[0].pinned;delete s.exams[0].archived;
  if(version===1){delete s.profile;delete s.goals}
  assert.equal(validWorkspace(s),true);assert.equal(validWorkspace(normalize(s)),true);
 }
});

test('Link recovery preserves every study record while clearing dangling references',()=>{
 const s=normalize(linkedWorkspace());s.subjects[0].examId='deleted-exam';s.tasks[0].subjectId='deleted-subject';s.tasks[0].topicId='deleted-topic';s.tasks[0].completedDate='2026-10-23';s.sessions[0]={...s.sessions[0],subjectId:'deleted-subject',topicId:'deleted-topic',taskId:'deleted-task',notes:'Keep my full study history.'};s.goals=[{id:'goal',name:'Study every day',type:'Study time',target:10,start:'2026-10-01',deadline:'2026-10-31',subjectId:'deleted-subject',notes:'Keep this goal.'}];
 const original=structuredClone(s),expected=structuredClone(s);expected.subjects[0].examId='';expected.tasks[0].subjectId='';expected.tasks[0].topicId='';expected.sessions[0].subjectId='';expected.sessions[0].topicId='';expected.sessions[0].taskId='';expected.goals[0].subjectId='';
 const recovered=recoverWorkspaceLinks(s);assert.deepEqual(recovered,expected);assert.equal(validWorkspace(recovered),true);assert.deepEqual(s,original);
});

test('Link recovery clears inconsistent topic attribution without reassigning study time',()=>{
 const s=normalize(linkedWorkspace());s.subjects.push({id:'physics',name:'Physics',target:20});s.tasks[0].subjectId='physics';s.sessions[0].subjectId='physics';const original=structuredClone(s),expected=structuredClone(s);expected.tasks[0].topicId='';expected.sessions[0].topicId='';
 assert.deepEqual(recoverWorkspaceLinks(s),expected);assert.deepEqual(s,original);
});

test('Link recovery refuses structural corruption instead of removing or rewriting records',()=>{
 for(const change of [s=>s.topics[0].parentId='t',s=>s.topics[0].parentId='missing-parent',s=>s.topics[0].subjectId='missing-subject',s=>s.topics[0].estimate=0,s=>s.subjects[0].color='\"><img src=x>',s=>s.tasks[0].date='2026-02-30',s=>s.tasks[0].subjectId=0,s=>s.sessions[0].minutes=0,s=>s.sessions[0].mode='unknown',s=>s.updatedAt='123']){
  const s=normalize(linkedWorkspace());s.subjects[0].examId='deleted-exam';change(s);const original=structuredClone(s);assert.equal(recoverWorkspaceLinks(s),null);assert.deepEqual(s,original);
 }
});

test('Link recovery returns null for malformed JSON shapes without throwing',()=>{
 for(const value of [null,false,0,'workspace',[],{...fresh(),subjects:[null]},{...fresh(),goals:{}},{...fresh(),tasks:'bad'}])assert.equal(recoverWorkspaceLinks(value),null);
});

test('Link recovery migrates a recoverable v1 backup after validating its original fields',()=>{
 const s=linkedWorkspace();s.version=1;delete s.profile;delete s.goals;s.prefs.name='Student';s.subjects[0].examId='deleted-exam';s.sessions[0].topicId='deleted-topic';const original=structuredClone(s);
 const recovered=recoverWorkspaceLinks(s);assert.equal(recovered.version,2);assert.equal(recovered.profile.name,'Student');assert.equal(recovered.subjects[0].examId,'');assert.equal(recovered.sessions[0].topicId,'');assert.equal(recovered.tasks[0].estimate,30);assert.equal(recovered.sessions[0].minutes,25);assert.equal(validWorkspace(recovered),true);assert.deepEqual(s,original);
});

test('Link recovery returns an independent normalized clone for an already valid workspace',()=>{
 const s=normalize(linkedWorkspace()),recovered=recoverWorkspaceLinks(s);assert.deepEqual(recovered,s);assert.notEqual(recovered,s);recovered.sessions[0].notes='New notes';assert.equal(s.sessions[0].notes,undefined);
});
