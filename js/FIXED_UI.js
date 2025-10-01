class FixedUI {
    constructor() {
        this.cutsceneOverlay = null;
        this.cutsceneCallback = null;
        this.isCutsceneVisible = false;
        this.initialized = false;
        
        // Initialize when DOM is ready
        this.initializeWhenReady();
    }
    
    initializeWhenReady() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initialize());
        } else {
            this.initialize();
        }
    }
    
    initialize() {
        if (this.initialized) return;
        
        console.log('🎬 Initializing FixedUI...');
        
        // Create overlay
        this.cutsceneOverlay = document.createElement('div');
        this.cutsceneOverlay.id = 'fixed-cutscene-overlay';
        this.cutsceneOverlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100vw;
            height: 100vh;
            background: rgba(0, 0, 0, 0.95);
            display: none;
            z-index: 99999;
            justify-content: center;
            align-items: center;
            font-family: Arial, sans-serif;
            cursor: pointer;
        `;
        
        // Create content container
        const container = document.createElement('div');
        container.style.cssText = `
            background: linear-gradient(135deg, #1a1a2e, #16213e);
            border: 3px solid #0f3460;
            border-radius: 15px;
            padding: 40px;
            max-width: 600px;
            max-height: 80vh;
            text-align: center;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.8);
            overflow-y: auto;
            position: relative;
        `;
        
        // Create title
        const title = document.createElement('h2');
        title.id = 'fixed-cutscene-title';
        title.style.cssText = `
            color: #e94560;
            font-size: 28px;
            margin: 0 0 20px 0;
            text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
            font-weight: bold;
        `;
        title.textContent = 'Cutscene Title';
        
        // Create image
        const image = document.createElement('img');
        image.id = 'fixed-cutscene-image';
        image.style.cssText = `
            max-width: 100%;
            max-height: 300px;
            border-radius: 10px;
            margin: 0 0 20px 0;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.5);
            display: none;
        `;
        
        // Create text
        const text = document.createElement('p');
        text.id = 'fixed-cutscene-text';
        text.style.cssText = `
            color: #ffffff;
            font-size: 18px;
            line-height: 1.6;
            margin: 0 0 20px 0;
            text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
        `;
        text.textContent = 'Cutscene text goes here';
        
        // Create continue text
        const continueText = document.createElement('div');
        continueText.id = 'fixed-cutscene-continue';
        continueText.style.cssText = `
            color: #e94560;
            font-size: 16px;
            font-style: italic;
            margin-top: 20px;
            animation: pulse 1.5s infinite;
        `;
        continueText.textContent = 'Press any key or click to continue...';
        
        // Add pulse animation
        if (!document.getElementById('fixed-ui-styles')) {
            const style = document.createElement('style');
            style.id = 'fixed-ui-styles';
            style.textContent = `
                @keyframes pulse {
                    0% { opacity: 0.6; }
                    50% { opacity: 1; }
                    100% { opacity: 0.6; }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Assemble
        container.appendChild(title);
        container.appendChild(image);
        container.appendChild(text);
        container.appendChild(continueText);
        this.cutsceneOverlay.appendChild(container);
        
        // Add to DOM
        document.body.appendChild(this.cutsceneOverlay);
        
        // Set up event listeners
        this.setupEventListeners();
        
        this.initialized = true;
    }
    
    setupEventListeners() {
        // Click handler
        this.cutsceneOverlay.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            if (this.isCutsceneVisible && this.cutsceneCallback) {
                this.cutsceneCallback();
            }
        });
        
        // Keyboard handler
        this.keyHandler = (event) => {
            if (this.isCutsceneVisible && this.cutsceneCallback) {
                event.preventDefault();
                this.cutsceneCallback();
            }
        };
        
        document.addEventListener('keydown', this.keyHandler);
    }
    
    showCutscene(cutscene, callback) {
        // Ensure initialization
        if (!this.initialized) {
            this.initialize();
        }
        
        if (!cutscene) {
            return;
        }
        
        this.cutsceneCallback = callback;
        this.isCutsceneVisible = true;
        
        // Update content
        const title = document.getElementById('fixed-cutscene-title');
        const text = document.getElementById('fixed-cutscene-text');
        const image = document.getElementById('fixed-cutscene-image');
        const continueText = document.getElementById('fixed-cutscene-continue');
        
        if (title) title.textContent = cutscene.title || 'Cutscene';
        if (text) text.textContent = cutscene.text || '';
        if (continueText) continueText.textContent = cutscene.nextText || 'Press any key or click to continue...';
        
        // Handle image
        if (image) {
            if (cutscene.image) {
                image.src = cutscene.image;
                image.style.display = 'block';
                image.onerror = () => {
                    image.style.display = 'none';
                };
            } else {
                image.style.display = 'none';
            }
        }
        
        // Show with animation
        this.cutsceneOverlay.style.display = 'flex';
        this.cutsceneOverlay.style.opacity = '0';
        this.cutsceneOverlay.style.transition = 'opacity 0.3s ease-in';
        
        requestAnimationFrame(() => {
            this.cutsceneOverlay.style.opacity = '1';
        });
    }
    
    hideCutscene() {
        if (!this.isCutsceneVisible) {
            return;
        }
        
        this.isCutsceneVisible = false;
        this.cutsceneCallback = null;
        
        this.cutsceneOverlay.style.transition = 'opacity 0.3s ease-out';
        this.cutsceneOverlay.style.opacity = '0';
        
        setTimeout(() => {
            this.cutsceneOverlay.style.display = 'none';
            this.cutsceneOverlay.style.transition = '';
        }, 300);
    }
    
    isCutsceneActive() {
        return this.isCutsceneVisible;
    }
    
    cleanup() {
        if (this.keyHandler) {
            document.removeEventListener('keydown', this.keyHandler);
        }
        if (this.cutsceneOverlay && this.cutsceneOverlay.parentNode) {
            this.cutsceneOverlay.parentNode.removeChild(this.cutsceneOverlay);
        }
    }
}
