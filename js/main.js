let gameScreen;
let paddle;
let ball;
let inputHandler;
let brickManager;
let gameState;
let menu;
let levelManager;
let scoreManager;

let lastTime = 0;
let frameCount = 0;
let fps = 0;
let fpsElement = null;
let fpsUpdateTime = 0;

// Pre-allocated objects to avoid allocations in hot loop
const tempBounds = { x: 0, y: 0, width: 0, height: 0 };
const tempCollision = { hit: false, brick: null };
const tempPosition = { x: 0, y: 0 };

function gameLoop(currentTime) {
  // Add RAF at start to ensure next frame is scheduled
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
  
  // Toggle FPS meter with F key
  if (inputHandler.wasKeyJustPressed('f')) {
    try {
      if (fpsElement) {
        removeFPSMeter();
      } else {
        createFPSMeter();
      }
    } catch (error) {
      console.error('FPS meter toggle error:', error);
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

    // Check brick collisions - use pre-allocated object
    brickManager.checkCollisions(ball, tempCollision);
    if (tempCollision.hit) {
        if (brickManager.areAllBricksDestroyed()) {
            levelComplete();
        }
    }

    // Check if ball is out of bounds (game over condition)
    if (ball.isOutOfBounds()) {
        gameOver();
    }

    // FPS monitoring - optimized to avoid allocations
    frameCount++;
    const currentFPS = Math.round(1000 / deltaTime);
    fps = currentFPS;
    
    // Update FPS display every 60 frames (roughly 1 second at 60fps)
    if (frameCount % 60 === 0) {
        updateFPSDisplay(currentFPS);
    }
    
    // Only log FPS drops occasionally to avoid string allocations
    if (frameCount % GAME_CONSTANTS.FPS_LOG_INTERVAL === 0 && currentFPS < GAME_CONSTANTS.MIN_ACCEPTABLE_FPS) {
        console.warn('FPS Drop Detected:', currentFPS, 'FPS');
    }
}

function pauseGame() {
  gameState.setState("paused");
  menu.show("pause");
  console.log("Game paused");
}

function resumeGame() {
  gameState.setState("playing");
  menu.hide();
  console.log("Game resumed");
}

function gameOver() {
  gameState.setState("gameOver");
  menu.show("gameOver");
  console.log("Game over - ball out of bounds");
}

async function levelComplete() {
    if (levelManager.isLastLevel()) {
        // Show end story before showing final score
        await showEndStory();
        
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
        document.getElementById('levelNumber').textContent = completionData.level;
        document.getElementById('levelTime').textContent = completionData.timeSpent;
        document.getElementById('levelScore').textContent = completionData.score;
        document.getElementById('timeBonus').textContent = completionData.timeBonus;
        document.getElementById('totalScore').textContent = completionData.totalScore;
        document.getElementById('nextLevelNumber').textContent = completionData.nextLevel;
        
        // Show the level completion screen
        showScreen('levelComplete');

        // Add event listener for the next level button
        document.getElementById('nextLevelBtn').onclick = () => {
            const nextLevelConfig = levelManager.nextLevel();
            levelManager.generateBricks(gameScreen, brickManager);
            levelManager.updateGameSpeed(ball, paddle);
            ball.reset(paddle);
            scoreManager.startLevel();
            gameState.setState("playing");
            showScreen('gameScreen');
        };
    }
}

function restartGame() {
  // Reset all game objects
  ball.reset(paddle);
  brickManager.clearBricks(); // Clear existing bricks first
  
  // Reset level manager to level 1
  levelManager.reset();
  levelManager.generateBricks(gameScreen, brickManager);
  levelManager.updateGameSpeed(ball, paddle);
  scoreManager.reset();
  scoreManager.startLevel();

  // Resume playing
  gameState.setState("playing");
  menu.hide();

  console.log("Game restarted from level 1");
}

// Global story manager instance
let storyManager;

// Initialize when DOM is ready
function initializeGame() {
    console.log("Arkanoid Game - DOM-based version loaded");

    // Initialize event listeners
    const playBtn = document.getElementById('playBtn');
    const instructionsBtn = document.getElementById('instructionsBtn');
    const testStoryBtn = document.getElementById('testStoryBtn');
    const closeBtn = document.querySelector('.close');

    console.log("Button elements found:", {
        playBtn: !!playBtn,
        instructionsBtn: !!instructionsBtn,
        testStoryBtn: !!testStoryBtn,
        closeBtn: !!closeBtn
    });

    // Add event listeners if elements exist
    if (playBtn) {
        playBtn.addEventListener('click', (e) => {
            console.log("Play button clicked!");
            startGame();
        });
        console.log("Play button event listener added");
    }
    
    if (instructionsBtn) {
        instructionsBtn.addEventListener('click', (e) => {
            console.log("Instructions button clicked!");
            showInstructions();
        });
        console.log("Instructions button event listener added");
    }
    
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            console.log("Close button clicked!");
            hideInstructions();
        });
        console.log("Close button event listener added");
    }
    
    if (testStoryBtn) {
        testStoryBtn.addEventListener('click', (e) => {
            console.log("Test story button clicked!");
            testStory();
        });
        console.log("Test story button event listener added");
    }
    
    if (!playBtn || !instructionsBtn || !closeBtn) {
        console.warn("Some UI elements not found, but continuing...");
        console.log("Available elements:", {
            playBtn: playBtn,
            instructionsBtn: instructionsBtn,
            testStoryBtn: testStoryBtn,
            closeBtn: closeBtn
        });
    } else {
        console.log("All event listeners added successfully");
    }
}

