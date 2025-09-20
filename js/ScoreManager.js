class ScoreManager {
    constructor() {
        this.score = 0;
        this.startTime = null;
        this.timeBonus = 0;
        this.animationFrameId = null;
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

        this.updateDisplay();
    }

    startLevel() {
        this.startTime = Date.now();
        this.startTimeUpdate();
    }

    startTimeUpdate() {
        const updateTime = () => {
            if (this.startTime) {
                this.updateDisplay();
                this.animationFrameId = requestAnimationFrame(updateTime);
            }
        };
        updateTime();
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

    updateDisplay() {
        this.scoreElement.textContent = `Score: ${this.score}`;
        if (this.startTime) {
            const elapsed = ((Date.now() - this.startTime) / 1000).toFixed(1);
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
        const timeTaken = (Date.now() - this.startTime) / 1000; // Convert to seconds
        // Bonus formula: faster completion = higher bonus
        // Example: 1000 points - (seconds * 10)
        this.timeBonus = Math.max(1000 - Math.floor(timeTaken * 10), 0);
        return this.timeBonus;
    }

    getFinalScore() {
        return this.score + this.calculateTimeBonus();
    }

    updateDisplay() {
        this.scoreElement.textContent = `Score: ${this.score}`;
        if (this.startTime) {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            this.timeElement.textContent = `Time: ${elapsed}s`;
        }
    }

    reset() {
        this.score = 0;
        this.startTime = null;
        this.timeBonus = 0;
        this.updateDisplay();
    }

    addToGameScreen(gameScreen) {
        gameScreen.element.appendChild(this.scoreElement);
        gameScreen.element.appendChild(this.timeElement);
    }
}