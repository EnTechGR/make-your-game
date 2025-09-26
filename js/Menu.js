// js/Menu.js (Final Corrected Version for Performance)

class Menu {
  constructor() {
    this.element = null;
    this.isVisible = false;
    this.callbacks = {
      resume: null,
      restart: null,
      returnHome: null
    };

    this.titleElement = null;

    this.createMenuElement();
  }

  createMenuElement() {
    this.element = document.createElement("div");
    this.element.id = "gameMenu";
    this.element.className = "game-menu";
    
    this.element.style.position = "absolute";
    this.element.style.top = "0";
    this.element.style.left = "0";
    this.element.style.width = "100%";
    this.element.style.height = "100%";
    this.element.style.backgroundColor = "rgba(0, 0, 0, 0.8)";
    // --- CRITICAL FIX START ---
    // 1. Structural CSS: Keep display: flex, so no reflow is triggered later.
    this.element.style.display = "flex"; 
    // 2. Visual Hiding: Hide it using opacity (GPU-friendly).
    this.element.style.opacity = "0";
    // 3. Interactivity Hiding: Prevent clicks from hitting it when hidden.
    this.element.style.pointerEvents = "none";
    // 4. Optional: Add transition for smooth fade
    this.element.style.transition = "opacity 0.2s ease-in-out"; 
    // --- CRITICAL FIX END ---
    
    this.element.style.flexDirection = "column";
    this.element.style.justifyContent = "center";
    this.element.style.alignItems = "center";
    this.element.style.zIndex = "2000";
    this.element.style.fontSize = "24px";
    this.element.style.color = "white";
    this.element.style.fontFamily = "Arial, sans-serif";

    this.titleElement = document.createElement("h2");
    this.titleElement.textContent = "PAUSED";
    this.titleElement.style.marginBottom = "30px";
    this.titleElement.style.fontSize = "36px";
    this.titleElement.style.textShadow = "2px 2px 4px rgba(0,0,0,0.8)";
    
    this.resumeButton = document.createElement("button");
    this.resumeButton.textContent = "Resume (ESC)";
    this.resumeButton.className = "menu-button";
    this.styleButton(this.resumeButton);
    this.resumeButton.addEventListener("click", () => this.resume());
    
    const restartButton = document.createElement("button");
    restartButton.textContent = "Restart";
    restartButton.className = "menu-button";
    this.styleButton(restartButton);
    restartButton.addEventListener("click", () => this.restart());

    // Add home button
    this.homeButton = document.createElement("button");
    this.homeButton.textContent = "Return to Home";
    this.homeButton.className = "menu-button";
    this.styleButton(this.homeButton);
    this.homeButton.addEventListener("click", () => this.returnHome());
    this.homeButton.style.display = "none"; // Hide by default
    
    const instructions = document.createElement("div");
    instructions.innerHTML = `
      <div style="margin-top: 40px; font-size: 16px; text-align: center; line-height: 1.5;">
        <div>Press <strong>ESC</strong> to pause/resume</div>
        <div>Use <strong>Arrow Keys</strong> or <strong>A/D</strong> to move paddle</div>
      </div>
    `;
    
    this.element.appendChild(this.titleElement);
    this.element.appendChild(this.resumeButton);
    this.element.appendChild(restartButton);
    this.element.appendChild(this.homeButton);
    this.element.appendChild(instructions);
  }

  styleButton(button) {
    button.style.padding = "15px 30px";
    button.style.margin = "10px";
    button.style.fontSize = "20px";
    button.style.backgroundColor = "#4CAF50";
    button.style.color = "white";
    button.style.border = "none";
    button.style.borderRadius = "5px";
    button.style.cursor = "pointer";
    button.style.transition = "background-color 0.3s";
    button.style.minWidth = "200px";
    
    button.addEventListener("mouseenter", () => {
      button.style.backgroundColor = "#45a049";
    });
    
    button.addEventListener("mouseleave", () => {
      button.style.backgroundColor = "#4CAF50";
    });
  }

  show(type = 'pause') {
        this.isVisible = true;
        // --- CRITICAL FIX START ---
        this.element.style.opacity = "1";
        this.element.style.pointerEvents = "auto";
        // Do NOT change this.element.style.display
        // --- CRITICAL FIX END ---

        if (type === 'gameOver') {
            this.titleElement.textContent = "GAME OVER";
            this.resumeButton.style.display = "none";
            this.homeButton.style.display = "block";
        } else if (type === 'levelComplete') {
            this.titleElement.textContent = "LEVEL COMPLETE";
            this.resumeButton.style.display = "none";
            this.homeButton.style.display = "none";
        } else {
            this.titleElement.textContent = "PAUSED";
            this.resumeButton.style.display = "block";
            this.homeButton.style.display = "none";
        }
    }

  returnHome() {
        if (this.callbacks.returnHome) {
            this.callbacks.returnHome();
        }
        this.hide();
    }

  hide() {
    this.isVisible = false;
    // --- CRITICAL FIX START ---
    this.element.style.opacity = "0";
    this.element.style.pointerEvents = "none";
    // Do NOT change this.element.style.display
    // --- CRITICAL FIX END ---
  }

  resume() {
    if (this.callbacks.resume) {
      this.callbacks.resume();
    }
    this.hide();
  }

  restart() {
    if (this.callbacks.restart) {
      this.callbacks.restart();
    }
    this.hide();
  }

  setCallbacks(resumeCallback, restartCallback, returnHomeCallback) {
        this.callbacks.resume = resumeCallback;
        this.callbacks.restart = restartCallback;
        this.callbacks.returnHome = returnHomeCallback;
    }

  isMenuVisible() {
    return this.isVisible;
  }
}