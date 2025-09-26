// js/BrickPool.js

class BrickPool {
    /**
     * @param {GameScreen} gameScreen The screen element to append bricks to.
     * @param {number} maxBricks The maximum number of bricks to pre-create.
     */
    constructor(gameScreen, maxBricks) {
        this.pool = [];
        this.gameScreen = gameScreen;
        this.maxBricks = maxBricks;
        this.initializePool();
    }

    initializePool() {
        console.log(`Pre-creating ${this.maxBricks} brick elements for the pool.`);
        // Pre-create ALL brick elements.
        for (let i = 0; i < this.maxBricks; i++) {
            // We pass dummy initial positions and colorIndex, as they will be reset by reuse().
            const brick = new Brick(0, 0, 1); 
            // Add the element to the DOM immediately
            this.gameScreen.appendChild(brick.element);
            // Hide the brick and mark it as reusable/inactive
            brick.isDestroyed = true;
            brick.hide(); 
            this.pool.push(brick);
        }
    }

    /**
     * Retrieves an inactive brick from the pool to be used in the current level.
     * @returns {Brick} The reusable brick object.
     */
    getBrick() {
        // Find the first available (isDestroyed === true) brick in the pool
        const availableBrick = this.pool.find(brick => brick.isDestroyed);
        
        if (availableBrick) {
            // Found one! Reset its "destroyed" flag and return it.
            availableBrick.isDestroyed = false;
            return availableBrick;
        }

        // Fallback: If the pool is empty, create a new brick. 
        // This should be rare if maxBricks is calculated correctly.
        console.warn("Brick pool is depleted! Creating a new brick dynamically. Consider increasing MAX_BRICKS_IN_LEVEL.");
        const newBrick = new Brick(0, 0, 1);
        this.gameScreen.appendChild(newBrick.element);
        this.pool.push(newBrick);
        return newBrick;
    }

    /**
     * Resets all bricks in the pool, marking them as available for the next level.
     */
    resetPool() {
        this.pool.forEach(brick => {
            brick.hide(); // Hide the element visually
            brick.isDestroyed = true; // Mark as available
        });
    }

    /**
     * Returns a list of all currently active (not destroyed) bricks.
     * @returns {Brick[]}
     */
    getActiveBricks() {
        return this.pool.filter(brick => !brick.isDestroyed);
    }
}