/**
 * NOT RUN by the app or by deploy.
 *
 * The registry used to show 18 flat categories. The screen now groups those
 * names under six heads without rewriting documents.
 * This script would set headId on existing assetCategories. It does not delete
 * categories or assets. It is a preview until someone runs it on purpose.
 */
const groups = {
  it: ['ANIS IT & Electronics', 'ANIS Audio Visual', 'ANIS Electrical Appliances'],
  furniture: ['ANIS Furniture', 'ANIS Classroom Materials'],
  lab: ['ANIS Laboratory Equipment', 'ANIS Library & Books'],
  sports: ['ANIS Sports Equipment', 'ANIS Playground Equipment', 'ANIS Musical Instruments'],
  property: ['ANIS Building & Property', 'ANIS Vehicles'],
  office: ['ANIS Office Equipment', 'ANIS Security Equipment', 'ANIS Kitchen & Canteen', 'ANIS Medical & First Aid', 'ANIS Cleaning Equipment', 'ANIS Others'],
};

console.log('Preview of headId that would be set. No Firestore write is performed.');
for (const [headId, names] of Object.entries(groups)) {
  for (const name of names) console.log(`${name} -> ${headId}`);
}
if (process.argv.includes('--write')) {
  console.log('Refusing to write. Apply headId from a trusted machine after a backup.');
  process.exit(1);
}
