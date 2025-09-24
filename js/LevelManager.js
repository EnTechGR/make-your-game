class LevelManager {
    constructor() {
        this.currentLevel = 1;
        this.maxLevels = 5;
        this.brickPatterns = {
            1: [
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            ],
            2: [
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
                [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
            ],
            3: [
                [3, 1, 3, 3, 3, 3, 3, 3, 1, 3],
                [1, 2, 2, 2, 2, 2, 2, 2, 2, 1],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3],
                [1, 2, 2, 2, 2, 2, 2, 2, 2, 1],
                [3, 1, 3, 3, 3, 3, 3, 3, 1, 3],
            ],
            4: [
                [1, 1, 3, 3, 3, 3, 3, 3, 1, 1],
                [1, 3, 2, 2, 2, 2, 2, 2, 3, 1],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3],
                [1, 3, 2, 2, 2, 2, 2, 2, 3, 1],
                [1, 1, 3, 3, 3, 3, 3, 3, 1, 1],
            ],
            5: [
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3],
                [2, 2, 1, 1, 1, 1, 1, 1, 2, 2],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [2, 1, 3, 3, 3, 3, 3, 3, 1, 2],
                [2, 1, 3, 3, 3, 3, 3, 3, 1, 2],
                [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
                [2, 2, 1, 1, 1, 1, 1, 1, 2, 2],
                [3, 2, 1, 1, 1, 1, 1, 1, 2, 3],
            ]
        };

        this.levelConfigs = {
            1: { ballSpeed: 200, paddleSpeed: 400 },
            2: { ballSpeed: 240, paddleSpeed: 430 },
            3: { ballSpeed: 280, paddleSpeed: 460 },
            4: { ballSpeed: 320, paddleSpeed: 490 },
            5: { ballSpeed: 360, paddleSpeed: 520 }
        };
    }

    getCurrentLevel() {
        return this.currentLevel;
    }

    isLastLevel() {
        return this.currentLevel === this.maxLevels;
    }

    nextLevel() {
        if (this.isLastLevel()) {
            return null;
        }
        this.currentLevel++;
        return this.getLevelConfig();
    }

    getLevelConfig(level = null) {
        const targetLevel = level || this.currentLevel;
        return this.levelConfigs[targetLevel];
    }

    generateBricks(gameScreen, brickManager, callback = null) {
        const pattern = this.brickPatterns[this.currentLevel];
        brickManager.clearBricks();

        const totalWidth = pattern[0].length * (GAME_CONSTANTS.BRICK_WIDTH + GAME_CONSTANTS.BRICK_PADDING);
        const offsetLeft = (GAME_CONSTANTS.SCREEN_WIDTH - totalWidth) / 2;

        const bricksToCreate = [];

        // Collect all brick data first (no DOM operations)
        pattern.forEach((row, rowIndex) => {
            row.forEach((colorIndex, colIndex) => {
                // Skip empty spaces (0 values)
                if (colorIndex === 0) return;

                // Ensure colorIndex is within bounds of BRICK_COLORS array
                const safeColorIndex = colorIndex % GAME_CONSTANTS.BRICK_COLORS.length;

                const x = offsetLeft + colIndex * (GAME_CONSTANTS.BRICK_WIDTH + GAME_CONSTANTS.BRICK_PADDING);
                const y = GAME_CONSTANTS.BRICK_OFFSET_TOP + rowIndex * (GAME_CONSTANTS.BRICK_HEIGHT + GAME_CONSTANTS.BRICK_PADDING);

                bricksToCreate.push({ x, y, colorIndex: safeColorIndex });
            });
        });

        // Create bricks progressively across multiple frames
        this.createBricksProgressively(bricksToCreate, gameScreen, brickManager, callback);
    }

    createBricksProgressively(bricksToCreate, gameScreen, brickManager, callback, batchSize = 8) {
        let index = 0;

        const createBatch = () => {
            const endIndex = Math.min(index + batchSize, bricksToCreate.length);

            // Create a batch of bricks
            for (let i = index; i < endIndex; i++) {
                const brickData = bricksToCreate[i];
                const brick = new Brick(brickData.x, brickData.y, brickData.colorIndex);
                brickManager.bricks.push(brick);
                gameScreen.addGameObject(brick);
            }

            index = endIndex;

            // Continue in next frame if more bricks to create
            if (index < bricksToCreate.length) {
                requestAnimationFrame(createBatch);
            } else if (callback) {
                callback();
            }
        };

        createBatch();
    }

    updateGameSpeed(ball, paddle) {
        const config = this.getLevelConfig();
        ball.speed = config.ballSpeed;
        paddle.speed = config.paddleSpeed;
    }

    reset() {
        this.currentLevel = 1;
        return this.getLevelConfig(1);
    }

    getLevelCompletionData(scoreManager) {
        return {
            level: this.currentLevel,
            timeSpent: scoreManager.getElapsedTime().toFixed(1),
            score: scoreManager.score,
            timeBonus: scoreManager.calculateTimeBonus(),
            totalScore: scoreManager.getFinalScore(),
            nextLevel: this.currentLevel + 1
        };
    }
}