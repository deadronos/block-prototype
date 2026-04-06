/**
 * 7-Bag Randomizer — Node.js test
 * Run: node test.mjs
 */
import { createBagRandomizer, TETROMINOES } from './bag-randomizer.js';

function assert(condition, msg) {
  if (!condition) throw new Error(`FAIL: ${msg}`);
  console.log(`  ✓ ${msg}`);
}

console.log('\n=== 7-Bag Randomizer Tests ===\n');

// Test 1: All 7 tetrominoes present in fresh bag
{
  const rng = createBagRandomizer();
  const bag = rng.getBag();
  assert(bag.length === 7, `Fresh bag has 7 pieces (got ${bag.length})`);
  TETROMINOES.forEach(t => assert(bag.includes(t), `Bag contains ${t}`));
}

// Test 2: Drawing 7 pieces empties the bag and triggers refill
{
  const rng = createBagRandomizer();
  const drawn = [];
  for (let i = 0; i < 7; i++) drawn.push(rng.next());
  // After drawing all 7, bag is empty (refill only happens on next next() call)
  assert(rng.getBag().length === 0, `After 7 drawn, bag is empty (got ${rng.getBag().length})`);
  assert(drawn.length === 7, `Drew 7 pieces (got ${drawn.length})`);
  const uniq = [...new Set(drawn)];
  assert(uniq.length === 7, `All 7 unique tetrominoes in first bag (got ${uniq.length})`);
}

// Test 3: No more than 4 of same piece consecutively (7-bag guarantee)
{
  const rng = createBagRandomizer();
  const seq = [];
  // Draw 100 pieces
  for (let i = 0; i < 100; i++) seq.push(rng.next());

  // Check consecutive runs
  let maxRun = 1, curRun = 1;
  for (let i = 1; i < seq.length; i++) {
    if (seq[i] === seq[i-1]) { curRun++; maxRun = Math.max(maxRun, curRun); }
    else curRun = 1;
  }
  assert(maxRun <= 4, `Max consecutive same piece = ${maxRun} (must be ≤ 4)`);
  console.log(`  ✓ Max consecutive run in 100 pieces: ${maxRun}`);
}

// Test 4: History tracking
{
  const rng = createBagRandomizer();
  for (let i = 0; i < 15; i++) rng.next();
  const hist = rng.getHistory();
  assert(hist.length === 15, `History tracks 15 pieces (got ${hist.length})`);
}

// Test 5: Reset works
{
  const rng = createBagRandomizer();
  for (let i = 0; i < 5; i++) rng.next();
  rng.reset();
  assert(rng.getBag().length === 7, 'Reset restores bag to 7 pieces');
  assert(rng.getHistory().length === 0, 'Reset clears history');
}

// Test 6: peek() doesn't consume
{
  const rng = createBagRandomizer();
  const bagBefore = rng.getBag().length;
  const peeked = rng.peek();
  assert(rng.getBag().length === bagBefore, 'peek() does not remove piece from bag');
  assert(typeof peeked === 'string', 'peek() returns a piece string');
}

console.log('\n✅ All tests passed!\n');
