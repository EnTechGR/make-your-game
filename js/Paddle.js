<<<<<<< HEAD
/**
 * @fileoverview Defines the Paddle class for the BREAKOUT.EXE game.
 * The paddle can have three different sizes: normal, wide, and small,
 * each with a corresponding sprite on the sprite sheet.
 */

class Paddle {
    /**
     * Defines the different paddle sizes and their corresponding sprite sheet coordinates.
     * These constants are used to set the paddle's visual appearance and dimensions.
     */
    static SIZES = {
        NORMAL: {
            x: 152,
            y: 79,
            width: 128,
            height: 25
        },
        WIDE: {
            x: 0,
            y: 111,
            width: 161,
            height: 25
        },
        SMALL: {
            x: 184,
            y: 111,
            width: 96,
            height: 25
        }
    };

    /**
     * Creates a new Paddle instance.
     * @param {number} x The initial x-coordinate of the paddle's top-left corner on the canvas.
     * @param {number} y The initial y-coordinate of the paddle's top-left corner on the canvas.
     * @param {ImageLoader} imageLoader The ImageLoader instance with the loaded sprite sheet.
     */
    constructor(x, y, imageLoader) {
        this.x = x;
        this.y = y;
        
        // Default to the normal paddle size on initialization
        this.currentSize = Paddle.SIZES.NORMAL;
        this.width = this.currentSize.width;
        this.height = this.currentSize.height;

        this.spriteSheet = imageLoader.spriteSheet;
    }

    /**
     * Draws the paddle on the specified 2D rendering context using the sprite sheet.
     * @param {CanvasRenderingContext2D} ctx The rendering context of the game.
     */
    draw(ctx) {
        if (this.spriteSheet) {
            const sprite = this.currentSize;
            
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
    
    /**
     * Sets the paddle's size to the normal dimensions.
     */
    setToNormal() {
        this.currentSize = Paddle.SIZES.NORMAL;
        this.width = this.currentSize.width;
        this.height = this.currentSize.height;
    }

    /**
     * Sets the paddle's size to the wide dimensions, typically for a bonus.
     */
    setToWide() {
        this.currentSize = Paddle.SIZES.WIDE;
        this.width = this.currentSize.width;
        this.height = this.currentSize.height;
    }

    /**
     * Sets the paddle's size to the small dimensions, typically for a penalty.
     */
    setToSmall() {
        this.currentSize = Paddle.SIZES.SMALL;
        this.width = this.currentSize.width;
        this.height = this.currentSize.height;
    }
=======
class Paddle {
  constructor() {
    this.element = null;
    this.gameScreenWidth = GAME_CONSTANTS.SCREEN_WIDTH;

    // Sprite positions for different paddle sizes (from sprite sheet bottom row)
    this.spritePositions = GAME_CONSTANTS.PADDLE_SPRITE_POSITIONS;

    this.currentState = GAME_CONSTANTS.PADDLE_STATES.NORMAL;
    this.x = GAME_CONSTANTS.PADDLE_DEFAULT_POSITION.X;
    this.y = GAME_CONSTANTS.PADDLE_DEFAULT_POSITION.Y;
    this.speed = GAME_CONSTANTS.PADDLE_SPEEDS.DEFAULT;

    this.createPaddleElement();
    this.updateSize();
  }

  createPaddleElement() {
    this.element = document.createElement("div");
    this.element.id = "paddle";
    this.element.className = this.currentState;

    // Set positioning
    this.element.style.position = "absolute";

    // Set up sprite background
    this.element.style.backgroundImage = `url(${GAME_CONSTANTS.ASSETS.SPRITE_SHEET})`;
    this.element.style.backgroundRepeat = "no-repeat";
    this.element.style.imageRendering = "pixelated";
  }

  setState(newState) {
    if (GAME_CONSTANTS.PADDLE_STATES[newState.toUpperCase()]) {
      this.currentState = GAME_CONSTANTS.PADDLE_STATES[newState.toUpperCase()];
      this.element.className = this.currentState;
      this.updateSize();
    }
  }

  updateSize() {
    const sprite = this.spritePositions[this.currentState.toUpperCase()];

    // Set element dimensions
    this.element.style.width = sprite.width + "px";
    this.element.style.height = sprite.height + "px";

    // Set sprite background position
    this.element.style.backgroundPosition = `-${sprite.x}px -${sprite.y}px`;

    this.updatePosition();
  }

  updatePosition() {
    this.element.style.left = this.x + "px";
    this.element.style.top = this.y + "px";
  }

  getWidth() {
    return this.spritePositions[this.currentState.toUpperCase()].width;
  }

  getHeight() {
    return this.spritePositions[this.currentState.toUpperCase()].height;
  }

  update(deltaTime, inputHandler) {
    const deltaSeconds = deltaTime / 1000;

    if (inputHandler.isLeftPressed()) {
      this.x -= this.speed * deltaSeconds;
    }

    if (inputHandler.isRightPressed()) {
      this.x += this.speed * deltaSeconds;
    }

    this.x = Math.max(0, Math.min(this.x, this.gameScreenWidth - this.getWidth()));

    this.updatePosition();
  }

  setGameScreenWidth(width) {
    this.gameScreenWidth = width;
  }

  getBounds() {
    return {
      left: this.x,
      right: this.x + this.getWidth(),
      top: this.y,
      bottom: this.y + this.getHeight(),
    };
  }

  getCenterX() {
    return this.x + this.getWidth() / 2;
  }
>>>>>>> patwip
}
