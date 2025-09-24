let gameScreen;
let paddle;
let ball;
let inputHandler;
let brickManager;
let gameState;
let menu;
let levelManager;
let scoreManager;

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
  const deltaTime = Math.min(currentTime - lastTime, 16.67); // Cap at ~60 FPS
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

    // Check brick collisions
    const brickCollision = brickManager.checkCollisions(ball);
    if (brickCollision.hit) {
        if (brickManager.areAllBricksDestroyed()) {
            levelComplete();
        }
    }

    // Check if ball is out of bounds (lose life condition)
    if (ball.isOutOfBounds()) {
        loseLife();
    }

    // FPS monitoring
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
        
        // Update the level completion screen using cached references
        if (levelNumberElement) levelNumberElement.textContent = completionData.level;
        if (levelTimeElement) levelTimeElement.textContent = completionData.timeSpent;
        if (levelScoreElement) levelScoreElement.textContent = completionData.score;
        if (timeBonusElement) timeBonusElement.textContent = completionData.timeBonus;
        if (totalScoreElement) totalScoreElement.textContent = completionData.totalScore;
        if (nextLevelNumberElement) nextLevelNumberElement.textContent = completionData.nextLevel;

        // Show the level completion screen
        showScreen('levelComplete');

        // Add event listener for the next level button
        if (nextLevelBtn) {
            nextLevelBtn.onclick = () => {
                const nextLevelConfig = levelManager.nextLevel();
                levelManager.updateGameSpeed(ball, paddle);
                ball.reset(paddle);

                levelManager.generateBricks(gameScreen, brickManager, () => {
                    scoreManager.startLevel();
                    gameState.setState("playing");
                    showScreen('gameScreen');
                });
            };
        }
    }
}

function restartGame() {
  // Reset all game objects
  ball.reset(paddle);
  brickManager.clearBricks(); // Clear existing bricks first

  // Reset level manager to level 1
  levelManager.reset();
  levelManager.updateGameSpeed(ball, paddle);
  scoreManager.reset();

  levelManager.generateBricks(gameScreen, brickManager, () => {
    scoreManager.startLevel();
    gameState.setState("playing");
    menu.hide();
    console.log("Game restarted from level 1");
  });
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
    // Reset game screen content first
    const gameScreenElement = document.getElementById('gameScreen');
    gameScreenElement.innerHTML = '<img src="assets/background.jpg" alt="Game Background" id="backgroundImage">';
    
    showScreen('gameScreen');
    
    try {
        // Initialize game objects
        inputHandler = new InputHandler();
        paddle = new Paddle();
        ball = new Ball();
        brickManager = new BrickManager();
        levelManager = new LevelManager();
        
        // Configure game screen
        gameScreen = new GameScreen();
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

        // Generate bricks asynchronously to prevent frame drops
        levelManager.generateBricks(gameScreen, brickManager, () => {
            // Start game after all bricks are loaded
            scoreManager.startLevel();
            gameState.setState("playing");
            requestAnimationFrame(gameLoop);
            console.log("Game ready - use Arrow Keys or A/D to move paddle, ESC to pause");
        });
    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please refresh the page.</div>";
    }
}

function returnToHome() {
    // Stop any ongoing animations/updates
    scoreManager.stopTimeUpdate();
    //cancelAnimationFrame(gameLoop);

    // Reset all game objects
    ball.reset(paddle);
    brickManager.clearBricks();
    levelManager.reset();
    scoreManager.reset();
    
    // Clean up game screen
    // if (gameScreen && gameScreen.element) {
    //     gameScreen.element.innerHTML = '';
    // }
    
    // Reset game state
    gameState.setState("menu");
    menu.hide();
    
    // Show home screen
    showScreen('homepage');

    // Reset game screen content
    const gameScreen = document.getElementById('gameScreen');
    gameScreen.innerHTML = '<img src="assets/background.jpg" alt="Game Background" id="backgroundImage">';

}

function showInstructions() {
    document.getElementById('instructionsModal').style.display = 'block';
}

function hideInstructions() {
    document.getElementById('instructionsModal').style.display = 'none';
}
