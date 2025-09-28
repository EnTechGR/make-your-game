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
let apiService; // Assuming APIService.js defines a class or provides an object
let scoreboardScreen; 
let playerName; // To store the name entered by the user
let scoreboardTableBody;
let scoreboardPagination;
let scoreboardMessage;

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

function loseLife() {
    const gameOver = scoreManager.loseLife();
    if (gameOver) {
        // REPLACE: scoreManager.stopTimeUpdate(); gameState.setState("gameOver"); menu.show("gameOver");
        // NEW: Use centralized endGame logic
        endGame(false); 
    } else {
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
            nextLevelBtn.onclick = () => {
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

    scoreboardScreen = document.getElementById('scoreboardScreen'); // Must be added to index.html
    scoreboardTableBody = document.getElementById('scoreboardTableBody');
    scoreboardPagination = document.getElementById('scoreboardPagination');
    scoreboardMessage = document.getElementById('scoreboardMessage');
    apiService = new APIService('http://localhost:8080'); 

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

function startGame() {
    showScreen('gameScreen');
    
    try {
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

        // Set up menu
        menu.setCallbacks(resumeGame, restartGame, returnToHome);
        gameScreen.element.appendChild(menu.element);

        // Initialize fixed time step variables
        lastTime = performance.now(); // Initialize lastTime to current timestamp
        timeAccumulator = 0;
        
        // Generate bricks
        levelManager.generateLevel(levelManager.getCurrentLevel()); // No longer assign to global activeBricks

        // Start game after bricks are set up
        scoreManager.startLevel();
        gameState.setState("playing");
        requestAnimationFrame(gameLoop);
        //console.log("Game ready - use Arrow Keys or A/D to move paddle, ESC to pause");

    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please check console for details.</div>";
    }
}

function returnToHome() {
    scoreManager.stopTimeUpdate();

    gameState.setState("menu");
    
    // Reset objects using the pool's clear method
    ball.reset(paddle);
    levelManager.clearBricks(); // Calls brickPool.resetPool()
    levelManager.reset();
    scoreManager.reset();
    
    // Hide menus and show home screen
    menu.hide();
    showScreen('homepage');
}

function showInstructions() {
    document.getElementById('instructionsModal').style.display = 'block';
}

function hideInstructions() {
    document.getElementById('instructionsModal').style.display = 'none';
}

/**
 * Central function to handle game end (win or lose).
 * This manages score submission and displaying the final scoreboard.
 * @param {boolean} didWin - True if the player won all levels.
 */
function endGame(didWin) {
    // 1. CAPTURE FINAL DATA FIRST, while the timer is still "running"
    const finalScore = scoreManager.getFinalScore();
    const finalTime = scoreManager.getTimeForSubmission(); // MM:SS format
    
    // 2. NOW STOP THE TIMER
    scoreManager.stopTimeUpdate(); 
    gameState.setState("postGame");
    
    // 3. Request player's name
    playerName = window.prompt("Game Over! Please enter your name for the scoreboard:", "");
    if (!playerName || playerName.trim() === "") {
        playerName = "Anonymous";
    }
    playerName = playerName.trim().substring(0, 15);

    // 4. Submit score and then show scoreboard
    apiService.submitScore(playerName, finalScore, finalTime)
        .then(response => {
            // response contains { rank, topPercent }
            return showScoreboard(response.rank, response.topPercent, 1);
        })
        .catch(error => {
            console.error("Failed to submit score or load scoreboard:", error);
            // Fallback: Show home screen if API fails
            returnToHome();
        });
}

// js/main.js (NEW FUNCTION)

/**
 * Fetches and displays a page of the scoreboard.
 * @param {number} playerRank - The rank of the score just submitted (if called post-game).
 * @param {string} playerPercent - The percentile message (e.g., "6.0").
 * @param {number} page - The page number to fetch.
 */
async function showScoreboard(playerRank, playerPercent, page) {
    showScreen('scoreboardScreen');
    
    try {
        const data = await apiService.getScores(page);
        
        // --- 1. Display Personal Message ---
        scoreboardMessage.innerHTML = `
            Congrats ${playerName || 'Player'}! 
            You are in the **top ${playerPercent}%**, 
            on the **${playerRank}${getRankSuffix(playerRank)}** position.
        `;

        // --- 2. Render Score Table ---
        scoreboardTableBody.innerHTML = ''; // Clear previous entries
        data.scores.forEach(entry => {
            const row = scoreboardTableBody.insertRow();
            row.innerHTML = `
                <td>${entry.rank}${getRankSuffix(entry.rank)}</td>
                <td>${entry.name}</td>
                <td>${entry.score}</td>
                <td>${entry.time}</td>
            `;
            // Highlight the current player's score
            if (entry.name === playerName && entry.rank === playerRank) {
                 row.style.fontWeight = 'bold';
                 row.style.backgroundColor = 'rgba(76, 175, 80, 0.3)'; // Highlight color
            }
        });

        // --- 3. Render Pagination Controls ---
        scoreboardPagination.innerHTML = `
            <button onclick="changeScoreboardPage(-1)" ${data.currentPage <= 1 ? 'disabled' : ''}>&lt;-</button>
            Page ${data.currentPage}/${data.totalPages}
            <button onclick="changeScoreboardPage(1)" ${data.currentPage >= data.totalPages ? 'disabled' : ''}>-&gt;</button>
            <button onclick="returnToHome()">Return to Home</button>
        `;

    } catch (error) {
        console.error("Failed to fetch scoreboard:", error);
        scoreboardTableBody.innerHTML = `<tr><td colspan="4">Error loading scores: ${error.message}</td></tr>`;
        scoreboardMessage.textContent = "Could not connect to the Scoreboard API.";
    }
    
    // Helper for rank suffix (1st, 2nd, 3rd, 4th, etc.)
    function getRankSuffix(rank) {
        if (rank > 3 && rank < 21) return 'th'; 
        switch (rank % 10) {
            case 1: return 'st';
            case 2: return 'nd';
            case 3: return 'rd';
            default: return 'th';
        }
    }
}

// js/main.js (NEW FUNCTION)

/**
 * Changes the scoreboard page and reloads the display.
 * @param {number} direction - 1 for next page, -1 for previous page.
 */
let currentPage = 1;

function changeScoreboardPage(direction) {
    currentPage += direction;
    // We pass null for rank/percent because we only care about pagination, not the player's personal score message.
    showScoreboard(null, null, currentPage);
}