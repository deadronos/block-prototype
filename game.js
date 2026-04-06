// Tetris Game with T-Spin and Combo Detection
// Task: 571f0191-2dc5-4dc6-a880-cee5363cd6b7

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next');
const nextCtx = nextCanvas.getContext('2d');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const COLORS = {
    I: '#00f0f0', O: '#f0f000', T: '#a000f0', S: '#00f000',
    Z: '#f00000', J: '#0000f0', L: '#f0a000'
};

const SHAPES = {
    I: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
    O: [[1,1],[1,1]],
    T: [[0,1,0],[1,1,1],[0,0,0]],
    S: [[0,1,1],[1,1,0],[0,0,0]],
    Z: [[1,1,0],[0,1,1],[0,0,0]],
    J: [[1,0,0],[1,1,1],[0,0,0]],
    L: [[0,0,1],[1,1,1],[0,0,0]]
};

// SRS piece definitions with rotation states
const PIECES = {
    I: { shapes: [[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],[[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],[[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],[[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]]], color: COLORS.I },
    O: { shapes: [[[1,1],[1,1]],[[1,1],[1,1]],[[1,1],[1,1]],[[1,1],[1,1]]], color: COLORS.O },
    T: { shapes: [[[0,1,0],[1,1,1],[0,0,0]],[[0,1,0],[0,1,1],[0,1,0]],[[0,0,0],[1,1,1],[0,1,0]],[[1,1,0],[1,1,0],[0,1,0]]], color: COLORS.T },
    S: { shapes: [[[0,1,1],[1,1,0],[0,0,0]],[[0,1,0],[0,1,1],[0,0,1]],[[0,0,0],[0,1,1],[1,1,0]],[[1,0,0],[1,1,0],[0,1,0]]], color: COLORS.S },
    Z: { shapes: [[[1,1,0],[0,1,1],[0,0,0]],[[0,0,1],[0,1,1],[0,1,0]],[[0,0,0],[1,1,0],[0,1,1]],[[0,1,0],[1,1,0],[1,0,0]]], color: COLORS.Z },
    J: { shapes: [[[1,0,0],[1,1,1],[0,0,0]],[[0,1,1],[0,1,0],[0,1,0]],[[0,0,0],[1,1,1],[0,0,1]],[[0,1,0],[0,1,0],[1,1,0]]], color: COLORS.J },
    L: { shapes: [[[0,0,1],[1,1,1],[0,0,0]],[[0,1,0],[0,1,0],[0,1,1]],[[0,0,0],[1,1,1],[1,0,0]],[[1,1,0],[0,1,0],[0,1,0]]], color: COLORS.L }
};

// SRS wall kick data
const WALL_KICKS = {
    'JLSTZ': {
        '0>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
        '1>0': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
        '1>2': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
        '2>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
        '2>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
        '3>2': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
        '3>0': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
        '0>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]]
    },
    'I': {
        '0>1': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
        '1>0': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
        '1>2': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
        '2>1': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
        '2>3': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
        '3>2': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
        '3>0': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
        '0>3': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]]
    }
};

// Game state
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let combo = 0;
let gameOver = false;
let paused = false;
let lastMove = null; // Track last movement type: 'rotate', 'left', 'right', 'down', 'drop'
let lastRotation = -1; // Track rotation index for T-spin detection
let bag = [];
let softDropping = false;

// Line clear score values
const LINE_SCORES = [0, 100, 300, 500, 800];

// T-Spin score values
const T_SPIN_SCORES = {
    mini: { 0: 100, 1: 200 }, // T-Spin Mini (0 or 1 line)
    single: 400,
    double: 1200,
    triple: 3200
};

// Combo bonus values (2+ combo)
const COMBO_BONUS = [0, 0, 100, 200, 400, 800, 1600, 3200, 6400];

// Initialize board
function initBoard() {
    board = [];
    for (let r = 0; r < ROWS; r++) {
        board.push(new Array(COLS).fill(null));
    }
}

