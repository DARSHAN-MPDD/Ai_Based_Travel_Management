const { pool } = require('./config/database');
async function run(){
  const [states]=await pool.execute('SELECT id FROM states');
  for(const s of states){
    const n = (s.id % 48) + 1;
    const img = `/images/${n}.1.jpg`;
    await pool.execute('UPDATE states SET cover_image=? WHERE id=?',[img,s.id]);
  }
  const [dests]=await pool.execute('SELECT id FROM destinations');
  for(const d of dests){
    const n = (d.id % 48) + 1;
    const idx = (d.id % 4) + 1;
    const img = `/images/${n}.${idx}.jpg`;
    await pool.execute('UPDATE destinations SET cover_image=? WHERE id=?',[img,d.id]);
  }
  console.log('images updated');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