// Try to initialize immediately
initializeGame();

// Also try when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeGame);
} else {
    initializeGame();
}

// Initialize basic game components
try {
    gameState = new GameState();
    menu = new Menu();
    // Don't initialize GameScreen here - it will be initialized when needed
    storyManager = new StoryManager();
    
    // Test asset loading
    console.log('Assets loaded:', {
        background: window.Assets.image('bg_default'),
        spritesheet: window.Assets.image('spritesheet'),
        bricks: window.Assets.image('bricks')
    });
    
} catch (error) {
    console.error("Failed to initialize game:", error);
    // Don't show error message immediately, let the game try to initialize later
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

async function startGame() {
    // Show intro story first
    await showIntroStory();
    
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
        if (!gameScreen) {
            gameScreen = new GameScreen();
        }
        
        // Ensure GameScreen is initialized
        if (!gameScreen.ensureInitialized()) {
            console.error("Failed to initialize GameScreen - DOM not ready");
            return;
        }
        
        paddle.setGameScreenWidth(gameScreen.width);
        ball.setGameScreenDimensions(gameScreen.width, gameScreen.height);
        ball.positionOnPaddle(paddle);

        // Add objects to game screen
        gameScreen.addGameObject(paddle);
        gameScreen.addGameObject(ball);
        levelManager.generateBricks(gameScreen, brickManager);

        // Initialize score manager
        scoreManager = new ScoreManager();
        scoreManager.addToGameScreen(gameScreen);
        scoreManager.startLevel();

        // Set up menu
        menu.setCallbacks(resumeGame, restartGame, returnToHome);
        gameScreen.element.appendChild(menu.element);

        // Show level 1 story before starting
        await showLevel1Story();

        // Create FPS meter
        createFPSMeter();
        
        // Start game
        gameState.setState("playing");
        requestAnimationFrame(gameLoop);
        
        console.log("Game ready - use Arrow Keys or A/D to move paddle, ESC to pause");
    } catch (error) {
        console.error("Failed to initialize game:", error);
        document.body.innerHTML = "<div style='color: white; text-align: center; padding: 50px;'>Game failed to load. Please refresh the page.</div>";
    }
}

