class StoryManager {
    constructor() {
        this.cutscenes = null;
        this.currentCutscene = null;
        this.isPlaying = false;
        this.game = null;
        this.ui = null;
        
        // Fallback cutscenes if JSON loading fails
        this.fallbackCutscenes = {
            "intro_arcade": {
                "title": "Welcome to Arkanoid!",
                "text": "Welcome to the ultimate brick-breaking adventure! Your mission is to clear all the bricks in each level while avoiding losing your ball. Use the arrow keys or A/D to move your paddle. Good luck, space pilot!",
                "image": "assets/images/intro_arcade.jpeg",
                "nextText": "Press any key to continue..."
            },
            "intro_level_1": {
                "title": "Level 1 - Training Ground",
                "text": "This is your first mission. The bricks here are relatively weak, but don't underestimate them. Focus on your timing and precision. Each brick you destroy earns you points!",
                "image": "assets/images/intro_level_1.jpeg",
                "nextText": "Press any key to start Level 1..."
            },
            "intro_level_2": {
                "title": "Level 2 - Rising Challenge",
                "text": "Welcome to Level 2! The bricks are getting stronger and the gameplay is faster. Your skills from Level 1 will serve you well, but be prepared for a tougher challenge ahead!",
                "image": "assets/images/intro_level_2.png",
                "nextText": "Press any key to start Level 2..."
            },
            "intro_level_3": {
                "title": "Level 3 - Advanced Combat",
                "text": "Level 3 awaits! The difficulty is ramping up significantly. Stronger bricks, faster ball speed, and more complex patterns will test your true Arkanoid skills. Are you ready?",
                "image": "assets/images/intro_level_3.png",
                "nextText": "Press any key to start Level 3..."
            },
            "intro_level_4": {
                "title": "Level 4 - Elite Mission",
                "text": "You've reached Level 4 - the penultimate challenge! Only the most skilled pilots make it this far. The bricks are at their strongest, and the ball moves with lightning speed. This is where legends are forged!",
                "image": "assets/images/intro_level_4.png",
                "nextText": "Press any key to start Level 4..."
            },
            "intro_level_5": {
                "title": "Level 5 - Final Boss",
                "text": "The ultimate challenge awaits! Level 5 is the final test of your Arkanoid mastery. Every brick destroyed brings you closer to becoming the ultimate champion. The galaxy is watching - make it count!",
                "image": "assets/images/background_level2.jpg",
                "nextText": "Press any key to start the final level..."
            },
            "after_level_1": {
                "title": "Level 1 Complete!",
                "text": "Excellent work! You've successfully completed your first mission. The basics are down, but the real challenge is just beginning. Ready for Level 2?",
                "image": "assets/images/after_level_1.png",
                "nextText": "Press any key to continue..."
            },
            "after_level_2": {
                "title": "Level 2 Complete!",
                "text": "Impressive! You're getting the hang of this. The difficulty is ramping up, but you're handling it well. The next level will test your skills even further.",
                "image": "assets/images/after_level_2.png",
                "nextText": "Press any key to continue..."
            },
            "after_level_3": {
                "title": "Level 3 Complete!",
                "text": "Outstanding performance! You're becoming a true Arkanoid master. The final levels will push your abilities to the limit. Can you handle the ultimate challenge?",
                "image": "assets/images/after_level_3.png",
                "nextText": "Press any key to continue..."
            },
            "after_level_4": {
                "title": "Level 4 Complete!",
                "text": "Incredible! You've made it to the final level. This is where legends are made. The ultimate test awaits you - are you ready to become the Arkanoid champion?",
                "image": "assets/images/after_level_4.png",
                "nextText": "Press any key to continue..."
            },
            "dev_milestone_1": {
                "title": "Score Milestone!",
                "text": "Congratulations! You've reached 1500 points! Your skills are improving rapidly. Keep up the excellent work and aim for even higher scores!",
                "image": "assets/images/milestone_1.jpeg",
                "nextText": "Press any key to continue..."
            },
            "dev_milestone_2": {
                "title": "Score Milestone!",
                "text": "Amazing! You've reached 3000 points! You're truly mastering the art of brick breaking. The high score table awaits your name!",
                "image": "assets/images/milestone_2.jpeg",
                "nextText": "Press any key to continue..."
            },
            "ending_win": {
                "title": "Victory!",
                "text": "Congratulations, Space Pilot! You have successfully completed all levels and become the ultimate Arkanoid champion! Your precision, timing, and determination have paid off. The galaxy salutes your achievement!",
                "image": "assets/images/ending_win.jpeg",
                "nextText": "Press any key to return to main menu..."
            },
            "ending_lose": {
                "title": "Game Over",
                "text": "Your mission has ended, but don't give up! Every great pilot learns from their mistakes. The bricks will be waiting for you when you're ready to try again. Practice makes perfect!",
                "image": "assets/images/game_over.jpeg",
                "nextText": "Press any key to return to main menu..."
            }
        };
        
        this.loadCutscenes();
    }
    
    /**
     * Load cutscenes from JSON file or use fallback
     */
    async loadCutscenes() {
        try {
            const response = await fetch('assets/story/cutscenes.json');
            if (response.ok) {
                this.cutscenes = await response.json();
            } else {
                console.warn('Could not load cutscenes.json, using fallback');
                this.cutscenes = this.fallbackCutscenes;
            }
        } catch (error) {
            console.warn('Error loading cutscenes.json:', error, 'Using fallback');
            this.cutscenes = this.fallbackCutscenes;
        }
    }
    
    /**
     * Set references to game and UI objects
     * @param {Object} game - Game object with pause() and resume() methods
     * @param {Object} ui - UI object with showCutscene() method
     */
    setReferences(game, ui) {
        this.game = game;
        this.ui = ui;
    }
    
    /**
     * Play a cutscene by ID
     * @param {string} id - The cutscene ID to play
     * @returns {Promise} - Resolves when cutscene is finished
     */
    async play(id) {
        if (this.isPlaying) {
            return;
        }
        
        if (!this.cutscenes || !this.cutscenes[id]) {
            return;
        }
        
        this.isPlaying = true;
        this.currentCutscene = this.cutscenes[id];
        
        // Pause the game
        if (this.game && typeof this.game.pause === 'function') {
            this.game.pause();
        }
        
        // Show the cutscene and wait for user input
        return new Promise((resolve) => {
            if (this.ui && typeof this.ui.showCutscene === 'function') {
                this.ui.showCutscene(this.currentCutscene, () => {
                    this.finish();
                    resolve();
                });
            } else {
                this.finish();
                resolve();
            }
        });
    }
    
    /**
     * Finish the current cutscene and resume the game
     */
    finish() {
        if (!this.isPlaying) {
            return;
        }
        
        this.isPlaying = false;
        this.currentCutscene = null;
        
        // Hide cutscene UI
        if (this.ui && typeof this.ui.hideCutscene === 'function') {
            this.ui.hideCutscene();
        }
        
        // Resume the game
        if (this.game && typeof this.game.resume === 'function') {
            this.game.resume();
        }
    }
    
    /**
     * Check if a cutscene is currently playing
     * @returns {boolean}
     */
    isCutscenePlaying() {
        return this.isPlaying;
    }
    
    /**
     * Get the current cutscene data
     * @returns {Object|null}
     */
    getCurrentCutscene() {
        return this.currentCutscene;
    }
    
    /**
     * Check if a cutscene exists
     * @param {string} id - The cutscene ID to check
     * @returns {boolean}
     */
    hasCutscene(id) {
        return this.cutscenes && this.cutscenes[id] !== undefined;
    }
}
