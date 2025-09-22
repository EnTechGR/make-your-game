class Brick {
  constructor(x, y, colorIndex) {
    this.element = null;
    this.x = x;
    this.y = y;
    this.width = GAME_CONSTANTS.BRICK_WIDTH;
    this.height = GAME_CONSTANTS.BRICK_HEIGHT;
    this.colorIndex = colorIndex;
    this.maxHits = colorIndex; // 1 = 1 hit, 2 = 2 hits, 3 = 3 hits
    this.currentHits = 0;
    this.sprite = GAME_CONSTANTS.BRICK_COLORS[colorIndex].sprite;
    this.isDestroyed = false;

    this.createBrickElement();
  }

  createBrickElement() {
    this.element = document.createElement("div");
    this.element.className = "brick";
    this.element.style.position = "absolute";
    this.element.style.width = this.width + "px";
    this.element.style.height = this.height + "px";
    this.element.style.backgroundImage = `url(${GAME_CONSTANTS.ASSETS.SPRITE_SHEET})`;
    this.element.style.backgroundPosition = `-${this.sprite.x}px -${this.sprite.y}px`;
    this.element.style.backgroundRepeat = "no-repeat";
    this.element.style.imageRendering = "pixelated";

    this.updatePosition();
  }

  updatePosition() {
    this.element.style.left = this.x + "px";
    this.element.style.top = this.y + "px";
  }

  getBounds() {
    return {
      left: this.x,
      right: this.x + this.width,
      top: this.y,
      bottom: this.y + this.height,
    };
  }

  hit() {
    this.currentHits++;
    if (this.currentHits >= this.maxHits) {
      this.destroy();
      return true; // Brick destroyed
    } else {
      // Change appearance to show damage
      this.updateAppearance();
      scoreManager.addBrickPoints(Math.floor((this.colorIndex + 1) / 2)); // Partial points for partial hits
      return false; // Brick still alive
    }
  }

  updateAppearance() {
    // Make brick slightly transparent to show it's been hit
    const opacity = 1 - (this.currentHits / this.maxHits) * 0.4;
    this.element.style.opacity = opacity;
  }

  destroy() {
        this.isDestroyed = true;
        if (this.element && this.element.parentNode) {
            scoreManager.addBrickPoints(this.colorIndex + 1);
            this.element.parentNode.removeChild(this.element);
        }
  }

  checkCollision(ball) {
    if (this.isDestroyed) return false;

    const ballBounds = ball.getBounds();
    const brickBounds = this.getBounds();

    return (
      ballBounds.right >= brickBounds.left &&
      ballBounds.left <= brickBounds.right &&
      ballBounds.bottom >= brickBounds.top &&
      ballBounds.top <= brickBounds.bottom
    );
  }
}

class BrickManager {
  constructor() {
    this.bricks = [];
    this.createBricks();
  }

  createBricks() {
    this.bricks = [];

    for (let row = 0; row < GAME_CONSTANTS.BRICK_ROWS; row++) {
      for (let col = 0; col < GAME_CONSTANTS.BRICK_COLS; col++) {
        const x =
          GAME_CONSTANTS.BRICK_OFFSET_LEFT +
          col * (GAME_CONSTANTS.BRICK_WIDTH + GAME_CONSTANTS.BRICK_PADDING);
        const y =
          GAME_CONSTANTS.BRICK_OFFSET_TOP +
          row * (GAME_CONSTANTS.BRICK_HEIGHT + GAME_CONSTANTS.BRICK_PADDING);

        const colorIndex = row % GAME_CONSTANTS.BRICK_COLORS.length;
        const brick = new Brick(x, y, colorIndex);
        this.bricks.push(brick);
      }
    }
  }

  addBricksToGameScreen(gameScreen) {
    this.bricks.forEach((brick) => {
      if (!brick.isDestroyed) {
        gameScreen.addGameObject(brick);
      }
    });
  }

  checkCollisions(ball) {
    let hitBrick = null;

    for (let brick of this.bricks) {
      if (brick.checkCollision(ball)) {
        hitBrick = brick;
        break;
      }
    }

    if (hitBrick) {
      const brickDestroyed = hitBrick.hit();

      // Simple collision response - reverse ball's Y velocity
      ball.vy = -ball.vy;

      return {
        hit: true,
        brick: hitBrick,
        destroyed: brickDestroyed,
      };
    }

    return { hit: false };
  }

  clearBricks() {
        this.bricks.forEach((brick) => {
            if (brick.element && brick.element.parentNode) {
                brick.element.parentNode.removeChild(brick.element);
            }
        });
        this.bricks = [];
    }

  reset() {
    this.bricks.forEach((brick) => {
      if (brick.element && brick.element.parentNode) {
        brick.element.parentNode.removeChild(brick.element);
      }
    });
    this.createBricks();
  }

  areAllBricksDestroyed() {
    return this.bricks.every(brick => brick.isDestroyed);
  }

  getRemainingBricksCount() {
    return this.bricks.filter(brick => !brick.isDestroyed).length;
  }
}
