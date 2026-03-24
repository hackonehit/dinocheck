const { getPrice } = require('./calculator');

console.log("Testing Calculator Pricing logic...\n");

// Settings: minLevel=300
// Dinos: Managarmr (3000), Rex (2000), Giga (5000)

let passed = 0;
let total = 0;

function assertEqual(name, actual, expected) {
    total++;
    if (actual === expected) {
        console.log(`✅ [PASS] ${name} -> ${actual}`);
        passed++;
    } else {
        console.error(`❌ [FAIL] ${name} -> Expected ${expected}, got ${actual}`);
    }
}

// Test 1: Managarmr Lv 299 (Level 200-299 => 50% = 1500)
let result = getPrice("Managarmr", 299);
assertEqual("Managarmr < 300", result.finalPrice, 1500);

// Test 1b: Managarmr Lv 150 (Level 100-199 => 30% = 900)
result = getPrice("Managarmr", 150);
assertEqual("Managarmr 100-200", result.finalPrice, 900);

// Test 2: Managarmr Lv 300 (Level == 300 -> 60% of 3000 = 1800)
result = getPrice("Managarmr", 300);
assertEqual("Managarmr == 300", result.finalPrice, 1800);

// Test 3: Managarmr Lv 450 (Level > 300 -> 60% of 3000 = 1800)
result = getPrice("Managarmr", 450);
assertEqual("Managarmr > 300", result.finalPrice, 1800);

// Test 4: Managarmr Lv 10 (Level < 100 => 10% = 300)
result = getPrice("Managarmr", 10);
assertEqual("Managarmr Lv 10", result.finalPrice, 300);

// Test 5: What if highLevelPercent was 0.5? minPrice is 0.6. 
// math in code: Math.max(discountedHigh, absoluteMin)
// if level 300 and highLevelPercent was 0.2: 3000 * (300/300) * 0.2 = 600. max(600, 3000 * 0.6) = 1800.
// This works according to the code.

console.log(`\nResults: ${passed}/${total} tests passed.`);
if (passed !== total) process.exit(1);
