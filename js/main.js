// js/main.js (Final Code with Fixed Time Step and Pooling)

let gameScreen;
let paddle;
let ball;
let inputHandler;
let gameState;
let menu;
let levelManager;
let scoreManager;
let gameBackgroundElement;

// NEW: API and Scoreboard UI elements
let scoreboardScreen; 

// NEW: Use BrickPool and store the list of actively visible bricks
let brickPool;

// Game Loop and Performance Variables
let lastTime = 0;
let frameCount = 0;
let fps = 0;

// CRITICAL: Global variable for Fixed Time Step
let timeAccumulator = 0; 


function gameLoop(currentTime) {
    // 1. Schedule next frame UNCONDITIONALLY
    requestAnimationFrame(gameLoop);

    // 2. Calculate elapsed time since last frame
    const deltaTime = currentTime - lastTime;
    lastTime = currentTime;

    // 3. Cap deltaTime to prevent the "spiral of death"
    const cappedDeltaTime = Math.min(deltaTime, GAME_CONSTANTS.MAX_DELTA_TIME); 

    // Handle input for pause/unpause (Runs every frame, even when paused)
    if (inputHandler.isEscapeJustPressed()) {
        if (gameState.isPlaying()) {
            pauseGame();
        } else if (gameState.isPaused()) {
            resumeGame();
        }
    }
    
    // 4. Fixed Time Step Logic (Only runs if playing)
    if (gameState.isPlaying()) {
        timeAccumulator += cappedDeltaTime;
        
        // Define the fixed physics step
        const fixedStep = GAME_CONSTANTS.FRAME_TIME;

        // Run physics/logic updates in fixed steps
        while (timeAccumulator >= fixedStep) {
            updateGame(fixedStep); // Pass the FIXED step size to game logic
            timeAccumulator -= fixedStep;
        }
    } else if (gameState.isPaused()) {
        // CRITICAL PAUSE FIX: Clear accumulator to prevent game logic from "catching up" on unpause
        timeAccumulator = 0; 
    }

    // --- Rendering Step (Runs once per requestAnimationFrame call) ---
    // Render is typically only needed if we are playing or paused and want to show the pause screen overlay
    if (gameState.isPlaying() || gameState.isPaused()) {
        // Assuming renderVisuals() handles the rendering based on current state
        renderVisuals();
    }
    
    // 5. FPS monitoring (tracks the actual render FPS)
    frameCount++;
    if (frameCount % GAME_CONSTANTS.FPS_LOG_INTERVAL === 0) {
        const currentFPS = Math.round(1000 / deltaTime); 
        fps = currentFPS;
        
        if (currentFPS < GAME_CONSTANTS.MIN_ACCEPTABLE_FPS) {
            //console.warn(`FPS Drop Detected: ${currentFPS} FPS at ${new Date().toISOString()}`);
        }
    }
    
    // 🚨 CRITICAL FIX: Clear the "just pressed" state ONLY after ALL game logic has checked it.
    inputHandler.clearJustPressed(); 
}

/**
 * NEW FUNCTION: Handles all DOM/visual updates once per RAF call.
 * This separates costly visual operations from the physics loop.
 */
function renderVisuals() {
    // This is the only place scoreManager.render() is called now.
    scoreManager.render(); 
}

// inside main.js