// 7-bag randomizer
function getNextPiece() {
    if (bag.length === 0) {
        bag = Object.keys(PIECES);
        // Fisher-Yates shuffle
        for (let i = bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [bag[i], bag[j]] = [bag[j], bag[i]];
        }
    }
    return bag.pop();
}

// Create a new piece
function createPiece(type) {
    const piece = PIECES[type];
    return {
        type: type,
        shapes: piece.shapes,
        color: piece.color,
        rotation: 0,
        x: Math.floor((COLS - piece.shapes[0][0].length) / 2),
        y: 0
    };
}

// Get current shape matrix
function getShape(piece) {
    return piece.shapes[piece.rotation % 4];
}

// Check collision
function collides(piece, offsetX = 0, offsetY = 0, rotation = null) {
    const shape = rotation !== null ? piece.shapes[rotation % 4] : getShape(piece);
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c]) {
                const newX = piece.x + c + offsetX;
                const newY = piece.y + r + offsetY;
                if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
                if (newY >= 0 && board[newY][newX]) return true;
            }
        }
    }
    return false;
}

// Lock piece to board
function lockPiece() {
    const shape = getShape(currentPiece);
    let locked = false;
    
    // First check if this was a T-Spin
    const isT Spin = checkTSpin(currentPiece, shape);
    
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c]) {
                const boardY = currentPiece.y + r;
                const boardX = currentPiece.x + c;
                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.color;
                }
                if (boardY < 0) {
                    locked = true; // Game over
                }
            }
        }
    }
    
    if (locked) {
        gameOver = true;
        return;
    }
    
    // Clear lines and calculate score
    const cleared = clearLines();
    
    // T-Spin detection and scoring
    let tSpinType = null;
    if (isTSpin) {
        tSpinType = detectTSpinType(currentPiece, shape);
    }
    
    // Calculate score
    calculateScore(cleared, tSpinType);
    
    // Spawn next piece
    currentPiece = nextPiece;
    nextPiece = createPiece(getNextPiece());
    lastMove = null; // Reset last move on new piece
    lastRotation = -1;
}

// Check if T-Spin conditions are met
function checkTSpin(piece, shape) {
    // Must be a T piece
    if (piece.type !== 'T') return false;
    
    // Last move must have been a rotation
    if (lastMove !== 'rotate') return false;
    
    // Check if piece was kicked by wall kick
    // If the piece can't be locked in its final position, it was kicked
    return true;
}

// Detect T-Spin type based on lines cleared
function detectTSpinType(piece, shape) {
    // T-Spin Mini: only 2 corners filled (less definitive)
    // T-Spin: 3+ corners filled
    
    const corners = getCorners(piece, shape);
    const filledCorners = corners.filter(c => c).length;
    
    // Also check line clears to determine T-Spin Single/Double/Triple
    return { filledCorners, isTSpin: filledCorners >= 3 };
}

// Get the 4 corner cells around a T-piece
function getCorners(piece, shape) {
    // T-piece has its center at a specific cell
    // For T in default orientation:
    // The corners are: front-left, front-right, back-left, back-right
    // "Front" is the direction the T-piece is pointing
    
    const centerOffsets = {
        // For each rotation, the center of the T is at different relative position
        0: { x: 1, y: 1 }, // T pointing up - center is at (1,1) in shape
        1: { x: 1, y: 1 }, // T pointing right
        2: { x: 1, y: 1 }, // T pointing down
        3: { x: 1, y: 1 }  // T pointing left
    };
    
    // Get the bounding box of the piece
    let minX = COLS, maxX = -1, minY = ROWS, maxY = -1;
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c]) {
                const px = piece.x + c;
                const py = piece.y + r;
                minX = Math.min(minX, px);
                maxX = Math.max(maxX, px);
                minY = Math.min(minY, py);
                maxY = Math.max(maxY, py);
            }
        }
    }
    
    // Corner positions (relative to piece bounding box)
    // For T-spin, we check cells at the corners of the bounding box
    const corners = [
        { x: minX - 1, y: minY - 1 }, // top-left
        { x: maxX + 1, y: minY - 1 }, // top-right
        { x: minX - 1, y: maxY + 1 }, // bottom-left
        { x: maxX + 1, y: maxY + 1 }  // bottom-right
    ];
    
    return corners.map(corner => isCornerFilled(corner.x, corner.y));
}

