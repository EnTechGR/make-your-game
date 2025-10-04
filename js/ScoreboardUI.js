// js/ScoreboardUI.js

/**
 * Encapsulates all logic related to displaying and interacting
 * with the scoreboard and API after a game ends.
 */

// Global state variables needed for scoreboard
let currentPage = 1;

// DOM references (will be passed in during initialization)
let apiService; 
let playerName; 
let scoreboardTableBody;
let scoreboardPagination;
let scoreboardMessage;

/**
 * Helper for rank suffix (1st, 2nd, 3rd, 4th, etc.)
 */
function getRankSuffix(rank) {
    if (rank > 3 && rank < 21) return 'th'; 
    switch (rank % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
    }
}


// --- Exported Functions ---

/**
 * Initializes the ScoreboardUI module with necessary dependencies and DOM elements.
 */
function initScoreboardUI(service, playerRef, tableBody, pagination, message) {
    apiService = service;
    playerName = playerRef; // Note: playerRef is mutable (let playerName) in main.js
    scoreboardTableBody = tableBody;
    scoreboardPagination = pagination;
    scoreboardMessage = message;
    
    // Make the changeScoreboardPage function globally accessible for HTML onclicks
    window.changeScoreboardPage = changeScoreboardPage;
}


/**
 * Changes the scoreboard page and reloads the display.
 * @param {number} direction - 1 for next page, -1 for previous page.
 */
function changeScoreboardPage(direction) {
    currentPage += direction;
    // We pass null for rank/percent because we only care about pagination.
    // NOTE: showScoreboard must be exposed globally or main.js must pass a reference
    // Since we rely on global/window functions for flow, we'll keep showScoreboard defined here.
    showScoreboard(null, null, currentPage);
}

/**
 * Fetches and displays a page of the scoreboard.
 * @param {number} playerRank - The rank of the score just submitted (if called post-game).
 * @param {string} playerPercent - The percentile message (e.g., "6.0").
 * @param {number} page - The page number to fetch.
 */
async function showScoreboard(playerRank, playerPercent, page) {
    // Requires main.js function: showScreen('scoreboardScreen');
    window.showScreen('scoreboardScreen'); 
    
    try {
        const data = await apiService.getScores(page);
        
        // --- 1. Display Personal Message ---
        const player = playerName || 'Player';
        if (playerRank !== null) {
            scoreboardMessage.innerHTML = `
                Congrats ${player}! 
                You are in the **top ${playerPercent}%**, 
                on the **${playerRank}${getRankSuffix(playerRank)}** position.
            `;
        } else {
             // Display only page status if not a post-game submission view
             scoreboardMessage.innerHTML = `Viewing page ${data.currentPage} of ${data.totalPages}`;
        }

        // --- 2. Render Score Table ---
        scoreboardTableBody.innerHTML = ''; // Clear previous entries
        data.scores.forEach(entry => {
            const row = scoreboardTableBody.insertRow();
            row.innerHTML = `
                <td>${entry.rank}${getRankSuffix(entry.rank)}</td>
                <td>${entry.name}</td>
                <td>${entry.score}</td>
                <td>${entry.time}</td>
            `;
            // Highlight the current player's score (only if we have the rank/name from submission)
            if (playerRank !== null && entry.name === playerName && entry.rank === playerRank) {
                row.style.fontWeight = 'bold';
                row.style.backgroundColor = 'rgba(76, 175, 80, 0.3)'; // Highlight color
            }
        });

        // --- 3. Render Pagination Controls ---
        scoreboardPagination.innerHTML = `
            <button onclick="changeScoreboardPage(-1)" ${data.currentPage <= 1 ? 'disabled' : ''}>&lt;-</button>
            Page ${data.currentPage}/${data.totalPages}
            <button onclick="changeScoreboardPage(1)" ${data.currentPage >= data.totalPages ? 'disabled' : ''}>-&gt;</button>
        `;

    } catch (error) {
        console.error("Failed to fetch scoreboard:", error);
        scoreboardTableBody.innerHTML = `<tr><td colspan="4">Error loading scores: ${error.message}</td></tr>`;
        scoreboardMessage.textContent = "Could not connect to the Scoreboard API.";
    }
}


/**
 * Handles the logic for displaying the name entry modal and waiting for input.
 * @returns {Promise<string>} A promise that resolves with the player's name.
 */