function returnToHome() {
    // Stop any ongoing animations/updates
    scoreManager.stopTimeUpdate();
    //cancelAnimationFrame(gameLoop);

    // Remove FPS meter
    removeFPSMeter();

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

// FPS Meter Functions
function createFPSMeter() {
    try {
        if (fpsElement) return; // Already exists
        
        fpsElement = document.createElement('div');
        fpsElement.id = 'fpsMeter';
        fpsElement.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: #00ff00;
            padding: 8px 12px;
            border-radius: 4px;
            font-family: 'Courier New', monospace;
            font-size: 14px;
            font-weight: bold;
            z-index: 1000;
            border: 1px solid #00ff00;
            box-shadow: 0 0 10px rgba(0, 255, 0, 0.3);
        `;
        fpsElement.textContent = 'FPS: --';
        document.body.appendChild(fpsElement);
        console.log('FPS meter created');
    } catch (error) {
        console.error('Error creating FPS meter:', error);
    }
}

// Pre-allocated strings to avoid concatenation
const FPS_PREFIX = 'FPS: ';
const GREEN_COLOR = '#00ff00';
const YELLOW_COLOR = '#ffff00';
const RED_COLOR = '#ff0000';
const GREEN_SHADOW = '0 0 10px #00ff0040';
const YELLOW_SHADOW = '0 0 10px #ffff0040';
const RED_SHADOW = '0 0 10px #ff000040';

function updateFPSDisplay(currentFPS) {
    try {
        if (!fpsElement) return;
        
        // Avoid string concatenation by using pre-allocated strings
        let color, shadow;
        if (currentFPS < 30) {
            color = RED_COLOR;
            shadow = RED_SHADOW;
        } else if (currentFPS < 50) {
            color = YELLOW_COLOR;
            shadow = YELLOW_SHADOW;
        } else {
            color = GREEN_COLOR;
            shadow = GREEN_SHADOW;
        }
        
        // Use direct property assignment to avoid string operations
        fpsElement.textContent = FPS_PREFIX + currentFPS;
        fpsElement.style.color = color;
        fpsElement.style.borderColor = color;
        fpsElement.style.boxShadow = shadow;
    } catch (error) {
        console.error('Error updating FPS display:', error);
    }
}

function removeFPSMeter() {
    if (fpsElement) {
        fpsElement.remove();
        fpsElement = null;
        console.log('FPS meter removed');
    }
}

// Story scenes
const STORY_SCENES = {
    intro: {
        image: 'intro',
        title: 'Welcome to Arkanoid',
        paragraphs: [
            'Welcome to the classic Arkanoid game!',
            'You are about to embark on an epic journey through the digital realm.',
            'Your mission: Break all the bricks and clear each level.',
            'Use the arrow keys or A/D to move your paddle.',
            'Don\'t let the ball fall below the paddle!',
            'Press Space, Enter, or Right Arrow to continue.',
            'Press Escape to skip this scene.',
            'Good luck, and may the force be with you!'
        ]
    },
    level1: {
        image: 'lvl1',
        title: 'Level 1 - The Beginning',
        paragraphs: [
            'Welcome to Level 1!',
            'This is where your journey begins.',
            'The bricks ahead may seem simple, but don\'t underestimate them.',
            'Each brick destroyed brings you closer to victory.',
            'Watch out for the ball\'s trajectory - it can be tricky!',
            'Ready to begin? Let\'s go!'
        ]
    },
    end: {
        image: 'end',
        title: 'Congratulations!',
        paragraphs: [
            'Amazing work! You have completed the game!',
            'Your skills with the paddle are truly impressive.',
            'You have proven yourself as a master of Arkanoid.',
            'The digital realm salutes your achievement!',
            'Thank you for playing!',
            'Until next time, champion!'
        ]
    }
};

function testStory() {
    if (!storyManager) {
        console.error('StoryManager not initialized');
        return;
    }
    
    // Cycle through all story scenes for testing
    storyManager.showScene(STORY_SCENES.intro).then(() => {
        console.log('Intro story completed');
        return storyManager.showScene(STORY_SCENES.level1);
    }).then(() => {
        console.log('Level 1 story completed');
        return storyManager.showScene(STORY_SCENES.end);
    }).then(() => {
        console.log('All stories completed');
    });
}

// Show intro story when game starts
async function showIntroStory() {
    if (!storyManager) return;
    
    await storyManager.showScene(STORY_SCENES.intro);
    console.log('Intro story completed, starting game...');
}

// Show level 1 story
async function showLevel1Story() {
    if (!storyManager) return;
    
    await storyManager.showScene(STORY_SCENES.level1);
    console.log('Level 1 story completed');
}

// Show end story
async function showEndStory() {
    if (!storyManager) return;
    
    await storyManager.showScene(STORY_SCENES.end);
    console.log('End story completed');
}

// Global initialization function for index.html
window.initGame = function() {
    console.log("Game initialization called");
    // Call the initialize function
    initializeGame();
    console.log("Game initialization complete");
};
