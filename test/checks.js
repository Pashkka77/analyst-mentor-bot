import assert from 'node:assert/strict';
import {openStore} from '../src/local-store.js';
import {handle} from '../src/telegram.js';
import {empty,reduce,summary,reportHtml} from '../src/core.js';
import {questions,topics} from '../src/questions.js';
import {Store} from '../src/store.js';
import worker from '../src/worker.js';
export async function runChecks(){
 const passed=[];const opts={random:()=>0.4,now:()=>100000};let step=1;const send=(s,action)=>reduce(s,{updateId:step++,action},opts);
 assert.equal(questions.length,30);assert.equal(new Set(questions.map(q=>q.id)).size,30);for(const q of questions){assert.ok(topics[q.topic]);assert.ok(q.options[q.correct]);assert.ok(q.explanation.length>30);}passed.push('30 valid unique questions');
 let r=send(null,'new:all'),s=r.state,id=s.session.id;assert.equal(s.session.ids.length,5);assert.equal(new Set(s.session.ids).size,5);passed.push('unique quiz selection');
 const q=questions.find(q=>q.id===s.session.ids[0]);r=send(s,'answer:'+id+':0:'+q.correct);s=r.state;assert.equal(s.session.answers.length,1);assert.equal(s.session.phase,'feedback');
 const duplicate=reduce(s,{updateId:step-1,action:'answer:'+id+':0:1'},opts);assert.equal(JSON.stringify(duplicate.state),JSON.stringify(s));assert.equal(duplicate.messages.length,0);passed.push('duplicate update ignored');
 s=send(s,'answer:'+id+':0:1').state;assert.equal(s.session.answers.length,1);passed.push('old answer button cannot answer twice');
 s=send(s,'pause:'+id).state;assert.equal(s.session.paused,true);s=send(s,'resume').state;assert.equal(s.session.answers.length,1);assert.equal(s.session.phase,'feedback');passed.push('pause/resume preserves feedback');
 s=send(s,'next:'+id+':1').state;assert.equal(s.session.phase,'question');s=send(s,'answer:'+id+':1:-1').state;assert.equal(s.mistakes.length,1);passed.push('unknown answer enters revision');
 s=send(s,'stop:'+id).state;const score=summary(s.history[0]);assert.equal(score.right,1);assert.equal(score.unknown,1);assert.equal(score.unanswered,3);assert.equal(score.percent,20);assert.equal(s.session,null);passed.push('early completion denominator');
 r=send(s,'errors');assert.equal(r.state.session.ids.length,1);passed.push('mistakes-only selection');
 const evil=structuredClone(s.history[0]);evil.answers[0].question.prompt='<script>alert(1)</script>';assert.ok(!reportHtml(evil).includes('<script>'));passed.push('HTML report escapes content');
 assert.equal(send(s,'delete:confirm').state.history.length,0);passed.push('delete progress');
 const {db,store}=openStore(':memory:');assert.equal(await store.save('a',s,0),true);assert.equal(await store.save('a',empty(),0),false);const loaded=await store.load('a');assert.equal(JSON.stringify(loaded.state),JSON.stringify(s));assert.equal(await store.save('a',s,loaded.version),true);assert.equal(await store.save('a',empty(),loaded.version),false);assert.equal((await store.load('b')).state,null);db.close();passed.push('SQLite persistence, user isolation and compare-and-swap');
 assert.equal((await worker.fetch(new Request('https://bot.test/telegram',{method:'POST'}),{})).status,403);assert.equal((await worker.fetch(new Request('https://bot.test/health'),{})).status,200);assert.equal((await worker.fetch(new Request('https://bot.test/nope'),{})).status,404);passed.push('webhook authentication and routes');
 const local=openStore(':memory:');const sent=[];const api={async call(method,body){sent.push({method,body});}};
 await handle({update_id:1,message:{chat:{id:123,type:'private'},from:{id:123,is_bot:false},text:'/start'}},local.store,api);
 assert.equal(sent[0].method,'sendMessage');assert.match(sent[0].body.text,/Тренажёр/);
 await handle({update_id:2,callback_query:{id:'cb',from:{id:123,is_bot:false},message:{chat:{id:123,type:'private'}},data:'new:all'}},local.store,api);
 assert.equal((await local.store.load('123')).state.session.ids.length,5);local.db.close();passed.push('Telegram handler with local SQLite adapter');return passed;
}
