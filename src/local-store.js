import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,readFileSync} from 'node:fs';
import {dirname} from 'node:path';
import {Store} from './store.js';
export function openStore(path='data/bot.sqlite'){
 if(path!==':memory:')mkdirSync(dirname(path),{recursive:true});const db=new DatabaseSync(path);db.exec(readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));
 const adapter={prepare(sql){return {bind(...params){return {async first(){return db.prepare(sql).get(...params)||null;},async run(){return {meta:{changes:Number(db.prepare(sql).run(...params).changes)}};}};}};}};
 return {db,store:new Store(adapter)};
}
