// js/main.js (Final Corrected Version)

let gameScreen;
let paddle;
let ball;
let inputHandler;
let gameState;
let menu;
let levelManager;
let scoreManager;

// NEW: Use BrickPool and store the list of actively visible bricks
let brickPool;
let activeBricks = []; // Array to hold only the bricks currently in play

let levelNumberElement;
let levelTimeElement;
let levelScoreElement;
let timeBonusElement;
let totalScoreElement;
let nextLevelNumberElement;
let nextLevelBtn;

let lastTime = 0;
let frameCount = 0;
let fps = 0;

function gameLoop(currentTime) {
    // Always schedule next frame to handle input
    requestAnimationFrame(gameLoop);

    // Use fixed time step to prevent variable updates
    const deltaTime = Math.min(currentTime - lastTime, GAME_CONSTANTS.MAX_DELTA_TIME); 
    lastTime = currentTime;

    // Handle input for pause/unpause
    if (inputHandler.isEscapeJustPressed()) {
        if (gameState.isPlaying()) {
            pauseGame();
        } else if (gameState.isPaused()) {
            resumeGame();
        }
    }

    // Clear just pressed keys after checking
    inputHandler.clearJustPressed();

    // Only update game logic if playing
    if (gameState.isPlaying()) {
        updateGame(deltaTime);
    }
}

// Separate update logic to reduce main loop complexity
function updateGame(deltaTime) {
    paddle.update(deltaTime, inputHandler);
    ball.update(deltaTime);
    ball.checkPaddleCollision(paddle);

    // CRITICAL CHANGE: Loop through the activeBricks array for collision checks
    let hitBrick = null;
    let brickDestroyed = false;

    // Use activeBricks for collision checking
    for (let i = 0; i < activeBricks.length; i++) {
        const brick = activeBricks[i];
        if (brick.checkCollision(ball)) {
            hitBrick = brick;
            brickDestroyed = hitBrick.hit();
            break; // Only process one collision per frame
        }
    }
    
    if (hitBrick) {
        // Simple collision response - reverse ball's Y velocity
        ball.vy = -ball.vy;
        
        if (brickDestroyed) {
            // Remove the destroyed brick from the currently active array (not the pool)
            activeBricks.splice(activeBricks.indexOf(hitBrick), 1);
        }
        
        // Check for level completion
        if (activeBricks.length === 0) {
            levelComplete();
        }
    }

    // Check if ball is out of bounds (lose life condition)
    if (ball.isOutOfBounds()) {
        loseLife();
    }
    
    // FPS monitoring (restored original logic for simplicity)
    frameCount++;
    if (frameCount % GAME_CONSTANTS.FPS_LOG_INTERVAL === 0) {
        const currentFPS = Math.round(1000 / deltaTime);
        fps = currentFPS;
        
        if (currentFPS < GAME_CONSTANTS.MIN_ACCEPTABLE_FPS) {
            console.warn(`FPS Drop Detected: ${currentFPS} FPS at ${new Date().toISOString()}`);
        }
    }
}

function pauseGame() {
    gameState.setState("paused");
    scoreManager.pause();
    menu.show("pause");
    console.log("Game paused");
}

function resumeGame() {
    gameState.setState("playing");
    scoreManager.resume();
    menu.hide();
    console.log("Game resumed");
}

function loseLife() {
    const gameOver = scoreManager.loseLife();
    if (gameOver) {
        scoreManager.stopTimeUpdate();
        gameState.setState("gameOver");
        menu.show("gameOver");
        console.log("Game over - no lives remaining");
    } else {
        // Reset ball position but keep playing
        ball.reset(paddle);
        console.log(`Life lost - ${scoreManager.lives} lives remaining`);
    }
}

function gameOver() {
    gameState.setState("gameOver");
    menu.show("gameOver");
    console.log("Game over - ball out of bounds");
}

function levelComplete() {
    if (levelManager.isLastLevel()) {
        const finalScore = scoreManager.getFinalScore();
        gameState.setState("gameComplete");
        menu.show("gameComplete", finalScore);
    } else {
        // Pause the game and show level completion screen
        gameState.setState("levelComplete");
        scoreManager.stopTimeUpdate();
        
        // Get level completion data
        const completionData = levelManager.getLevelCompletionData(scoreManager);
        
        // Update the level completion screen
        if (levelNumberElement) levelNumberElement.textContent = completionData.level;
        if (levelTimeElement) levelTimeElement.textContent = completionData.timeSpent;
        if (levelScoreElement) levelScoreElement.textContent = completionData.score;
        if (timeBonusElement) timeBonusElement.textContent = completionData.timeBonus;
        if (totalScoreElement) totalScoreElement.textContent = completionData.totalScore;
        if (nextLevelNumberElement) nextLevelNumberElement.textContent = completionData.nextLevel;

        // Show the level completion screen (using the DOM element ID 'levelComplete')
        showScreen('levelComplete');

        // Add event listener for the next level button
        if (nextLevelBtn) {
            nextLevelBtn.onclick = () => {
                const nextLevelConfig = levelManager.nextLevel();
                levelManager.updateGameSpeed(ball, paddle);
                ball.reset(paddle);

                // CRITICAL CHANGE: Use the new LevelManager.generateLevel method
                activeBricks = levelManager.generateLevel(levelManager.currentLevel); 
                
                scoreManager.startLevel();
                gameState.setState("playing");
                showScreen('gameScreen');
            };
        }
    }
}

