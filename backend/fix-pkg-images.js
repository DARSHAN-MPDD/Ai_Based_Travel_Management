const { pool } = require('./config/database');

const packageFixes = [
  { name: 'Chikmagalur Coffee Retreat', image: '/images/packages/karnataka/chikmagalur/package_103/chikmagalur_coffee_retreat_1.jpg' },
  { name: 'Wayanad Wildlife Explorer', image: '/images/packages/kerala/wayanad/package_191/wayanad_tour_package_1.jpg' },
  { name: 'Munnar Tea Garden Escape', image: '/images/packages/kerala/munnar/package_188/munnar_tour_package_1.jpg' },
  { name: 'Ooty Hill Station Classic', image: '/images/packages/tamil-nadu/ooty/package_259/ooty_tour_package_1.jpg' },
  { name: 'Manali Adventure Mania', image: '/images/packages/himachal-pradesh/manali/package_174/manali_tour_package_1.jpg' }
];

async function fixPackageImages() {
  console.log('Fixing package images...');
  
  for (const pkg of packageFixes) {
    try {
      const [result] = await pool.execute(
        'UPDATE travel_packages SET image_url = ? WHERE name = ?',
        [pkg.image, pkg.name]
      );
      
      if (result.affectedRows > 0) {
        console.log(`✓ Updated ${pkg.name} -> ${pkg.image}`);
      } else {
        console.log(`⚠ Package not found: ${pkg.name}`);
      }
    } catch (e) {
      console.error(`✗ Error updating ${pkg.name}:`, e.message);
    }
  }
  
  console.log('\nDone fixing package images!');
  process.exit(0);
}

fixPackageImages().catch(e => { console.error(e); process.exit(1); });