function requestPlayerName() {
    console.log("🟢 requestPlayerName triggered — showing modal");
    return new Promise(resolve => {
        const modal = document.getElementById('nameEntryModal');
        const input = document.getElementById('playerNameInput');
        const submitBtn = document.getElementById('submitScoreBtn');
        const cancelBtn = document.getElementById('cancelScoreBtn');
        const closeBtn = document.getElementById('closeNameModal');

        // Clear input field and show modal
        input.value = '';
        modal.classList.add('visible'); // ✅ show modal
        modal.style.opacity = 1;
        modal.style.visibility = 'visible';
        input.focus();

        const handleSubmit = () => {
            let name = input.value.trim().substring(0, 15);
            if (name === "") {
                name = "Anonymous";
            }
            cleanup();
            resolve(name);
        };

        const handleCancel = () => {
            cleanup();
            resolve("Anonymous");
        };
        
        const cleanup = () => {
            modal.style.opacity = 0;
            modal.style.visibility = 'hidden';
            modal.classList.remove('visible'); // ✅ hide modal on cleanup

            submitBtn.removeEventListener('click', handleSubmit);
            cancelBtn.removeEventListener('click', handleCancel);
            closeBtn.removeEventListener('click', handleCancel);
            input.removeEventListener('keyup', handleKeyup);
        };
        
        const handleKeyup = (event) => {
            if (event.key === 'Enter') handleSubmit();
            if (event.key === 'Escape') handleCancel();
        };

        submitBtn.addEventListener('click', handleSubmit);
        cancelBtn.addEventListener('click', handleCancel);
        closeBtn.addEventListener('click', handleCancel);
        input.addEventListener('keyup', handleKeyup);
    });
}

/**
 * Converts time in milliseconds to the MM:SS string format.
 * Includes a check for invalid input to prevent NaN errors.
 * * @param {number} ms - Time in milliseconds.
 * @returns {string} Formatted time string (e.g., "01:30").
 */
function formatTimeForSubmission(ms) {
    // 🚨 CRITICAL FIX: Check if ms is a valid, non-negative number
    if (typeof ms !== 'number' || ms < 0 || isNaN(ms)) {
        // Return a default, valid time string
        return "00:00"; 
    }
    
    // 1. Convert milliseconds to total seconds
    const totalSeconds = Math.round(ms / 1000); 

    // 2. Calculate minutes and remaining seconds
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    // 3. Format with leading zeros
    const formattedMinutes = String(minutes).padStart(2, '0');
    const formattedSeconds = String(seconds).padStart(2, '0');

    return `${formattedMinutes}:${formattedSeconds}`;
}


/**
 * Central function to handle game end (win or lose).
 * This manages score submission and displaying the final scoreboard.
 * @param {boolean} didWin - True if the player won all levels.
 * @param {object} scoreManager - Reference to the main ScoreManager object.
 * @param {object} gameState - Reference to the main GameState object.
 * @param {Function} returnToHomeCallback - Callback to return to home screen.
 */
async function endGameLogic(didWin, scoreManager, gameState, returnToHomeCallback) {
    console.log("✅ endGameLogic called. didWin =", didWin);
    
    // 1. CAPTURE FINAL DATA FIRST
    const finalScore = scoreManager.getFinalScore();
    
    // 🚨 CRITICAL FIX: Ensure this returns the TOTAL cumulative milliseconds.
    const totalGameTimeMs = scoreManager.getTimeForSubmission(); 
    
    // 2. NEW FIX: Format the total time into the "MM:SS" string required by the Go API.
    const finalTime = formatTimeForSubmission(totalGameTimeMs); 
    
    // 3. NOW STOP THE TIMER
    scoreManager.stopTimeUpdate(); 
    gameState.setState("postGame");
    
    // 3. Request player's name using the new modal
    // Await the result of the modal interaction
    let name = await requestPlayerName();
    
    // Update the global reference used by the scoreboard UI
    playerName = name;

    // 4. Submit score and then show scoreboard
    apiService.submitScore(playerName, finalScore, finalTime)
        .then(response => {
            // response contains { rank, topPercent }
            currentPage = 1; 
            return showScoreboard(response.rank, response.topPercent, 1);
        })
        .catch(error => {
            console.error("Failed to submit score or load scoreboard:", error);
            // Fallback: Show home screen if API fails
            returnToHomeCallback();
        });
}

// Expose the core functions globally for main.js and HTML
window.ScoreboardUI = {
    init: initScoreboardUI,
    endGameLogic: endGameLogic,
    showScoreboard: showScoreboard // Expose for initial load if needed
};