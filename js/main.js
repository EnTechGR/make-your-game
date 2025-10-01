// js/main.js (Final Code with Fixed Time Step and Pooling)

let gameScreen;
let paddle;
let ball;
let inputHandler;
let gameState;
let menu;
let levelManager;
let scoreManager;
let storyManager;
let ui;
let gameBackgroundElement;

// Godmode variables
let godmode = false;
let godmodeKeys = {
    'g': false,
    'o': false,
    'd': false
}; 
// NEW: Use BrickPool and store the list of actively visible bricks
let brickPool;
//let activeBricks = []; // Array to hold only the bricks currently in play

let levelNumberElement;
let levelTimeElement;
let levelScoreElement;
let timeBonusElement;
let totalScoreElement;
let nextLevelNumberElement;
let nextLevelBtn;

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

    // Clear just pressed keys after checking
    inputHandler.clearJustPressed();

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

    // --- NEW: Rendering Step (Runs once per requestAnimationFrame call) ---
    if (gameState.isPlaying() || gameState.isPaused()) {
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
}

/**
 * NEW FUNCTION: Handles all DOM/visual updates once per RAF call.
 * This separates costly visual operations from the physics loop.
 */
function renderVisuals() {
    // This is the only place scoreManager.render() is called now.
    scoreManager.render(); 
}

function updateGame(deltaTime) {
    // deltaTime is the fixed step (e.g., 16.67ms)
    paddle.update(deltaTime, inputHandler);
    ball.update(deltaTime);
    ball.checkPaddleCollision(paddle);

    // Check brick collisions
    let hitBrick = null;
    let brickDestroyed = false;

    // --- NEW: Use the authoritative O(1) list from the pool ---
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
            // CRITICAL FIX: Return the brick to the pool manager.
            // The pool manager (BrickPool.js) is responsible for O(1) array removal.
            brickPool.returnBrick(hitBrick); 
        }
        
        // Check for level completion
        // Check the length of the *pool's* internal active list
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

// Game control functions for StoryManager
function pauseGameForStory() {
    if (gameState.isPlaying()) {
        gameState.setState("paused");
        scoreManager.pause();
        timeAccumulator = 0;
    }
}

function resumeGameFromStory() {
    if (gameState.isPaused()) {
        gameState.setState("playing");
        scoreManager.resume();
    }
}

async function loseLife() {
    const gameOver = scoreManager.loseLife();
    if (gameOver) {
        scoreManager.stopTimeUpdate();
        gameState.setState("gameOver");
        
        // Play ending lose cutscene
        try {
            await storyManager.play('ending_lose');
        } catch (error) {
            console.error("Error playing ending cutscene:", error);
        }
        
        menu.show("gameOver");
        //console.log("Game over - no lives remaining");
    } else {
        // Reset ball position but keep playing
        ball.reset(paddle);
        //console.log(`Life lost - ${scoreManager.lives} lives remaining`);
    }
}

function gameOver() {
    gameState.setState("gameOver");
    menu.show("gameOver");
    //console.log("Game over - ball out of bounds");
}

async function levelComplete() {
    if (levelManager.isLastLevel()) {
        const finalScore = scoreManager.getFinalScore();
        gameState.setState("gameComplete");
        
        // Play ending win cutscene
        try {
            await storyManager.play('ending_win');
        } catch (error) {
            console.error("Error playing ending cutscene:", error);
        }
        
        menu.show("gameComplete", finalScore);
    } else {
        // Pause the game and show level completion screen
        gameState.setState("levelComplete");
        // 2. Get level completion data *BEFORE* stopping the timer
        // This ensures the final time is captured for the report
        const completionData = levelManager.getLevelCompletionData(scoreManager); 
        
        // 3. STOP the timer only after reading the final time
        scoreManager.stopTimeUpdate();
        
        // 4. Update the level completion screen (DOM writes outside game loop)
        if (levelNumberElement) levelNumberElement.textContent = completionData.level;
        if (levelTimeElement) levelTimeElement.textContent = completionData.timeSpent + ' seconds'; // Add units for clarity
        if (levelScoreElement) levelScoreElement.textContent = completionData.score + ' points';
        if (timeBonusElement) timeBonusElement.textContent = completionData.timeBonus + ' points';
        if (totalScoreElement) totalScoreElement.textContent = completionData.totalScore + ' points';
        if (nextLevelNumberElement) nextLevelNumberElement.textContent = completionData.nextLevel;

        showScreen('levelComplete');

        // Add event listener for the next level button
        if (nextLevelBtn) {
            nextLevelBtn.onclick = async () => {
                // Play after-level cutscene before starting next level
                try {
                    const cutsceneId = `after_level_${completionData.level}`;
                    if (storyManager.hasCutscene(cutsceneId)) {
                        await storyManager.play(cutsceneId);
                    }
                } catch (error) {
                    console.error("Error playing after-level cutscene:", error);
                }
                
                levelManager.nextLevel();
                levelManager.updateGameSpeed(ball, paddle);
                ball.reset(paddle);

                // Use the new LevelManager.generateLevel method
                levelManager.generateLevel(levelManager.currentLevel); // No longer need to store return value
                updateLevelBackground(levelManager.getCurrentLevel());
                
                scoreManager.startLevel();
                gameState.setState("playing");
                showScreen('gameScreen');
            };
        }
    }
}

