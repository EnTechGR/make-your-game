class ScoreManager {
    constructor() {
        this.score = 0;
        this.lives = 3;
        this.startTime = null;
        this.timeBonus = 0;
        
        this.pausedTime = 0;
        this.pauseStartTime = null;

        // Performance: Update time display only 10 times per second (instead of 60)
        this.timeUpdateCounter = 0;
        this.timeUpdateRate = 6; 

        // Milestone tracking
        this.milestones = [1500, 3000, 5000, 7500, 10000];
        this.achievedMilestones = new Set();
        this.storyManager = null;

        this.createScoreDisplay();
    }

    createScoreDisplay() {
        this.scoreElement = document.createElement('div');
        this.scoreElement.className = 'score-display';
        this.scoreElement.style.position = 'absolute';
        this.scoreElement.style.top = '10px';
        this.scoreElement.style.right = '10px';
        this.scoreElement.style.color = 'white';
        this.scoreElement.style.fontFamily = 'Arial, sans-serif';
        this.scoreElement.style.fontSize = '20px';
        this.scoreElement.style.zIndex = '1000';
        
        this.timeElement = document.createElement('div');
        this.timeElement.className = 'time-display';
        this.timeElement.style.position = 'absolute';
        this.timeElement.style.top = '40px';
        this.timeElement.style.right = '10px';
        this.timeElement.style.color = 'white';
        this.timeElement.style.fontFamily = 'Arial, sans-serif';
        this.timeElement.style.fontSize = '20px';
        this.timeElement.style.zIndex = '1000';

        this.livesElement = document.createElement('div');
        this.livesElement.className = 'lives-display';
        this.livesElement.style.position = 'absolute';
        this.livesElement.style.top = '70px';
        this.livesElement.style.right = '10px';
        this.livesElement.style.color = 'white';
        this.livesElement.style.fontFamily = 'Arial, sans-serif';
        this.livesElement.style.fontSize = '20px';
        this.livesElement.style.zIndex = '1000';

        this.updateScoreDisplay(); 
        this.updateTimeDisplay();
    }

    /**
     * Reinstated: Stops time calculation and clears the current time.
     * This method is called by main.js when the game ends or a level completes.
     */
    stopTimeUpdate() {
        // Clear the start time, effectively stopping the timer
        this.startTime = null; 
        this.pauseStartTime = null; 
        this.updateTimeDisplay(); 
    }

    startLevel() {
        this.startTime = Date.now();
    }

    addBrickPoints(brickType) {
        const points = brickType * 100;
        this.score += points;
        this.updateScoreDisplay();
        this.checkMilestones();
        return points;
    }

    /**
     * Add score directly (for godmode)
     * @param {number} points - Points to add
     */
    addScore(points) {
        this.score += points;
        this.updateScoreDisplay();
        this.checkMilestones();
    }

    pause() {
        if (this.startTime && !this.pauseStartTime) {
            this.pauseStartTime = Date.now();
            // The time display will naturally freeze because render() logic uses getElapsedTime()
        }
    }

    resume() {
        if (this.pauseStartTime) {
            this.pausedTime += Date.now() - this.pauseStartTime;
            this.pauseStartTime = null;
        }
    }

    getElapsedTime() {
        if (!this.startTime) return 0;
        const now = Date.now();
        const totalTime = now - this.startTime;
        const currentPausedTime = this.pauseStartTime ? (now - this.pauseStartTime) : 0;
        return (totalTime - this.pausedTime - currentPausedTime) / 1000;
    }
    
    updateScoreDisplay() {
        this.scoreElement.textContent = `Score: ${this.score}`;
        this.livesElement.textContent = `Lives: ${this.lives}`;
    }

    updateTimeDisplay() {
        if (this.startTime) {
            const elapsed = this.getElapsedTime().toFixed(1);
            this.timeElement.textContent = `Time: ${elapsed}s`;
        } else {
            // When stopped, display the calculated time or 0.0s
            this.timeElement.textContent = `Time: ${this.getElapsedTime().toFixed(1)}s`;
        }
    }
    
    /**
     * Performance: Called by the main game loop every frame, but only updates the DOM 10 times per second.
     */
    render() {
        // Only run the throttle logic if the game time is currently running (i.e., not stopped or paused)
        if (this.startTime && !this.pauseStartTime) { 
            this.timeUpdateCounter++;

            if (this.timeUpdateCounter >= this.timeUpdateRate) {
                this.updateTimeDisplay();
                this.timeUpdateCounter = 0;
            }
        }
    }

    reset() {
        this.stopTimeUpdate(); // Stop time and clear startTime
        
        this.score = 0;
        this.lives = 3;
        this.timeBonus = 0;
        this.pausedTime = 0;
        
        this.resetMilestones();
        
        this.updateScoreDisplay();
        this.updateTimeDisplay(); // Display 0.0s after reset
    }

    calculateTimeBonus() {
        if (!this.startTime) return 0;
        const timeTaken = this.getElapsedTime();
        
        if (timeTaken <= 100) {
            this.timeBonus = Math.max(1000 - Math.floor(timeTaken * 10), 100);
        } else {
            this.timeBonus = Math.max(100 - Math.floor((timeTaken - 100) * 2), 10);
        }
        return this.timeBonus;
    }

    getFinalScore() {
        return this.score + this.calculateTimeBonus();
    }

    /**
     * Correct: Returns true if the game should enter the 'gameOver' state.
     */
    loseLife() {
        this.lives--;
        this.updateScoreDisplay(); 
        return this.lives <= 0; // CRITICAL: Returns true to trigger gameOver in main.js
    }

    addToGameScreen(gameScreen) {
        gameScreen.element.appendChild(this.scoreElement);
        gameScreen.element.appendChild(this.timeElement);
        gameScreen.element.appendChild(this.livesElement);
    }

    /**
     * Set the story manager reference for milestone cutscenes
     * @param {StoryManager} storyManager - The story manager instance
     */
    setStoryManager(storyManager) {
        this.storyManager = storyManager;
    }

    /**
     * Check if any milestones have been reached
     */
    checkMilestones() {
        if (!this.storyManager) return;

        for (const milestone of this.milestones) {
            if (this.score >= milestone && !this.achievedMilestones.has(milestone)) {
                this.achievedMilestones.add(milestone);
                this.triggerMilestoneCutscene(milestone);
            }
        }
    }

    /**
     * Trigger a milestone cutscene
     * @param {number} milestone - The milestone score reached
     */
    async triggerMilestoneCutscene(milestone) {
        try {
            let cutsceneId;
            if (milestone === 1500) {
                cutsceneId = 'dev_milestone_1';
            } else if (milestone === 3000) {
                cutsceneId = 'dev_milestone_2';
            } else {
                // For other milestones, use a generic cutscene or skip
                return;
            }

            if (this.storyManager.hasCutscene(cutsceneId)) {
                await this.storyManager.play(cutsceneId);
            }
        } catch (error) {
            console.error("Error playing milestone cutscene:", error);
        }
    }

    /**
     * Reset milestone tracking
     */
    resetMilestones() {
        this.achievedMilestones.clear();
    }
    
    /**
     * Clean up score display elements
     */
    cleanup() {
        if (this.scoreElement && this.scoreElement.parentNode) {
            this.scoreElement.parentNode.removeChild(this.scoreElement);
        }
        if (this.livesElement && this.livesElement.parentNode) {
            this.livesElement.parentNode.removeChild(this.livesElement);
        }
        if (this.timeElement && this.timeElement.parentNode) {
            this.timeElement.parentNode.removeChild(this.timeElement);
        }
    }
}