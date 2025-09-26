/**
 * StoryManager - Handles cutscene display with skip controls
 * Supports typewriter text animation with keyboard controls
 */
function StoryManager() {
    this.overlayEl = null;
    this.textEl = null;
    this.typing = false;
    this.currentTypeTimer = null;
    this.currentScene = null;
    this.currentLineIndex = 0;
    this.scenePromise = null;
    this.sceneResolve = null;
    
    // Keyboard event listener
    document.addEventListener('keydown', (e) => {
        if (!this.isOpen()) return;
        
        if (e.key === 'Escape') { 
            e.preventDefault(); 
            this.skipScene(); 
        }
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight') { 
            e.preventDefault(); 
            this.nextOrFastForward(); 
        }
        if (e.key === 'ArrowLeft') { 
            e.preventDefault(); 
            this.prev && this.prev(); 
        }
    });
}

/**
 * Check if story overlay is currently open
 */
StoryManager.prototype.isOpen = function () {
    return this.overlayEl && this.overlayEl.style.display !== 'none';
};

/**
 * Show a story scene with image and text
 * @param {Object} scene - Scene data with image, title, paragraphs
 * @returns {Promise} Resolves when scene is finished or skipped
 */
StoryManager.prototype.showScene = function (scene) {
    return new Promise((resolve) => {
        // Clear any existing scene and timers
        this.typing = false;
        if (this.currentTypeTimer) {
            clearTimeout(this.currentTypeTimer);
            this.currentTypeTimer = null;
        }
        
        this.sceneResolve = resolve;
        this.scenePromise = Promise.resolve();
        this.currentScene = scene;
        this.currentLineIndex = 0;
        
        this.createOverlay();
        this.displayScene();
    });
};

/**
 * Create the story overlay element
 */
StoryManager.prototype.createOverlay = function () {
    if (this.overlayEl) {
        this.overlayEl.remove();
    }
    
    this.overlayEl = document.createElement('div');
    this.overlayEl.className = 'overlay';
    this.overlayEl.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(8,12,20,.92);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-family: Arial, sans-serif;
    `;
    
    const content = document.createElement('div');
    content.className = 'overlay-content';
    content.style.cssText = `
        max-width: 80%;
        max-height: 80%;
        text-align: center;
        padding: 2rem;
    `;
    
    this.overlayEl.appendChild(content);
    document.body.appendChild(this.overlayEl);
};

/**
 * Display the current scene
 */
StoryManager.prototype.displayScene = function () {
    const content = this.overlayEl.querySelector('.overlay-content');
    content.innerHTML = '';
    
    // Add image if present
    if (this.currentScene.image) {
        const img = document.createElement('img');
        img.src = window.Assets.image(this.currentScene.image)?.src || this.currentScene.image;
        img.style.cssText = `
            max-width: 100%;
            max-height: 50vh;
            object-fit: contain;
            margin-bottom: 1rem;
        `;
        content.appendChild(img);
    }
    
    // Add title if present
    if (this.currentScene.title) {
        const title = document.createElement('h2');
        title.textContent = this.currentScene.title;
        title.style.cssText = `
            font-size: 2rem;
            margin-bottom: 1rem;
            color: #4CAF50;
        `;
        content.appendChild(title);
    }
    
    // Create text container
    this.textEl = document.createElement('div');
    this.textEl.style.cssText = `
        font-size: 1.2rem;
        line-height: 1.6;
        text-align: left;
    `;
    content.appendChild(this.textEl);
    
    // Start typing animation
    this.startTyping();
};

/**
 * Start the typewriter animation for current scene
 */
StoryManager.prototype.startTyping = function () {
    if (!this.currentScene || !this.currentScene.paragraphs || this.currentScene.paragraphs.length === 0) {
        this.finish();
        return;
    }
    
    this.currentLineIndex = 0;
    this.typeNextLine();
};

/**
 * Type the next line of text
 */
StoryManager.prototype.typeNextLine = function () {
    if (!this.currentScene || !this.currentScene.paragraphs || this.currentLineIndex >= this.currentScene.paragraphs.length) {
        this.finish();
        return;
    }
    
    const line = this.currentScene.paragraphs[this.currentLineIndex];
    const p = document.createElement('p');
    p.style.cssText = `
        margin: 1rem 0;
        opacity: 0;
        transition: opacity 0.3s ease;
    `;
    this.textEl.appendChild(p);
    
    this._typeText(p, line, 18);
};

/**
 * Typewriter text animation
 * @param {HTMLElement} node - Element to type into
 * @param {string} full - Full text to type
 * @param {number} speed - Typing speed in ms
 */
StoryManager.prototype._typeText = async function (node, full, speed = 18) {
    this.typing = true;
    node.setAttribute('data-full', full);
    let i = 0;
    
    const step = () => {
        if (!this.typing) return;
        i++;
        node.textContent = full.slice(0, i);
        if (i >= full.length) {
            node.classList.add('show');
            node.style.opacity = '1';
            this.typing = false;
            this.currentLineIndex++;
            
            // Auto-advance after a short delay
            setTimeout(() => {
                if (this.currentScene && this.currentScene.paragraphs && this.currentLineIndex < this.currentScene.paragraphs.length) {
                    this.typeNextLine();
                } else {
                    this.finish();
                }
            }, 1000);
            return;
        }
        this.currentTypeTimer = setTimeout(step, speed);
    };
    step();
};

/**
 * Next or fast forward action
 */
StoryManager.prototype.nextOrFastForward = function () {
    if (this.typing) { 
        this.skipCurrentAnimation(); 
        return; 
    }
    this.next && this.next();
};

/**
 * Skip current typewriter animation
 */
StoryManager.prototype.skipCurrentAnimation = function () {
    if (!this.typing) return;
    const last = this.textEl?.lastElementChild;
    if (!last) return;
    
    if (this.currentTypeTimer) clearTimeout(this.currentTypeTimer);
    this.currentTypeTimer = null;
    
    const full = last.getAttribute('data-full') || last.textContent;
    last.textContent = full;
    last.classList.add('show');
    last.style.opacity = '1';
    this.typing = false;
    
    this.currentLineIndex++;
    if (this.currentScene && this.currentScene.paragraphs && this.currentLineIndex < this.currentScene.paragraphs.length) {
        this.typeNextLine();
    } else {
        this.finish();
    }
};

/**
 * Skip entire scene
 */
StoryManager.prototype.skipScene = function () {
    this.typing = false;
    if (this.currentTypeTimer) clearTimeout(this.currentTypeTimer);
    this.currentTypeTimer = null;
    this.finish();
};

/**
 * Finish the current scene
 */
StoryManager.prototype.finish = function () {
    if (this.overlayEl) {
        this.overlayEl.style.display = 'none';
        this.overlayEl.remove();
        this.overlayEl = null;
    }
    
    this.typing = false;
    this.currentTypeTimer = null;
    this.currentScene = null;
    this.currentLineIndex = 0;
    
    if (this.sceneResolve) {
        this.sceneResolve();
        this.sceneResolve = null;
    }
};

/**
 * Hide the story overlay
 */
StoryManager.prototype.hide = function () {
    if (this.overlayEl) {
        this.overlayEl.style.display = 'none';
    }
};
