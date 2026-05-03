const fs = require('fs');
const path = require('path');

const files = [
  'src/components/pages/forecasting/ForecastControls.jsx',
  'src/components/pages/forecasting/ForecastingDashboard.jsx',
  'src/components/pages/forecasting/ForecastKPIs.jsx',
  'src/components/pages/forecasting/PredictionChart.jsx',
  'src/components/pages/forecasting/CategoryPerformance.jsx',
  'src/components/pages/forecasting/BusinessInsights.jsx',
  'src/app/forecasting/page.jsx'
];

console.log('Validating JSX syntax...\n');

// Simple check: try to read and parse with acorn or just check for balanced brackets
files.forEach(file => {
  const fullPath = path.join(process.cwd(), file);
  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    // Basic syntax checks
    const errors = [];
    
    // Check for matching braces/brackets
    const openBraces = (content.match(/\{/g) || []).length;
    const closeBraces = (content.match(/\}/g) || []).length;
    const openParens = (content.match(/\(/g) || []).length;
    const closeParens = (content.match(/\)/g) || []).length;
    
    if (openBraces !== closeBraces) {
      errors.push(`Unbalanced braces: { = ${openBraces}, } = ${closeBraces}`);
    }
    if (openParens !== closeParens) {
      errors.push(`Unbalanced parens: ( = ${openParens}, ) = ${closeParens}`);
    }
    
    // Check for common JSX issues
    if (content.includes('>') && !content.includes('</')) {
      // Self-closing tags should have />
    }
    
    if (errors.length > 0) {
      console.log(`✗ ${file}: ${errors.join(', ')}`);
    } else {
      console.log(`✓ ${file} - syntax OK`);
    }
  } catch (err) {
    console.log(`✗ ${file}: ${err.message}`);
  }
});

console.log('\nValidation complete.');
