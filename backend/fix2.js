const { pool } = require('./config/database');
async function run(){
  const [s]=await pool.execute('SELECT id FROM states');
  for(const r of s){const n=(r.id%12)+1; await pool.execute('UPDATE states SET cover_image=? WHERE id=?',['/images/'+n+'.1.jpg',r.id]);}
  const [d]=await pool.execute('SELECT id FROM destinations');
  for(const r of d){const n=(r.id%12)+1; const i=(r.id%4)+1; await pool.execute('UPDATE destinations SET cover_image=? WHERE id=?',['/images/'+n+'.'+i+'.jpg',r.id]);}
  console.log('fixed');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
