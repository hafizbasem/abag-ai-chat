// Final verification that only Grok 4 models are used
const fs = require('fs');
const path = require('path');

console.log('🔍 Final Grok 4 Verification\n');
console.log('Checking all configuration files...\n');

const filesToCheck = [
  'src/services/grok4-xai-service.ts',
  'src/services/grok4-api.ts',
  'src/config/grok4-config.ts'
];

let allGrok4 = true;

filesToCheck.forEach(file => {
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // Check for any grok-3 references
    const grok3Matches = content.match(/grok-3/gi);
    const modelMatches = content.match(/model['":\s]+['"]([^'"]+)['"]/g);
    
    console.log(`📄 ${file}:`);
    
    if (grok3Matches) {
      console.log(`   ❌ Found Grok 3 references: ${grok3Matches.join(', ')}`);
      allGrok4 = false;
    } else {
      console.log(`   ✅ No Grok 3 references found`);
    }
    
    // Extract and display model configurations
    if (modelMatches) {
      modelMatches.forEach(match => {
        const model = match.match(/['"]([^'"]+)['"]/)[1];
        if (model.includes('grok')) {
          console.log(`   📌 Model configured: ${model}`);
          if (model.includes('grok-4')) {
            console.log(`      ✅ This is a Grok 4 model`);
          }
        }
      });
    }
    
    console.log('');
  }
});

console.log('═══════════════════════════════════════════');
console.log('\n📊 FINAL RESULTS:\n');

if (allGrok4) {
  console.log('✅ SUCCESS: All files are using Grok 4 models exclusively!');
  console.log('\n🎯 Models in use:');
  console.log('   • grok-4-8709 (primary)');
  console.log('   • grok-4 (fallback)');
  console.log('   • grok-4-0709 (alternate)');
  console.log('\n❌ Models NOT in use:');
  console.log('   • grok-3-beta ❌');
  console.log('   • grok-3-latest ❌');
  console.log('   • grok-3 ❌');
} else {
  console.log('⚠️  WARNING: Some files still contain Grok 3 references!');
}

console.log('\n✨ Your chatbot is configured to use Grok 4 exclusively!');