// Check if a corner cell is filled (board, wall, or floor)
function isCornerFilled(x, y) {
    // Floor (y >= ROWS) counts as filled
    if (y >= ROWS) return true;
    // Wall (x < 0 or x >= COLS) counts as filled
    if (x < 0 || x >= COLS) return true;
    // Empty cell
    if (y < 0) return false;
    // Board cell
    return board[y][x] !== null;
}

// Clear completed lines
function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(cell => cell !== null)) {
            board.splice(r, 1);
            board.unshift(new Array(COLS).fill(null));
            cleared++;
            r++; // Check same row again
        }
    }
    return cleared;
}

// Calculate and add score
function calculateScore(linesCleared, tSpinType) {
    let points = 0;
    let bonusText = '';
    
    // First apply combo bonus (before T-Spin bonus per requirements)
    if (combo >= 2) {
        const comboBonus = COMBO_BONUS[Math.min(combo, COMBO_BONUS.length - 1)];
        points += comboBonus;
        if (combo > 1) {
            bonusText = `${combo}-Combo! +${comboBonus}`;
        }
    }
    
    // Update combo counter
    if (linesCleared > 0) {
        combo++;
    } else {
        combo = 0;
    }
    
    // Apply T-Spin bonus (overrides normal line clear scores)
    if (tSpinType && tSpinType.isTSpin) {
        if (tSpinType.filledCorners >= 3) {
            if (linesCleared === 1) {
                points += T_SPIN_SCORES.single;
                showNotification('T-SPIN SINGLE! +' + T_SPIN_SCORES.single);
            } else if (linesCleared === 2) {
                points += T_SPIN_SCORES.double;
                showNotification('T-SPIN DOUBLE! +' + T_SPIN_SCORES.double);
            } else if (linesCleared >= 3) {
                points += T_SPIN_SCORES.triple;
                showNotification('T-SPIN TRIPLE! +' + T_SPIN_SCORES.triple);
            }
        }
    } else if (linesCleared > 0) {
        // Normal line clear score
        const baseScore = LINE_SCORES[Math.min(linesCleared, LINE_SCORES.length - 1)];
        points += baseScore * level;
        if (bonusText) showNotification(bonusText);
    }
    
    score += points;
    lines += linesCleared;
    
    // Level up every 10 lines
    const newLevel = Math.floor(lines / 10) + 1;
    if (newLevel > level) {
        level = newLevel;
    }
    
    updateUI();
}

// Show notification
function showNotification(text) {
    const notif = document.getElementById('notification');
    notif.textContent = text;
    notif.classList.add('show');
    setTimeout(() => notif.classList.remove('show'), 1500);
}

// Update UI
function updateUI() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
    document.getElementById('combo').textContent = combo > 1 ? combo : '';
}

// Move piece
function move(dir) {
    if (!collides(currentPiece, dir, 0)) {
        currentPiece.x += dir;
        lastMove = dir > 0 ? 'right' : 'left';
        return true;
    }
    return false;
}

// Rotate piece with wall kicks
function rotate(dir) {
    const oldRotation = currentPiece.rotation;
    const newRotation = (currentPiece.rotation + dir + 4) % 4;
    
    // Get wall kick offsets
    const kickKey = `${oldRotation}>${newRotation}`;
    const kicks = WALL_KICKS[currentPiece.type === 'I' ? 'I' : 'JLSTZ'][kickKey] || [[0,0]];
    
    for (const [dx, dy] of kicks) {
        if (!collides(currentPiece, dx, -dy, newRotation)) {
            currentPiece.rotation = newRotation;
            currentPiece.x += dx;
            currentPiece.y -= dy;
            lastMove = 'rotate';
            return true;
        }
    }
    return false;
}