function updateGame(deltaTime) {
    // deltaTime is the fixed step (e.g., 16.67ms)
    
    // 1. Update the paddle
    paddle.update(deltaTime, inputHandler);
    
    // 2. Handle Ball State
    if (ball.getIsAttached()) {
        // The ball must actively track the paddle's position every frame
        ball.positionOnPaddle(paddle);
        
        // Check for ball release input
        if (inputHandler.isSpacebarJustPressed()) {
            ball.release();
        }
    } else {
        // If NOT attached, update the ball's movement and check collisions
        ball.update(deltaTime);
        ball.checkPaddleCollision(paddle);
    }
    
    // Check brick collisions
    let hitBrick = null;
    let brickDestroyed = false;

    // --- Use the authoritative O(1) list from the pool ---
    const activeBricksList = brickPool.getActiveBricks(); 

    // Iterate through activeBricks for collision checks
    for (let i = 0; i < activeBricksList.length; i++) {
        const brick = activeBricksList[i];
        if (brick.checkCollision(ball)) {
            hitBrick = brick;
            brickDestroyed = hitBrick.hit(); // hit() sets brick.isDestroyed = true
            break; // Only process one collision per fixed step
        }
    }
    
    if (hitBrick) {
        // Simple collision response - reverse ball's Y velocity
        ball.vy = -ball.vy;
        
        if (brickDestroyed) {
            // Return the brick to the pool manager.
            brickPool.returnBrick(hitBrick); 
        }
        
        // Check for level completion
        if (activeBricksList.length === 0) {
            levelComplete();
        }
    }

    // Check if ball is out of bounds (lose life condition)
    if (ball.isOutOfBounds()) {
        loseLife();
    }
}

function pauseGame() {
    gameState.setState("paused");
    scoreManager.pause();
    timeAccumulator = 0; // Ensure accumulator is zeroed
    menu.show("pause");
    //console.log("Game paused");
}

function resumeGame() {
    gameState.setState("playing");
    scoreManager.resume();
    menu.hide();
    //console.log("Game resumed");
}

function loseLife() {
    const gameOver = scoreManager.loseLife();
    if (gameOver) {
        // REPLACE: scoreManager.stopTimeUpdate(); gameState.setState("gameOver"); menu.show("gameOver");
        // NEW: Use centralized endGame logic
        endGame(false); 
    } else {
        // NEW: Ball reset automatically attaches the ball to the paddle.
        ball.reset(paddle);
    }
}

function gameOver() {
    gameState.setState("gameOver");
    menu.show("gameOver");
    //console.log("Game over - ball out of bounds");
}

function levelComplete() {
    if (levelManager.isLastLevel()) {
        endGame(true);
    } else {
        // Pause the game
        gameState.setState("levelComplete");
        
        // 1. Get level completion data *BEFORE* stopping the timer
        const completionData = levelManager.getLevelCompletionData(scoreManager); 
        
        // 2. STOP the timer only after reading the final time
        scoreManager.stopTimeUpdate();
        
        // 3. Delegate UI update and 'Next Level' button setup to UIManager
        UIManager.updateLevelComplete(completionData, nextLevelClicked);
    }
}

/**
 * Handles the logic when the 'Next Level' button is clicked.
 */
function nextLevelClicked() {
    levelManager.nextLevel();
    levelManager.updateGameSpeed(ball, paddle);
    
    // NEW: Ball reset automatically attaches the ball to the paddle.
    ball.reset(paddle); 

    // Use the new LevelManager.generateLevel method
    levelManager.generateLevel(levelManager.currentLevel); 
    
    // Delegate background update to UIManager
    UIManager.updateGameBackground(levelManager.getBackgroundPath(levelManager.getCurrentLevel()));
    
    scoreManager.startLevel();
    gameState.setState("playing");
    UIManager.showScreen('gameScreen');
}


function restartGame() {
    // Reset all game objects
    ball.reset(paddle);
    
    // Reset level manager to level 1 and get speed config
    levelManager.reset();
    levelManager.updateGameSpeed(ball, paddle);
    scoreManager.reset();

    // Use the new LevelManager.generateLevel method
    levelManager.generateLevel(levelManager.getCurrentLevel()); // No longer need to store return value
    
    scoreManager.startLevel();
    gameState.setState("playing");
    menu.hide();
    //console.log("Game restarted from level 1");
}

