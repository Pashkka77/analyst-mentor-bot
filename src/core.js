import {trackAnalytics} from './analytics.js';
import {questions,topics} from './questions.js';
export const empty=()=>({session:null,history:[],mistakes:[],lastUpdate:-1});
const button=(text,callback_data)=>({text,callback_data});
const msg=(text,rows=[])=>({text,reply_markup:{inline_keyboard:rows}});
const menu=()=>msg('🎯 Тренажёр аналитика\n\nПривет! Здесь можно прогнать вопросы перед техсобесом на системного или бизнес-аналитика. Выбери ответ, а я разберу, почему он подходит и что можно добавить на собесе.\n\nНачни с пяти вопросов или выбери тему.',[[button('⚡ Экспресс · 5 вопросов','new:all')],[button('📚 Выбрать тему','topics')],[button('▶️ Продолжить','resume')],[button('🔁 Работа над ошибками','errors')],[button('📊 Моя статистика','stats')],[button('👤 Об авторе','about')]]);
const shuffle=(list,random)=>{const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function summary(s){const answered=s.answers.length;const right=s.answers.filter(a=>a.choice===a.question.correct).length;const unknown=s.answers.filter(a=>a.choice===-1).length;return {total:s.ids.length,answered,right,wrong:answered-right-unknown,unknown,unanswered:s.ids.length-answered,percent:Math.round(100*right/s.ids.length)};}
function result(s){const r=summary(s);const per=Object.entries(topics).flatMap(([id,name])=>{const a=s.answers.filter(a=>a.question.topic===id);return a.length?[name+': '+a.filter(x=>x.choice===x.question.correct).length+' из '+a.length+' отвеченных']:[];});return msg('🏁 '+(r.unanswered?'Подведём итог досрочного теста':'Разберём результат')+'\n\nВопросов: '+r.total+'\n✅ Верно: '+r.right+'\n❌ Неверно: '+r.wrong+'\n🤔 Не знаю: '+r.unknown+'\n⏭ Без ответа: '+r.unanswered+'\n🎯 Результат: '+r.percent+'% от всех вопросов\n\n'+per.join('\n'),[[button('📄 Разбор · HTML','report:'+s.id)],[button('🔁 Работа над ошибками','errors')],[button('🏠 Главное меню','menu')]]);}
function current(s){if(s.phase==='feedback'){const a=s.answers.at(-1),q=a.question;const correct=a.choice===q.correct;const feedback=correct?'✅ Засчитываю: '+q.options[q.correct]:a.choice===-1?'📘 Давай разберём.\nПодходящий вариант: '+q.options[q.correct]:'📘 Ты выбрал: '+q.options[a.choice]+'\nПодходящий вариант: '+q.options[q.correct];return msg(feedback+'\n\nНа собесе можно объяснить так: '+q.explanation,[[button(s.answers.length===s.ids.length?'🏁 Результат':'➡️ Далее','next:'+s.id+':'+s.answers.length)],[button('⏸ Пауза','pause:'+s.id)]]);}const q=questions.find(q=>q.id===s.ids[s.answers.length]);return msg('📚 '+topics[q.topic]+' · '+(s.answers.length+1)+'/'+s.ids.length+'\n\n'+q.prompt+'\n\n'+q.options.map((o,i)=>String.fromCharCode(65+i)+'. '+o).join('\n'),[q.options.map((_,i)=>button(String.fromCharCode(65+i),'answer:'+s.id+':'+s.answers.length+':'+i)),[button('🤔 Не знаю','answer:'+s.id+':'+s.answers.length+':-1')],[button('⏸ Пауза','pause:'+s.id),button('🏁 Завершить','stop:'+s.id)]]);}
function reduceCore(input,event,{random=Math.random,now=Date.now,author='https://github.com/Pashkka77'}={}){
 const state=structuredClone(input||empty());const messages=[];let report=null;
 if(!Number.isSafeInteger(event.updateId)||event.updateId<=state.lastUpdate)return {state,messages,report};
 state.lastUpdate=event.updateId;const action=event.action||'menu';const s=state.session;const [kind,id,pos,choice]=action.split(':');
 const finish=()=>{s.completedAt=now();state.history.push(structuredClone(s));state.history=state.history.slice(-100);state.session=null;messages.push(result(s));};
 if(action==='/start'||action==='/menu'||action==='menu')messages.push(menu());
 else if(action==='topics')messages.push(msg('📚 Выбери тему',Object.entries(topics).map(([id,name])=>[button(name,'new:'+id)]).concat([[button('🏠 Меню','menu')]])));
 else if(kind==='new'||action==='errors'){
   if(s){messages.push(msg('У тебя уже есть начатый тест. Продолжим с того же места или закончим и посмотрим результат?',[[button('▶️ Продолжить','resume')],[button('🏁 Завершить','stop:'+s.id)]]));}
   else{const pool=action==='errors'?questions.filter(q=>state.mistakes.includes(q.id)):questions.filter(q=>id==='all'||q.topic===id);if(!pool.length)messages.push(msg('Здесь пока нечего разбирать. Вернись в меню и выбери другой режим.',[[button('🏠 Меню','menu')]]));else{state.session={id:now().toString(36)+Math.floor(random()*1e6).toString(36),ids:shuffle(pool,random).slice(0,action==='errors'?10:5).map(q=>q.id),answers:[],phase:'question',paused:false,startedAt:now()};messages.push(current(state.session));}}
 }
 else if(action==='resume') {if(s){s.paused=false;messages.push(current(s));}else messages.push(msg('Продолжать пока нечего. Начни тест из главного меню.',[[button('🏠 Меню','menu')]]));}
 else if(kind==='answer'&&s&&id===s.id&&!s.paused&&s.phase==='question'&&Number(pos)===s.answers.length){const q=questions.find(q=>q.id===s.ids[s.answers.length]);const n=Number(choice);if(Number.isInteger(n)&&n>=-1&&n<q.options.length){s.answers.push({question:structuredClone(q),choice:n});state.mistakes=state.mistakes.filter(id=>id!==q.id);if(n!==q.correct)state.mistakes.push(q.id);s.phase='feedback';messages.push(current(s));}}
 else if(kind==='next'&&s&&id===s.id&&!s.paused&&s.phase==='feedback'&&Number(pos)===s.answers.length){if(s.answers.length===s.ids.length)finish();else{s.phase='question';messages.push(current(s));}}
 else if(kind==='pause'&&s&&id===s.id){s.paused=true;messages.push(msg('⏸ Поставил тест на паузу. Когда вернёшься, жми «Продолжить».',[[button('▶️ Продолжить','resume')],[button('🏠 Меню','menu')]]));}
 else if(kind==='stop'&&s&&id===s.id) finish();
 else if(action==='stats'||action==='/stats'){const done=state.history;const right=done.reduce((n,s)=>n+summary(s).right,0);const all=done.reduce((n,s)=>n+summary(s).answered,0);messages.push(msg('📊 Последние '+done.length+' завершённых тестов\nОтветов: '+all+'\nВерно: '+right+'\nНа повторение: '+state.mistakes.length+' вопросов',[[button('🏠 Меню','menu')]]));}
 else if(kind==='report'){const item=state.history.find(s=>s.id===id);if(item)report=item;else messages.push(msg('Этот разбор уже недоступен. В истории остаются последние 100 тестов.'));}
 else if(action==='about'||action==='/about')messages.push(msg('👤 Открытый проект для подготовки аналитиков.\nАвтор и исходники: '+author+'\n\nВопросы и объяснения подготовлены для этого проекта. Это тренажёр, а не оценка профессиональной квалификации.',[[button('🏠 Меню','menu')]]));
 else if(action==='/privacy')messages.push(msg('Сохраняем Telegram ID, ответы, историю последних 100 тестов, прогресс и накопительные счётчики прохождений и активности. Автор видит общую статистику без списка участников. Имя и телефон не сохраняем. Данные нужны для статистики и продолжения теста. Удалить их, включая твои счётчики: /delete_data.'));
 else if(action==='/delete_data')messages.push(msg('Удалить твой прогресс, ошибки и историю без возможности восстановления?',[[button('Удалить мои данные','delete:confirm')],[button('Отмена','menu')]]));
 else if(action==='delete:confirm'){const fresh=empty();fresh.lastUpdate=event.updateId;return {state:fresh,messages:[msg('Прогресс удалён.',[[button('🏠 Меню','menu')]])],report:null};}
 else if(!messages.length)messages.push(msg('Похоже, это кнопка из старого сообщения. Жми «Продолжить», чтобы вернуться к текущему вопросу.',[[button('▶️ Продолжить','resume')],[button('🏠 Меню','menu')]]));
 return {state,messages,report};
}
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export function reportHtml(s){const r=summary(s);return '<!doctype html><html lang="ru"><meta charset="utf-8"><title>Разбор теста</title><style>body{font:17px/1.6 system-ui;max-width:800px;margin:40px auto;padding:0 20px;color:#172334}article{border-top:1px solid #ddd;margin-top:24px;padding-top:20px}small{color:#536273}@media print{article{break-inside:avoid}}</style><h1>Тренажёр аналитика</h1><p>Верно: '+r.right+' из '+r.total+' · '+r.percent+'%. Без ответа: '+r.unanswered+'.</p>'+s.answers.map((a,i)=>'<article><small>'+escape(topics[a.question.topic])+'</small><h2>'+(i+1)+'. '+escape(a.question.prompt)+'</h2><p>Твой ответ: '+escape(a.choice===-1?'Не знаю':a.question.options[a.choice])+'</p><p><strong>Правильный ответ: '+escape(a.question.options[a.question.correct])+'</strong></p><p>'+escape(a.question.explanation)+'</p></article>').join('')+'<p>PDF: открой этот файл в браузере → Печать → Сохранить как PDF.</p></html>';}

export function reduce(input, event, options = {}) {
 const output = reduceCore(input, event, options);
 if (Number.isSafeInteger(event.updateId) && event.updateId > (input?.lastUpdate ?? -1)) {
   trackAnalytics(input, output.state, event.action, (options.now || Date.now)());
 }
 return output;
}