function restartGame() {
    // Reset all game objects
    ball.reset(paddle);
    
    // Reset level manager to level 1 and get speed config
    levelManager.reset();
    levelManager.updateGameSpeed(ball, paddle);
    scoreManager.reset();

    // CRITICAL CHANGE: Use the new LevelManager.generateLevel method
    activeBricks = levelManager.generateLevel(levelManager.currentLevel); 
    
    scoreManager.startLevel();
    gameState.setState("playing");
    menu.hide();
    console.log("Game restarted from level 1");
}

window.addEventListener("load", () => {
    console.log("Arkanoid Game - DOM-based version loaded");

    // Cache DOM references for level complete screen
    levelNumberElement = document.getElementById('levelNumber');
    levelTimeElement = document.getElementById('levelTime');
    levelScoreElement = document.getElementById('levelScore');
    timeBonusElement = document.getElementById('timeBonus');
    totalScoreElement = document.getElementById('totalScore');
    nextLevelNumberElement = document.getElementById('nextLevelNumber');
    nextLevelBtn = document.getElementById('nextLevelBtn');

    // Initialize event listeners
    const playBtn = document.getElementById('playBtn');
    const instructionsBtn = document.getElementById('instructionsBtn');
    // Assuming 'close' button is inside the modal
    const closeBtn = document.querySelector('.close'); 

    if (playBtn && instructionsBtn && closeBtn) {
        playBtn.addEventListener('click', startGame);
        instructionsBtn.addEventListener('click', showInstructions);
        closeBtn.addEventListener('click', hideInstructions);
    } else {
        console.error("Required UI elements not found!");
        return;
    }

    // Initialize basic game components
    try {
        gameState = new GameState();
        menu = new Menu();
        // NOTE: GameScreen initialized here for menu/pool access, but re-initialized in startGame
        gameScreen = new GameScreen(); 
    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please refresh the page.</div>";
    }
});

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function startGame() {
    // Show game screen before initializing components
    showScreen('gameScreen');
    
    try {
        // Initialize game objects
        inputHandler = new InputHandler();
        paddle = new Paddle();
        ball = new Ball();
        levelManager = new LevelManager();
        
        // NEW: Initialize BrickPool (Max bricks: 8 rows * 10 columns * 2 for safety)
        const MAX_BRICKS_IN_POOL = 8 * 10 * 2;
        brickPool = new BrickPool(gameScreen, MAX_BRICKS_IN_POOL);
        // Inject the pool into the LevelManager
        levelManager.setBrickPool(brickPool);

        // Configure game screen (re-initialize if needed, though constructor does most setup)
        paddle.setGameScreenWidth(gameScreen.width);
        ball.setGameScreenDimensions(gameScreen.width, gameScreen.height);
        ball.positionOnPaddle(paddle);

        // Add objects to game screen (Ball and Paddle elements were created in their constructors)
        gameScreen.addGameObject(paddle); // This calls gameScreen.appendChild(paddle.element)
        gameScreen.addGameObject(ball);   // This calls gameScreen.appendChild(ball.element)

        // Initialize score manager
        scoreManager = new ScoreManager();
        scoreManager.addToGameScreen(gameScreen);

        // Set up menu
        menu.setCallbacks(resumeGame, restartGame, returnToHome);
        gameScreen.element.appendChild(menu.element);

        // CRITICAL CHANGE: Generate bricks immediately using the new pooling method
        activeBricks = levelManager.generateLevel(levelManager.getCurrentLevel());

        // Start game after bricks are set up
        scoreManager.startLevel();
        gameState.setState("playing");
        requestAnimationFrame(gameLoop);
        console.log("Game ready - use Arrow Keys or A/D to move paddle, ESC to pause");

    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
}

function returnToHome() {
    // Stop time tracking
    scoreManager.stopTimeUpdate();

    // Reset game state
    gameState.setState("menu");
    
    // Reset objects using the pool's clear method
    ball.reset(paddle);
    levelManager.clearBricks(); // Calls brickPool.resetPool()
    levelManager.reset();
    scoreManager.reset();
    
    // Hide menus and show home screen
    menu.hide();
    showScreen('homepage');

    // The game screen elements (paddle, ball, bricks) remain in the DOM but are reset/hidden.
}

function showInstructions() {
    document.getElementById('instructionsModal').style.display = 'block';
}

function hideInstructions() {
    document.getElementById('instructionsModal').style.display = 'none';
}