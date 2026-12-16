import {adminReport, moscowDay} from './analytics.js';
export class Store {
 constructor(db){this.db=db;}
 async load(id){const row=await this.db.prepare('SELECT body,version FROM users WHERE id=?').bind(id).first();return row?{state:JSON.parse(row.body),version:row.version}:{state:null,version:0};}
 async save(id,state,version){const q=version===0?this.db.prepare('INSERT OR IGNORE INTO users(id,body,version) VALUES(?,?,1)').bind(id,JSON.stringify(state)):this.db.prepare('UPDATE users SET body=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(state),id,version);const r=await q.run();return Number(r.meta.changes)===1;}
 async adminOwner(){const row=await this.db.prepare("SELECT value FROM metadata WHERE key='admin_owner'").bind().first();return row?.value ?? null;}
 async claimAdmin(id){await this.db.prepare("INSERT OR IGNORE INTO metadata(key,value) VALUES('admin_owner',?)").bind(String(id)).run();return await this.adminOwner()===String(id);}
 async adminStatistics(now=Date.now()){
  const base="FROM users WHERE COALESCE(json_extract(body,'$.deleted'),0)=0";
  const [total,periods,topicData]=await Promise.all([
   this.db.prepare(`SELECT COUNT(*) AS users,
    SUM(CASE WHEN json_extract(body,'$.analytics.started')>0 THEN 1 ELSE 0 END) AS learners,
    SUM(CASE WHEN json_extract(body,'$.analytics.completed')>0 THEN 1 ELSE 0 END) AS graduates,
    SUM(json_extract(body,'$.analytics.started')) AS started,
    SUM(json_extract(body,'$.analytics.completed')) AS completed,
    SUM(json_extract(body,'$.analytics.early')) AS early,
    SUM(json_extract(body,'$.analytics.answered')) AS answered,
    SUM(json_extract(body,'$.analytics.correct')) AS correct,
    SUM(json_extract(body,'$.analytics.unknown')) AS unknown,
    SUM(json_extract(body,'$.analytics.scoreSum')) AS scoreSum,
    SUM(CASE WHEN json_type(body,'$.session')='object' THEN 1 ELSE 0 END) AS open,
    SUM(CASE WHEN json_extract(body,'$.session.paused')=1 THEN 1 ELSE 0 END) AS paused ${base}`).bind().first(),
   this.db.prepare(`SELECT
    COUNT(DISTINCT CASE WHEN d.key=? AND json_extract(d.value,'$.active')=1 THEN u.id END) AS activeToday,
    COUNT(DISTINCT CASE WHEN json_extract(d.value,'$.active')=1 THEN u.id END) AS activeWeek,
    SUM(CASE WHEN d.key=? THEN json_extract(d.value,'$.started') ELSE 0 END) AS startedToday,
    SUM(json_extract(d.value,'$.started')) AS startedWeek,
    SUM(CASE WHEN d.key=? THEN json_extract(d.value,'$.completed') ELSE 0 END) AS completedToday,
    SUM(json_extract(d.value,'$.completed')) AS completedWeek,
    SUM(CASE WHEN d.key=? THEN json_extract(d.value,'$.early') ELSE 0 END) AS earlyToday,
    SUM(json_extract(d.value,'$.early')) AS earlyWeek
    FROM users u, json_each(u.body,'$.analytics.days') d
    WHERE COALESCE(json_extract(u.body,'$.deleted'),0)=0 AND d.key>=? AND d.key<=?`)
    .bind(moscowDay(now),moscowDay(now),moscowDay(now),moscowDay(now),moscowDay(now-6*86400000),moscowDay(now)).first(),
   this.db.prepare(`SELECT json_group_array(json_object('key',key,'value',json_object('answered',answered,'correct',correct))) AS rows FROM (
    SELECT t.key,SUM(json_extract(t.value,'$.answered')) AS answered,SUM(json_extract(t.value,'$.correct')) AS correct
    FROM users u,json_each(u.body,'$.analytics.topics') t WHERE COALESCE(json_extract(u.body,'$.deleted'),0)=0 GROUP BY t.key ORDER BY answered DESC,t.key
   )`).bind().first()
  ]);
  return adminReport(total,periods,JSON.parse(topicData.rows),now);
 }
}