window.addEventListener("load", () => {
    // Initialize API Service
    apiService = new APIService('http://localhost:8080'); 

    // Initialize UIManager and give it the API and the global callbacks
    UIManager.setCallbacks(startGame, returnToHome);
    UIManager.init(apiService, playerName); 
    
    // The rest of the event listener logic is now simpler:

    // Initialize basic game components
    try {
        gameState = new GameState();
        menu = new Menu();
        // Initialize GameScreen globally, components will be appended here.
        gameScreen = new GameScreen(); 
    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
});

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// js/main.js (Corrected startGame function)

function startGame() {
    UIManager.showScreen('gameScreen');
    
    try {
        // Initialize game objects
        inputHandler = new InputHandler();
        paddle = new Paddle();
        ball = new Ball();
        levelManager = new LevelManager();
        
        // **CORRECTED:** Only use the delegated function from UIManager
        UIManager.updateGameBackground(levelManager.getBackgroundPath(levelManager.getCurrentLevel()));


        // Initialize BrickPool (Max bricks: 8 rows * 10 columns * 2 for safety)
        const MAX_BRICKS_IN_POOL = 8 * 10 * 2;
        brickPool = new BrickPool(gameScreen, MAX_BRICKS_IN_POOL);
        levelManager.setBrickPool(brickPool);

        // Configure game screen
        paddle.setGameScreenWidth(gameScreen.width);
        ball.setGameScreenDimensions(gameScreen.width, gameScreen.height);
        ball.positionOnPaddle(paddle);

        // Add objects to game screen
        gameScreen.addGameObject(paddle); 
        gameScreen.addGameObject(ball);   

        // Initialize score manager
        scoreManager = new ScoreManager();
        scoreManager.addToGameScreen(gameScreen);

        // Set up menu
        menu.setCallbacks(resumeGame, restartGame, returnToHome);
        gameScreen.element.appendChild(menu.element);

        // Initialize fixed time step variables
        lastTime = performance.now(); // Initialize lastTime to current timestamp
        timeAccumulator = 0;
        
        // Generate bricks
        levelManager.generateLevel(levelManager.getCurrentLevel()); 

        // Start game after bricks are set up
        scoreManager.startLevel();
        gameState.setState("playing");
        requestAnimationFrame(gameLoop);

    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
}


function returnToHome() {
    scoreManager.stopTimeUpdate();

    gameState.setState("menu");
    
    // --- CRITICAL FIXES: Remove DOM elements for the old game session ---
    
    // 1. Remove Paddle and Ball elements
    if (paddle && paddle.element && paddle.element.parentElement) {
        paddle.element.parentElement.removeChild(paddle.element);
    }
    if (ball && ball.element && ball.element.parentElement) {
        ball.element.parentElement.removeChild(ball.element);
    }
    
    // 2. NEW FIX: Remove ScoreManager's UI elements (CRITICAL FOR THIS BUG)
    if (scoreManager) {
        // The elements were added to the gameScreen, so remove them from the gameScreen element.
        gameScreen.removeChild(scoreManager.scoreElement);
        gameScreen.removeChild(scoreManager.timeElement);
        gameScreen.removeChild(scoreManager.livesElement);
    }
    // --------------------------------------------------------------------
    
    // Reset game logic state
    levelManager.clearBricks(); 
    levelManager.reset();
    scoreManager.reset(); 
    
    // Hide menus and show home screen
    menu.hide();
    UIManager.showScreen('homepage'); 
}

function showInstructions() {
    document.getElementById('instructionsModal').style.display = 'block';
}

function hideInstructions() {
    document.getElementById('instructionsModal').style.display = 'none';
}

// js/main.js (UPDATED endGame function)

/**
 * Central function to handle game end (win or lose).
 * Delegates score submission and UI display to the ScoreboardUI module.
 * @param {boolean} didWin - True if the player won all levels.
 */
function endGame(didWin) {
    // Delegate the entire complex logic to the new module
    ScoreboardUI.endGameLogic(didWin, scoreManager, gameState, returnToHome);
}

