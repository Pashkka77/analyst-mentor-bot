export class Store {
 constructor(db){this.db=db;}
 async load(id){const row=await this.db.prepare('SELECT body,version FROM users WHERE id=?').bind(id).first();return row?{state:JSON.parse(row.body),version:row.version}:{state:null,version:0};}
 async save(id,state,version){const q=version===0?this.db.prepare('INSERT OR IGNORE INTO users(id,body,version) VALUES(?,?,1)').bind(id,JSON.stringify(state)):this.db.prepare('UPDATE users SET body=?,version=version+1 WHERE id=? AND version=?').bind(JSON.stringify(state),id,version);const r=await q.run();return Number(r.meta.changes)===1;}
}
