// --- 1. GAME DATA & PROBABILITIES ---
const SYMBOLS = {
    AEW_LOGO: 'assets/aew-logo.png',
    CHAIR: 'assets/chair.png',
    BELT: 'assets/belt.png',
    BOOT: 'assets/boot.png',
    TABLE: 'assets/table.png',
    LADDER: 'assets/ladder.png',
    MICROPHONE: 'assets/microphone.png',
    BELL: 'assets/bell.png',
    CHIP: 'assets/chip.png'
};

const REGULAR_SYMBOLS = [
    SYMBOLS.CHAIR, SYMBOLS.BELT, SYMBOLS.BOOT, SYMBOLS.TABLE, 
    SYMBOLS.LADDER, SYMBOLS.MICROPHONE, SYMBOLS.BELL, SYMBOLS.CHIP
];

let currentGameResult = null;
let scratchedCount = 0;

// --- 2. UI CONTROLLERS ---
const uiOverlay = document.getElementById('ui-overlay');
const playAgainBtn = document.getElementById('play-again-btn');
const entryForm = document.getElementById('entry-form');
const introScreen = document.getElementById('intro-screen');

playAgainBtn.addEventListener('click', () => {
    window.location.reload();
});

// Handle form submission and transition to the game
entryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Fade out the intro screen to reveal the pristine game board
    introScreen.style.opacity = '0';
    
    setTimeout(() => {
        introScreen.style.visibility = 'hidden';
        introScreen.style.pointerEvents = 'none';
    }, 400);

    // (Firebase data capture will go here later)
});

function showMessage(title, body) {
    uiOverlay.classList.add('active');
    document.getElementById('message-title').innerText = title;
    document.getElementById('message-body').innerText = body;
}

// --- 3. GAME INITIALIZATION ---
function initializeGame() {
    const symbolsToRender = determineOutcome();
    setupTurnbuckles(symbolsToRender);
}

function determineOutcome() {
    const rand = Math.random() * 100; 
    let selectedSymbols = [];

    if (rand < 5) {
        currentGameResult = 'merch';
        selectedSymbols = [SYMBOLS.AEW_LOGO, SYMBOLS.AEW_LOGO, SYMBOLS.AEW_LOGO];
    } else if (rand < 30) {
        currentGameResult = 'discount_20';
        const sym = REGULAR_SYMBOLS[Math.floor(Math.random() * REGULAR_SYMBOLS.length)];
        selectedSymbols = [sym, sym, sym];
    } else if (rand < 80) {
        currentGameResult = 'discount_10';
        const sym = REGULAR_SYMBOLS[Math.floor(Math.random() * REGULAR_SYMBOLS.length)];
        selectedSymbols = [sym, sym, sym];
    } else {
        currentGameResult = 'lose';
        const sym1 = REGULAR_SYMBOLS[Math.floor(Math.random() * REGULAR_SYMBOLS.length)];
        let sym2 = REGULAR_SYMBOLS[Math.floor(Math.random() * REGULAR_SYMBOLS.length)];
        while(sym1 === sym2) sym2 = REGULAR_SYMBOLS[Math.floor(Math.random() * REGULAR_SYMBOLS.length)];
        selectedSymbols = [sym1, sym1, sym2].sort(() => 0.5 - Math.random());
    }

    return selectedSymbols;
}

function setupTurnbuckles(symbols) {
    const turnbuckles = [1, 2, 3];
    turnbuckles.forEach((id, index) => {
        const imgElement = document.getElementById(`symbol-${id}`);
        imgElement.src = symbols[index];
        imgElement.style.display = 'block';
        initCanvasScratch(id);
    });
}

function initCanvasScratch(id) {
    const canvas = document.getElementById(`canvas-${id}`);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    
    canvas.width = 600; 
    canvas.height = 300; 

    const coverImg = new Image();
    coverImg.src = 'assets/turnbuckle-cover.png'; 
    coverImg.onload = () => ctx.drawImage(coverImg, 0, 0, canvas.width, canvas.height);

    let isDrawing = false, isRevealed = false;
    ctx.lineJoin = "round"; 
    ctx.lineCap = "round"; 
    ctx.lineWidth = 70; 

    function getPosition(e) {
        const rect = canvas.getBoundingClientRect();
        let clientX = e.type.includes('touch') ? (e.touches[0] || e.changedTouches[0]).clientX : e.clientX;
        let clientY = e.type.includes('touch') ? (e.touches[0] || e.changedTouches[0]).clientY : e.clientY;
        return {
            x: (clientX - rect.left) * (canvas.width / rect.width),
            y: (clientY - rect.top) * (canvas.height / rect.height)
        };
    }

    function scratchStart(e) {
        if (isRevealed) return;
        isDrawing = true;
        const pos = getPosition(e);
        ctx.globalCompositeOperation = "destination-out"; 
        ctx.beginPath(); 
        ctx.moveTo(pos.x, pos.y);
    }

    function scratchMove(e) {
        if (!isDrawing || isRevealed) return;
        e.preventDefault(); 
        const pos = getPosition(e);
        ctx.lineTo(pos.x, pos.y); 
        ctx.stroke();
        
        if (Math.random() > 0.7) checkReveal(); 
    }

    function scratchEnd() {
        if (!isDrawing) return;
        isDrawing = false;
        checkReveal(); 
    }

    function checkReveal() {
        if (isRevealed) return;
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let transparentPixels = 0;
        
        for (let i = 3; i < pixels.length; i += 4) {
            if (pixels[i] < 128) transparentPixels++;
        }

        // Snap to clear at 40%
        if ((transparentPixels / (pixels.length / 4)) * 100 >= 40) {
            isRevealed = true;
            
            // Instantly snap to completely cleared
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            canvas.style.opacity = '0'; 
            setTimeout(() => {
                canvas.style.display = 'none'; 
                scratchedCount++;
                if (scratchedCount === 3) handleGameComplete();
            }, 300); 
        }
    }

    canvas.addEventListener('mousedown', scratchStart); 
    canvas.addEventListener('mousemove', scratchMove);
    canvas.addEventListener('mouseup', scratchEnd); 
    canvas.addEventListener('mouseleave', scratchEnd);
    
    canvas.addEventListener('touchstart', scratchStart, { passive: false }); 
    canvas.addEventListener('touchmove', scratchMove, { passive: false }); 
    canvas.addEventListener('touchend', scratchEnd);
}

// --- 4. END GAME HANDLING ---
function handleGameComplete() {
    setTimeout(() => {
        if (currentGameResult === 'merch') {
            showMessage("🔥 JACKPOT!", "You matched 3 AEW Logos! You are entered to win signed AEW Merchandise!");
        } else if (currentGameResult === 'discount_20') {
            showMessage("💰 20% OFF!", "You matched 3 symbols! Here is your 20% ShopAEW discount code: DON2024-20");
        } else if (currentGameResult === 'discount_10') {
            showMessage("👍 10% OFF!", "You matched 3 symbols! Here is your 10% ShopAEW discount code: DON2024-10");
        } else {
            showMessage("❌ NO MATCH", "No match today. Come back tomorrow and try again!");
        }
    }, 400); 
}

window.onload = initializeGame;