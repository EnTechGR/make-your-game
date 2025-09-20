<<<<<<< HEAD
// Brick.js
class Brick {
    /**
     * Defines the different material types, their hit points, and the sprite sheet coordinates
     * provided by the user.
     * The values for 'x', 'y', 'width', and 'height' define the location of the texture
     * within the single sprite sheet image.
     */
    static MATERIALS = {
        // --- Core Bricks ---
        UNBREAKABLE: { // Using the Metal/Gray smooth block (Index 1)
            health: Infinity,
            sprites: [{ x: 1, y: 1, width: 24, height: 10 }]
        },
        WOOD: { // Using Dark wood plank (Index 2) and Light wood plank (Index 3)
            health: 2,
            sprites: [
                { x: 27, y: 1, width: 24, height: 10 }, // Full health
                { x: 53, y: 1, width: 24, height: 10 }  // Cracked state
            ]
        },
        CRYSTAL: { // Using the Purple crystal blocks (Index 4, 5) and (Index 9, 10)
            health: 2,
            sprites: [
                { x: 79, y: 1, width: 24, height: 10 }, // Full health (smooth)
                { x: 105, y: 1, width: 24, height: 10 }  // Damaged state (patterned)
            ]
        },
        FIREWALL: { // Using the Yellow-orange crack patterns (Index 6, 11, 12)
            health: 3,
            sprites: [
                { x: 131, y: 1, width: 32, height: 10 }, // Full health
                { x: 53, y: 13, width: 24, height: 10 }, // Chipped
                { x: 79, y: 13, width: 24, height: 10 }  // Cracked
            ]
        },
        MOSS: { // Using the Small green moss block (Index 7)
            health: 1,
            sprites: [{ x: 167, y: 1, width: 12, height: 12 }]
        },
        // For the Glitch Zone, using the Blue ice crack pattern (Index 13, 17, 19, 20, 22)
        GLITCH: {
            health: 3,
            sprites: [
                { x: 131, y: 15, width: 28, height: 12 }, // Full health (from user's table, index 13)
                { x: 105, y: 25, width: 24, height: 10 }, // Medium health (index 17)
                { x: 79, y: 37, width: 24, height: 10 }   // Low health (index 20)
            ]
        }
    };

    /**
     * Creates a new Brick instance.
     * @param {number} x The x-coordinate of the brick's top-left corner on the canvas.
     * @param {number} y The y-coordinate of the brick's top-left corner on the canvas.
     * @param {number} width The width of the brick on the canvas.
     * @param {number} height The height of the brick on the canvas.
     * @param {string} material The type of material ('UNBREAKABLE', 'WOOD', 'CRYSTAL', etc.).
     * @param {ImageLoader} imageLoader An instance of the ImageLoader with the sprite sheet.
     */
    constructor(x, y, width, height, material, imageLoader) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;

        const materialConfig = Brick.MATERIALS[material.toUpperCase()] || Brick.MATERIALS.WOOD;

        this.health = materialConfig.health;
        this.isDestroyed = false;

        this.sprites = materialConfig.sprites;
        this.spriteIndex = 0; // Index of the current sprite to display
        this.spriteSheet = imageLoader.spriteSheet; // Reference to the loaded sprite sheet image
    }

    /**
     * Handles a hit from the ball.
     * @returns {boolean} Returns true if the brick is destroyed, otherwise false.
     */
    hit() {
        if (!this.isDestroyed) {
            this.health--;
            if (this.health <= 0) {
                this.isDestroyed = true;
                return true;
            }
            if (this.spriteIndex < this.sprites.length - 1) {
                this.spriteIndex++;
            }
        }
        return false;
    }

    /**
     * Draws the brick on the specified 2D rendering context using the sprite sheet.
     * @param {CanvasRenderingContext2D} ctx The rendering context of the game.
     */
    draw(ctx) {
        if (!this.isDestroyed && this.spriteSheet) {
            const sprite = this.sprites[this.spriteIndex];
            
            ctx.drawImage(
                this.spriteSheet, // The image object to use
                sprite.x,         // The x-coordinate of the top-left corner of the source rectangle
                sprite.y,         // The y-coordinate of the top-left corner of the source rectangle
                sprite.width,     // The width of the source rectangle
                sprite.height,    // The height of the source rectangle
                this.x,           // The x-coordinate of the destination rectangle on the canvas
                this.y,           // The y-coordinate of the destination rectangle on the canvas
                this.width,       // The width of the destination rectangle
                this.height       // The height of the destination rectangle
            );
        }
    }
=======
class Brick {
  constructor(x, y, colorIndex) {
    this.element = null;
    this.x = x;
    this.y = y;
    this.width = GAME_CONSTANTS.BRICK_WIDTH;
    this.height = GAME_CONSTANTS.BRICK_HEIGHT;
    this.colorIndex = colorIndex;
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

  destroy() {
    this.isDestroyed = true;
    if (this.element && this.element.parentNode) {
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
      hitBrick.destroy();

      // Simple collision response - reverse ball's Y velocity
      ball.vy = -ball.vy;

      return {
        hit: true,
        brick: hitBrick,
      };
    }

    return { hit: false };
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
>>>>>>> patwip
}
