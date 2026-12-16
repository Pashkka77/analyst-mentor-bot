import {reduce,reportHtml} from './core.js';
import {handleAdmin} from './admin.js';
export class Telegram {
 constructor(token){if(!/^\d+:[A-Za-z0-9_-]+$/.test(token||''))throw Error('Укажи BOT_TOKEN в .env');this.token=token;}
 async call(method,body){let response;try{response=await fetch('https://api.telegram.org/bot'+this.token+'/'+method,{method:'POST',headers:body instanceof FormData?undefined:{'content-type':'application/json'},body:body instanceof FormData?body:JSON.stringify(body),signal:AbortSignal.timeout(method==='getUpdates'?40000:15000)});}catch{throw Error('Telegram: сетевая ошибка');}const data=await response.json();if(!data.ok)throw Error('Telegram API: '+data.error_code);return data.result;}
}
export async function handle(update,store,api,author,settings={}){
 const callback=update.callback_query;const message=callback?.message||update.message;
 if(!message||message.chat.type!=='private')return;
 const user=callback?.from||message.from;if(!user||user.is_bot)return;
 const action=callback?.data||message.text?.split(/\s/)[0]||'menu';
 if(await handleAdmin({text:message.text,action,userId:String(user.id),chatId:message.chat.id,callbackId:callback?.id,store,api,settings}))return;
 // Optimistic locking prevents duplicate callbacks from overwriting progress.
 let output;for(let attempt=0;attempt<5;attempt++){const loaded=await store.load(String(user.id));output=reduce(loaded.state,{updateId:update.update_id,action},{author});if(await store.save(String(user.id),output.state,loaded.version))break;if(attempt===4)throw Error('Concurrent update; retry');}
 if(callback)await api.call('answerCallbackQuery',{callback_query_id:callback.id});
 for(const messageBody of output.messages)await api.call('sendMessage',{chat_id:message.chat.id,...messageBody});
 if(output.report){const form=new FormData();form.set('chat_id',String(message.chat.id));form.set('document',new Blob([reportHtml(output.report)],{type:'text/html;charset=utf-8'}),'razbor.html');await api.call('sendDocument',form);}
}
