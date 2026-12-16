import {openStore} from './local-store.js';
import {Telegram,handle} from './telegram.js';
const api=new Telegram(process.env.BOT_TOKEN);const {db,store}=openStore();const webhook=await api.call('getWebhookInfo',{});if(webhook.url){console.error('У бота уже установлен webhook. Локальный polling не запущен.');process.exitCode=1;db.close();}else{
 await api.call('getMe',{});await api.call('setMyCommands',{commands:[{command:'start',description:'Главное меню'},{command:'stats',description:'Моя статистика'},{command:'privacy',description:'О данных'},{command:'delete_data',description:'Удалить мой прогресс'}]});
 let offset=Number(db.prepare('SELECT value FROM metadata WHERE key=?').get('offset')?.value||0);let running=true;process.on('SIGINT',()=>{running=false;});process.on('SIGTERM',()=>{running=false;});console.log('Бот запущен. Для остановки: Ctrl+C.');
 while(running){try{const updates=await api.call('getUpdates',{offset,timeout:25,allowed_updates:['message','callback_query']});for(const update of updates){await handle(update,store,api,process.env.AUTHOR_URL,process.env);offset=update.update_id+1;db.prepare('INSERT OR REPLACE INTO metadata(key,value) VALUES(?,?)').run('offset',String(offset));}}catch(e){console.error(e.message.startsWith('Telegram')?e.message:'Не удалось обработать обновление; повтор через 3 секунды.');await new Promise(r=>setTimeout(r,3000));}}
 db.close();}
