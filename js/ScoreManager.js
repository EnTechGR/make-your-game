class ScoreManager {
    constructor() {
        this.score = 0;
        this.lives = 3;
        this.startTime = null;
        this.timeBonus = 0;
        this.animationFrameId = null;
        this.pausedTime = 0;
        this.pauseStartTime = null;
        this.updateTimeFunction = this.createUpdateTimeFunction();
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

        this.updateDisplay();
    }

    createUpdateTimeFunction() {
        return () => {
            if (this.startTime) {
                this.updateDisplay();
                this.animationFrameId = requestAnimationFrame(this.updateTimeFunction);
            }
        };
    }

    startLevel() {
        this.startTime = Date.now();
        this.startTimeUpdate();
    }

    startTimeUpdate() {
        this.updateTimeFunction();
    }

    stopTimeUpdate() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    addBrickPoints(brickType) {
        // Points based on brick type (higher rows = more points)
        const points = brickType * 100;
        this.score += points;
        this.updateDisplay();
        return points;
    }

    pause() {
        if (this.startTime && !this.pauseStartTime) {
            this.pauseStartTime = Date.now();
            // Stop the animation frame loop when pausing
            this.stopTimeUpdate();
        }
    }

    resume() {
        if (this.pauseStartTime) {
            this.pausedTime += Date.now() - this.pauseStartTime;
            this.pauseStartTime = null;
            // Restart the time update animation loop when resuming
            this.startTimeUpdate();
        }
    }

    getElapsedTime() {
        if (!this.startTime) return 0;
        const now = Date.now();
        const totalTime = now - this.startTime;
        const currentPausedTime = this.pauseStartTime ? (now - this.pauseStartTime) : 0;
        return (totalTime - this.pausedTime - currentPausedTime) / 1000;
    }

    updateDisplay() {
        this.scoreElement.textContent = `Score: ${this.score}`;
        this.livesElement.textContent = `Lives: ${this.lives}`;
        if (this.startTime) {
            const elapsed = this.getElapsedTime().toFixed(1);
            this.timeElement.textContent = `Time: ${elapsed}s`;
        }
    }

    reset() {
        this.stopTimeUpdate();
        this.score = 0;
        this.startTime = null;
        this.timeBonus = 0;
        this.updateDisplay();
    }

    calculateTimeBonus() {
        if (!this.startTime) return 0;
        const timeTaken = this.getElapsedTime(); // Use paused-adjusted time
        // Bonus formula: faster completion = higher bonus
        // 1000 points for very fast, then diminishing returns
        // Always gives some bonus, even for slow completion
        if (timeTaken <= 100) {
            this.timeBonus = Math.max(1000 - Math.floor(timeTaken * 10), 100);
        } else {
            // After 100 seconds, give smaller bonus that still differentiates times
            this.timeBonus = Math.max(100 - Math.floor((timeTaken - 100) * 2), 10);
        }
        return this.timeBonus;
    }

    getFinalScore() {
        return this.score + this.calculateTimeBonus();
    }


    loseLife() {
        this.lives--;
        this.updateDisplay();
        return this.lives <= 0; // Return true if game over
    }

    reset() {
        this.score = 0;
        this.lives = 3;
        this.startTime = null;
        this.timeBonus = 0;
        this.pausedTime = 0;
        this.pauseStartTime = null;
        this.updateDisplay();
    }

    addToGameScreen(gameScreen) {
        gameScreen.element.appendChild(this.scoreElement);
        gameScreen.element.appendChild(this.timeElement);
        gameScreen.element.appendChild(this.livesElement);
    }
}