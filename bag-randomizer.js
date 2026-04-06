/**
 * 7-Bag Randomizer — Tetris Piece Sequencer
 * ------------------------------------------
 * Implements the industry-standard 7-bag randomizer:
 *   1. Fill a bag with all 7 tetrominoes [I, O, T, J, L, S, Z]
 *   2. Fisher-Yates shuffle the bag
 *   3. Pop pieces from the bag until empty
 *   4. Refill and reshuffle when the bag runs out
 *
 * Guarantees no more than 4 of any piece in a row (the maximum possible
 * in any sequence), while maintaining randomness within each bag.
 *
 * Task: 8c2e399f-bc38-4684-9ae3-b95f694383a1
 */

const TETROMINOES = ['I', 'O', 'T', 'J', 'L', 'S', 'Z'];

/**
 * Fisher-Yates (Knuth) shuffle — O(n), in-place, unbiased.
 */
function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

/**
 * Creates a new 7-bag randomizer instance.
 * Call next() to get the next piece string.
 */
function createBagRandomizer() {
  let bag = [];
  let history = [];   // tracks last N pieces for preview/testing

  function refill() {
    bag = shuffle([...TETROMINOES]);
  }

  function next() {
    if (bag.length === 0) refill();
    const piece = bag.pop();
    history.push(piece);
    if (history.length > 100) history.shift(); // cap history size
    return piece;
  }

  function peek() {
    // Returns what the next piece will be without consuming it
    if (bag.length === 0) refill();
    return bag[bag.length - 1];
  }

  function getBag() {
    // Returns a copy of current bag contents (oldest → newest = front → back of array)
    return [...bag];
  }

  function getHistory(count = 100) {
    return [...history].slice(-count);
  }

  function reset() {
    bag = [];
    history = [];
    refill();
  }

  // Initialise on construction
  refill();

  return { next, peek, getBag, getHistory, reset };
}

export { createBagRandomizer, TETROMINOES };
export default createBagRandomizer;
