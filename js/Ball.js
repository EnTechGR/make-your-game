// js/Ball.js (Updated)

class Ball {
  constructor() {
    this.element = null;
    
    // FIX: Initialize position properties first (CRITICAL)
    this.x = GAME_CONSTANTS.BALL_DEFAULT_POSITION.X;
    this.y = GAME_CONSTANTS.BALL_DEFAULT_POSITION.Y;
    
    // Initialize velocity properties
    this.vx =
      Math.random() > 0.5
        ? GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X
        : -GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X;
    this.vy = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.Y;
        
    this.size = GAME_CONSTANTS.BALL_SIZE;
    this.gameScreenWidth = GAME_CONSTANTS.SCREEN_WIDTH;
    this.gameScreenHeight = GAME_CONSTANTS.SCREEN_HEIGHT;
    this.bounds = { left: 0, right: 0, top: 0, bottom: 0 };

    // NEW: Ball state property
    this.isAttached = true; 

    this.createBallElement();
  }

  update(deltaTime) {
    // NEW: Don't move if attached
    if (this.isAttached) {
        return;
    }
    
    const deltaSeconds = deltaTime / 1000;

    this.x += this.vx * deltaSeconds;
    this.y += this.vy * deltaSeconds;

    if (this.x <= 0) {
      this.x = 0;
      this.vx = Math.abs(this.vx);
    }

    if (this.x >= this.gameScreenWidth - this.size) {
      this.x = this.gameScreenWidth - this.size;
      this.vx = -Math.abs(this.vx);
    }

    if (this.y <= 0) {
      this.y = 0;
      this.vy = Math.abs(this.vy);
    }

    this.updatePosition();
  }

  createBallElement() {
    this.element = document.createElement("div");
    this.element.id = "ball";
    this.element.className = "ball";

    this.element.style.position = "absolute";
    this.element.style.width = this.size + "px";
    this.element.style.height = this.size + "px";
    this.element.style.borderRadius = "50%";

    this.element.style.zIndex = "1000";

    this.element.style.transform = "translate3d(0, 0, 0)"; 
    
    this.element.style.backgroundImage = `url(${GAME_CONSTANTS.ASSETS.SPRITE_SHEET})`;
    this.element.style.backgroundRepeat = "no-repeat"; // Ensure sprite doesn't tile

    // CRITICAL NEW FIX: Set the correct sprite sheet offset
    const spritePos = GAME_CONSTANTS.BALL_SPRITE_POSITION;
    this.element.style.backgroundPosition = `-${spritePos.x}px -${spritePos.y}px`;
    
    // Set the ball element's size if it wasn't already set
    this.element.style.width = this.size + "px";
    this.element.style.height = this.size + "px";
  }

  /**
   * CRITICAL PERFORMANCE CHANGE: Use CSS transform for GPU-accelerated movement.
   */
  updatePosition() {
    this.element.style.transform = `translate3d(${this.x}px, ${this.y}px, 0)`;
  }

  update(deltaTime) {
    // NEW: Only move the ball if it's NOT attached
    if (this.isAttached) {
        return;
    }
    
    const deltaSeconds = deltaTime / 1000;

    this.x += this.vx * deltaSeconds;
    this.y += this.vy * deltaSeconds;

    if (this.x <= 0) {
      this.x = 0;
      this.vx = Math.abs(this.vx);
    }

    if (this.x >= this.gameScreenWidth - this.size) {
      this.x = this.gameScreenWidth - this.size;
      this.vx = -Math.abs(this.vx);
    }

    if (this.y <= 0) {
      this.y = 0;
      this.vy = Math.abs(this.vy);
    }

    this.updatePosition();
  }

  checkPaddleCollision(paddle) {
    // NEW: No collision check if attached
    if (this.isAttached) {
        return;
    }

    const ballBounds = this.getBounds();
    const paddleBounds = paddle.getBounds();

    if (
      ballBounds.right >= paddleBounds.left &&
      ballBounds.left <= paddleBounds.right &&
      ballBounds.bottom >= paddleBounds.top &&
      ballBounds.top <= paddleBounds.bottom
    ) {
      if (this.vy > 0) {
        this.vy = -Math.abs(this.vy);
        this.y = paddleBounds.top - this.size;

        const paddleCenter =
          paddleBounds.left + (paddleBounds.right - paddleBounds.left) / 2;
        const ballCenter = this.x + this.size / 2;
        const hitOffset =
          (ballCenter - paddleCenter) /
          ((paddleBounds.right - paddleBounds.left) / 2);

        this.vx = hitOffset * 150;
      }
    }
  }

  // NEW: Function to release the ball
  release() {
      this.isAttached = false;
      // Set the initial upward velocity
      this.vy = -Math.abs(GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.Y); 
  }

  reset(paddle) {
    // NEW: Set isAttached to true on reset
    this.isAttached = true;
    
    // Reset velocities (only applies when released later)
    this.vx =
      Math.random() > 0.5
        ? GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X
        : -GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.X;
    this.vy = GAME_CONSTANTS.BALL_DEFAULT_VELOCITY.Y;
    
    if (paddle) {
      this.positionOnPaddle(paddle);
    } else {
      this.x = GAME_CONSTANTS.BALL_DEFAULT_POSITION.X;
      this.y = GAME_CONSTANTS.BALL_DEFAULT_POSITION.Y;
      this.updatePosition();
    }
  }

  getIsAttached() {
      return this.isAttached;
  }

  getBounds() {
    // CRITICAL FIX: Update the existing object (no new object creation!)
    this.bounds.left = this.x;
    this.bounds.right = this.x + this.size;
    this.bounds.top = this.y;
    this.bounds.bottom = this.y + this.size;
        
    return this.bounds;
  }

  isOutOfBounds() {
    return this.y > this.gameScreenHeight;
  }
  
  // NEW: Getter for the attached state
  getIsAttached() {
      return this.isAttached;
  }

  setGameScreenDimensions(width, height) {
    this.gameScreenWidth = width;
    this.gameScreenHeight = height;
  }

  positionOnPaddle(paddle) {
    // NEW: The ball's X position tracks the paddle's X position.
    this.x = paddle.getCenterX() - this.size / 2;
    this.y = paddle.getBounds().top - this.size;
    this.updatePosition();
  }
}