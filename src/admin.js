export async function handleAdmin({text, action, userId, chatId, callbackId, store, api, settings}) {
 const setup=text?.match(/^\/start(?:@\w+)?\s+admin_([A-Za-z0-9_-]{32,128})\s*$/);
 if (!setup && action!=='/admin' && action!=='admin:stats') return false;
 if (callbackId) await api.call('answerCallbackQuery',{callback_query_id:callbackId});
 let owner=await store.adminOwner();
 if (setup && !owner && settings.ADMIN_SETUP_TOKEN && setup[1]===settings.ADMIN_SETUP_TOKEN) {
  if (await store.claimAdmin(userId)) owner=String(userId);
 }
 if (owner!==String(userId)) {
  await api.call('sendMessage',{chat_id:chatId,text:'🔒 Статистика бота доступна только владельцу.'});
  return true;
 }
 await api.call('sendMessage',{chat_id:chatId,text:await store.adminStatistics(),reply_markup:{inline_keyboard:[[{text:'🔄 Обновить',callback_data:'admin:stats'}],[{text:'🏠 Главное меню',callback_data:'menu'}]]}});
 return true;
}