// Soft drop
function softDrop() {
    if (!collides(currentPiece, 0, 1)) {
        currentPiece.y++;
        score += 1;
        lastMove = 'down';
        return true;
    }
    return false;
}

// Hard drop
function hardDrop() {
    let dropped = 0;
    while (!collides(currentPiece, 0, 1)) {
        currentPiece.y++;
        dropped++;
    }
    score += dropped * 2;
    lastMove = 'drop';
    lockPiece();
}

// Draw
function draw() {
    ctx.fillStyle = '#16213e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw board
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (board[r][c]) {
                drawBlock(ctx, c, r, board[r][c]);
            }
        }
    }
    
    // Draw ghost piece
    if (currentPiece && !gameOver) {
        let ghostY = currentPiece.y;
        while (!collides(currentPiece, 0, ghostY - currentPiece.y + 1)) {
            ghostY++;
        }
        const shape = getShape(currentPiece);
        ctx.globalAlpha = 0.3;
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    drawBlock(ctx, currentPiece.x + c, ghostY + r, currentPiece.color);
                }
            }
        }
        ctx.globalAlpha = 1;
    }
    
    // Draw current piece
    if (currentPiece && !gameOver) {
        const shape = getShape(currentPiece);
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    drawBlock(ctx, currentPiece.x + c, currentPiece.y + r, currentPiece.color);
                }
            }
        }
    }
    
    // Draw next piece
    nextCtx.fillStyle = '#16213e';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    if (nextPiece) {
        const shape = nextPiece.shapes[0];
        const offsetX = (nextCanvas.width - shape[0].length * 20) / 2 / 20;
        const offsetY = (nextCanvas.height - shape.length * 20) / 2 / 20;
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    drawBlock(nextCtx, offsetX + c, offsetY + r, nextPiece.color, 0.8);
                }
            }
        }
    }
}

function drawBlock(context, x, y, color, scale = 1) {
    const size = BLOCK_SIZE * scale;
    const offset = (BLOCK_SIZE - size) / 2;
    context.fillStyle = color;
    context.fillRect(x * BLOCK_SIZE + offset, y * BLOCK_SIZE + offset, size, size);
    context.strokeStyle = 'rgba(255,255,255,0.3)';
    context.strokeRect(x * BLOCK_SIZE + offset, y * BLOCK_SIZE + offset, size, size);
}

// Game loop
let lastTime = 0;
let dropCounter = 0;
let dropInterval = 1000;

function update(time = 0) {
    const deltaTime = time - lastTime;
    lastTime = time;
    
    if (!paused && !gameOver) {
        dropCounter += deltaTime;
        if (dropCounter > dropInterval) {
            if (!collides(currentPiece, 0, 1)) {
                currentPiece.y++;
                lastMove = 'down';
            } else {
                lockPiece();
            }
            dropCounter = 0;
        }
        
        // Faster drop at higher levels
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);
    }
    
    draw();
    requestAnimationFrame(update);
}

// Input handling
document.addEventListener('keydown', e => {
    if (gameOver) return;
    
    switch(e.key) {
        case 'ArrowLeft': move(-1); break;
        case 'ArrowRight': move(1); break;
        case 'ArrowDown': softDropping = true; softDrop(); break;
        case 'ArrowUp': rotate(1); break;
        case ' ': hardDrop(); e.preventDefault(); break;
        case 'p': case 'P': paused = !paused; break;
    }
});

document.addEventListener('keyup', e => {
    if (e.key === 'ArrowDown') softDropping = false;
});

// Initialize game
initBoard();
currentPiece = createPiece(getNextPiece());
nextPiece = createPiece(getNextPiece());
updateUI();
requestAnimationFrame(update);
