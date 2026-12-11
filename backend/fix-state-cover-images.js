const { pool } = require('./config/database');

const stateSlugs = [
  'andhra-pradesh',
  'arunachal-pradesh',
  'assam',
  'bihar',
  'chhattisgarh',
  'goa',
  'gujarat',
  'haryana',
  'himachal-pradesh',
  'jharkhand',
  'karnataka',
  'kerala',
  'madhya-pradesh',
  'maharashtra',
  'manipur',
  'meghalaya',
  'mizoram',
  'nagaland',
  'odisha',
  'punjab',
  'rajasthan',
  'sikkim',
  'tamil-nadu',
  'telangana',
  'tripura',
  'uttar-pradesh',
  'uttarakhand',
  'west-bengal',
  'andaman-nicobar',
  'chandigarh',
  'dadra-nagar-haveli-daman-diu',
  'delhi',
  'jammu-kashmir',
  'ladakh',
  'lakshadweep',
  'puducherry'
];

async function fixStateImages() {
  console.log('Fixing state cover images...');
  
  for (const slug of stateSlugs) {
    const newImagePath = `/images/states/${slug}.jpg`;
    
    try {
      const [result] = await pool.execute(
        'UPDATE states SET cover_image = ? WHERE slug = ?',
        [newImagePath, slug]
      );
      
      if (result.affectedRows > 0) {
        console.log(`✓ Updated ${slug} -> ${newImagePath}`);
      } else {
        console.log(`⚠ State not found: ${slug}`);
      }
    } catch (e) {
      console.error(`✗ Error updating ${slug}:`, e.message);
    }
  }
  
  console.log('\nDone fixing state cover images!');
  process.exit(0);
}

fixStateImages().catch(e => {
  console.error(e);
  process.exit(1);
});