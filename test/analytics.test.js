import assert from 'node:assert/strict';
import test from 'node:test';
import {reduce} from '../src/core.js';
import {questions} from '../src/questions.js';
import {openStore} from '../src/local-store.js';
import {handle} from '../src/telegram.js';

test('aggregate counters survive history trimming, retries and deletion', async t => {
 const {db, store}=openStore(':memory:');
 t.after(()=>db.close());
 let time=Date.parse('2026-11-04T20:59:00Z');
 let updateId=0;
 let state=null;
 function act(action){state=reduce(state,{updateId:++updateId,action},{now:()=>time,random:()=>0.4}).state;}
 for(let run=0;run<101;run++){
  act('new:all');
  const {id,ids}=state.session;
  for(const [i,questionId] of ids.entries()){
   const question=questions.find(q=>q.id===questionId);
   const action=`answer:${id}:${i}:${question.correct}`;
   act(action);
   state=reduce(state,{updateId,action}).state;
   act(`next:${id}:${i+1}`);
  }
 }
 assert.equal(state.history.length,100);
 time+=120000;
 act('new:all');
 act(`answer:${state.session.id}:0:-1`);
 act(`stop:${state.session.id}`);
 assert.equal(await store.save('learner',state,0),true);
 const report=await store.adminStatistics(time);
 assert.match(report,/Пользователей: 1/);
 assert.match(report,/Начато тестов: 102\n/);
 assert.match(report,/Пройдено полностью: 101\n/);
 assert.match(report,/Досрочно завершено: 1\n/);
 assert.match(report,/Полных прохождений: 0 \/ 101\n/);
 assert.match(report,/Досрочных завершений: 1 \/ 1\n/);
 assert.match(report,/Ответов: 506\nВерных: 505/);
 act('delete:confirm');
 assert.equal(await store.save('learner',state,1),true);
 assert.match(await store.adminStatistics(time),/Пользователей: 0/);
});

test('owner can claim the report once and other users cannot read it', async t=>{
 const {db,store}=openStore(':memory:');
 t.after(()=>db.close());
 const sent=[];
 const api={async call(method,body){if(method==='sendMessage')sent.push(body.text);}};
 const token='t'.repeat(32);
 const send=(id,text)=>handle({update_id:sent.length+1,message:{chat:{id,type:'private'},from:{id},text}},store,api,undefined,{ADMIN_SETUP_TOKEN:token});
 await send(1,'/admin');
 assert.match(sent.at(-1),/только владельцу/);
 await send(1,'/start admin_'+'w'.repeat(32));
 assert.equal(await store.adminOwner(),null);
 await send(2,'/start admin_'+token);
 assert.equal(await store.adminOwner(),'2');
 assert.match(sent.at(-1),/Статистика бота/);
 await send(1,'/start admin_'+token);
 assert.match(sent.at(-1),/только владельцу/);
 await send(2,'/admin');
 assert.match(sent.at(-1),/Статистика бота/);
});