/**
 * Helper function to change the game background image.
 * @param {number} level The current level number.
 */
function updateLevelBackground(level) {
    if (gameBackgroundElement && levelManager) {
        const backgroundPath = levelManager.getBackgroundPath(level);
        if (backgroundPath) {
            gameBackgroundElement.style.backgroundImage = `url(${backgroundPath})`;
        } else {
            // Fallback for levels without defined backgrounds
            gameBackgroundElement.style.backgroundImage = 'none'; 
        }
    }
}


function restartGame() {
    // Clean up existing objects
    if (ball && ball.element) {
        ball.element.remove();
    }
    if (paddle && paddle.element) {
        paddle.element.remove();
    }
    if (scoreManager) {
        scoreManager.cleanup();
    }
    
    // Create new objects
    paddle = new Paddle();
    ball = new Ball();
    scoreManager = new ScoreManager();
    
    // Configure objects
    paddle.setGameScreenWidth(gameScreen.width);
    ball.setGameScreenDimensions(gameScreen.width, gameScreen.height);
    ball.positionOnPaddle(paddle);
    
    // Add objects to game screen
    gameScreen.addGameObject(paddle);
    gameScreen.addGameObject(ball);
    scoreManager.addToGameScreen(gameScreen);
    scoreManager.setStoryManager(storyManager);
    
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
    //.log("Arkanoid Game - DOM-based version loaded");

    // Cache DOM references for level complete screen
    levelNumberElement = document.getElementById('levelNumber');
    levelTimeElement = document.getElementById('levelTime');
    levelScoreElement = document.getElementById('levelScore');
    timeBonusElement = document.getElementById('timeBonus');
    totalScoreElement = document.getElementById('totalScore');
    nextLevelNumberElement = document.getElementById('nextLevelNumber');
    nextLevelBtn = document.getElementById('nextLevelBtn');
    gameBackgroundElement = document.getElementById('gameBackground');

    // Initialize event listeners
    const playBtn = document.getElementById('playBtn');
    const instructionsBtn = document.getElementById('instructionsBtn');
    const closeBtn = document.querySelector('.close'); 

    if (playBtn && instructionsBtn && closeBtn) {
        playBtn.addEventListener('click', startGame);
        instructionsBtn.addEventListener('click', showInstructions);
        closeBtn.addEventListener('click', hideInstructions);
    } else {
        //console.error("Required UI elements not found!");
        return;
    }

    // Initialize basic game components
    try {
        gameState = new GameState();
        menu = new Menu();
        gameScreen = new GameScreen(); 
        
        // Initialize UI and StoryManager after DOM is ready
        ui = new FixedUI();
        storyManager = new StoryManager();
        
        // Set up story manager references after a short delay to ensure UI is ready
        setTimeout(() => {
            storyManager.setReferences({
                pause: pauseGameForStory,
                resume: resumeGameFromStory
            }, ui);
        }, 100);
        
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

async function startGame() {
    showScreen('gameScreen');
    
    try {
        // Clean up any existing game objects
        if (ball && ball.element) {
            ball.element.remove();
        }
        if (paddle && paddle.element) {
            paddle.element.remove();
        }
        if (scoreManager) {
            scoreManager.cleanup();
        }
        
        // Initialize game objects
        inputHandler = new InputHandler();
        paddle = new Paddle();
        ball = new Ball();
        levelManager = new LevelManager();
        updateLevelBackground(levelManager.getCurrentLevel());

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
        scoreManager.setStoryManager(storyManager);

        // Set up menu
        menu.setCallbacks(resumeGame, restartGame, returnToHome);
        gameScreen.element.appendChild(menu.element);

        // Initialize fixed time step variables
        lastTime = performance.now(); // Initialize lastTime to current timestamp
        timeAccumulator = 0;
        
        // Generate bricks
        levelManager.generateLevel(levelManager.getCurrentLevel()); // No longer assign to global activeBricks

        // Start the story flow
        await playStorySequence();
        
        // Start game after story is complete
        scoreManager.startLevel();
        gameState.setState("playing");
        requestAnimationFrame(gameLoop);
        //console.log("Game ready - use Arrow Keys or A/D to move paddle, ESC to pause");

    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
}

/**
 * Play the story sequence for game start
 */
async function playStorySequence() {
    try {
        // Play intro cutscene
        await storyManager.play('intro_arcade');
        
        // Wait a bit longer to ensure first cutscene is fully processed
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Play level 1 intro
        await storyManager.play('intro_level_1');
    } catch (error) {
        console.error("Error playing story sequence:", error);
    }
}

function returnToHome() {
    scoreManager.stopTimeUpdate();

    gameState.setState("menu");
    
    // Clean up game objects
    if (ball && ball.element) {
        ball.element.remove();
    }
    if (paddle && paddle.element) {
        paddle.element.remove();
    }
    if (scoreManager) {
        scoreManager.cleanup();
    }
    
    // Reset objects using the pool's clear method
    if (ball) ball.reset(paddle);
    if (levelManager) levelManager.clearBricks(); // Calls brickPool.resetPool()
    if (levelManager) levelManager.reset();
    if (scoreManager) scoreManager.reset();
    
    // Hide menus and show home screen
    if (menu) menu.hide();
    showScreen('homepage');
}

function showInstructions() {
    document.getElementById('instructionsModal').style.display = 'block';
}

function hideInstructions() {
    document.getElementById('instructionsModal').style.display = 'none';
}

// ===== GODMODE FUNCTIONS =====

/**
 * Toggle godmode on/off
 */
function toggleGodmode() {
    godmode = !godmode;
    console.log(`🔧 Godmode ${godmode ? 'ENABLED' : 'DISABLED'}`);
    
    if (godmode) {
        // Add godmode visual indicator
        addGodmodeIndicator();
    } else {
        // Remove godmode visual indicator
        removeGodmodeIndicator();
    }
}

/**
 * Add visual indicator that godmode is active
 */
function addGodmodeIndicator() {
    const indicator = document.createElement('div');
    indicator.id = 'godmode-indicator';
    indicator.style.cssText = `
        position: fixed;
        top: 10px;
        right: 10px;
        background: #ff6b6b;
        color: white;
        padding: 5px 10px;
        border-radius: 5px;
        font-family: Arial, sans-serif;
        font-size: 12px;
        font-weight: bold;
        z-index: 10000;
        pointer-events: none;
    `;
    indicator.textContent = 'GODMODE ACTIVE';
    document.body.appendChild(indicator);
}

/**
 * Remove godmode visual indicator
 */
function removeGodmodeIndicator() {
    const indicator = document.getElementById('godmode-indicator');
    if (indicator) {
        indicator.remove();
    }
}

/**
 * Godmode: Skip to next level
 */
function godmodeNextLevel() {
    if (!godmode) return;
    
    console.log('🔧 Godmode: Skipping to next level');
    
    // Clear all bricks
    levelManager.clearBricks();
    
    // Complete current level
    levelComplete();
}

/**
 * Godmode: Add score
 */
function godmodeAddScore(points = 1000) {
    if (!godmode) return;
    
    console.log(`🔧 Godmode: Adding ${points} points`);
    scoreManager.addScore(points);
}

/**
 * Godmode: Trigger milestone cutscene
 */
function godmodeTriggerMilestone(milestone = 1) {
    if (!godmode) return;
    
    const cutsceneId = milestone === 1 ? 'dev_milestone_1' : 'dev_milestone_2';
    console.log(`🔧 Godmode: Triggering ${cutsceneId}`);
    
    if (storyManager && storyManager.hasCutscene(cutsceneId)) {
        storyManager.play(cutsceneId);
    }
}

/**
 * Godmode: Trigger win cutscene
 */
function godmodeTriggerWin() {
    if (!godmode) return;
    
    console.log('🔧 Godmode: Triggering win cutscene');
    
    if (storyManager && storyManager.hasCutscene('ending_win')) {
        storyManager.play('ending_win');
    }
}

/**
 * Godmode: Trigger lose cutscene
 */
function godmodeTriggerLose() {
    if (!godmode) return;
    
    console.log('🔧 Godmode: Triggering lose cutscene');
    
    if (storyManager && storyManager.hasCutscene('ending_lose')) {
        storyManager.play('ending_lose');
    }
}

/**
 * Godmode: Test all cutscenes
 */
function godmodeTestAllCutscenes() {
    if (!godmode) return;
    
    console.log('🔧 Godmode: Testing all cutscenes');
    
    const cutscenes = [
        'intro_arcade',
        'intro_level_1',
        'intro_level_2',
        'intro_level_3',
        'intro_level_4',
        'intro_level_5',
        'after_level_1',
        'after_level_2',
        'after_level_3',
        'after_level_4',
        'dev_milestone_1',
        'dev_milestone_2',
        'ending_win',
        'ending_lose'
    ];
    
    let index = 0;
    const testNext = () => {
        if (index < cutscenes.length) {
            const cutsceneId = cutscenes[index];
            console.log(`🔧 Testing cutscene: ${cutsceneId}`);
            
            if (storyManager && storyManager.hasCutscene(cutsceneId)) {
                storyManager.play(cutsceneId).then(() => {
                    index++;
                    setTimeout(testNext, 1000); // Wait 1 second between cutscenes
                });
            } else {
                console.log(`❌ Cutscene not found: ${cutsceneId}`);
                index++;
                setTimeout(testNext, 100);
            }
        } else {
            console.log('🔧 All cutscenes tested!');
        }
    };
    
    testNext();
}

/**
 * Godmode: Show help
 */
function godmodeShowHelp() {
    if (!godmode) return;
    
    console.log(`
🔧 GODMODE CONTROLS:
- Press G+O+D to toggle godmode
- Press 1: Skip to next level
- Press 2: Add 1000 points
- Press 3: Add 2000 points  
- Press 4: Trigger milestone 1
- Press 5: Trigger milestone 2
- Press 6: Trigger win cutscene
- Press 7: Trigger lose cutscene
- Press 8: Test all cutscenes
- Press 9: Show this help
- Press 0: Reset game
    `);
}

/**
 * Godmode: Reset game
 */
function godmodeReset() {
    if (!godmode) return;
    
    console.log('🔧 Godmode: Resetting game');
    restartGame();
}

/**
 * Handle godmode key combinations
 */
function handleGodmodeKeys(key) {
    // Check for G+O+D combination
    if (key.toLowerCase() === 'g') {
        godmodeKeys.g = true;
    } else if (key.toLowerCase() === 'o' && godmodeKeys.g) {
        godmodeKeys.o = true;
    } else if (key.toLowerCase() === 'd' && godmodeKeys.g && godmodeKeys.o) {
        godmodeKeys.d = true;
        toggleGodmode();
        // Reset keys
        godmodeKeys = { 'g': false, 'o': false, 'd': false };
        return;
    } else {
        // Reset if wrong key sequence
        godmodeKeys = { 'g': false, 'o': false, 'd': false };
    }
    
    // Handle godmode number keys
    if (godmode) {
        switch (key) {
            case '1':
                godmodeNextLevel();
                break;
            case '2':
                godmodeAddScore(1000);
                break;
            case '3':
                godmodeAddScore(2000);
                break;
            case '4':
                godmodeTriggerMilestone(1);
                break;
            case '5':
                godmodeTriggerMilestone(2);
                break;
            case '6':
                godmodeTriggerWin();
                break;
            case '7':
                godmodeTriggerLose();
                break;
            case '8':
                godmodeTestAllCutscenes();
                break;
            case '9':
                godmodeShowHelp();
                break;
            case '0':
                godmodeReset();
                break;
        }
    }
}