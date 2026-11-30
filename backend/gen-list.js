const { pool } = require('./config/database');
const fs = require('fs');
async function run(){
  const [states]=await pool.execute('SELECT id,name,slug FROM states ORDER BY name');
  let out='';
  for(const s of states){
    out += s.name + '\n';
    const [ds]=await pool.execute('SELECT name FROM destinations WHERE state_id=? ORDER BY name',[s.id]);
    ds.forEach((d,i)=> out += '  '+(i+1)+'. '+d.name+'\n');
    out += '\n';
  }
  fs.writeFileSync('F:/Ai based travel management system1/states_destinations.txt', out);
  console.log('done');
  process.exit(0);
}
run().catch(e=>{console.error(e);process.exit(1);});
