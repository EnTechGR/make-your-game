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
            <button onclick="returnToHome()">Return to Home</button>
        `;

    } catch (error) {
        console.error("Failed to fetch scoreboard:", error);
        scoreboardTableBody.innerHTML = `<tr><td colspan="4">Error loading scores: ${error.message}</td></tr>`;
        scoreboardMessage.textContent = "Could not connect to the Scoreboard API.";
    }
}


/**
 * Central function to handle game end (win or lose).
 * This manages score submission and displaying the final scoreboard.
 * @param {boolean} didWin - True if the player won all levels.
 * @param {object} scoreManager - Reference to the main ScoreManager object.
 * @param {object} gameState - Reference to the main GameState object.
 */
function endGameLogic(didWin, scoreManager, gameState, returnToHomeCallback) {
    // 1. CAPTURE FINAL DATA FIRST, while the timer is still "running"
    const finalScore = scoreManager.getFinalScore();
    const finalTime = scoreManager.getTimeForSubmission(); // MM:SS format
    
    // 2. NOW STOP THE TIMER
    scoreManager.stopTimeUpdate(); 
    gameState.setState("postGame");
    
    // 3. Request player's name
    playerName = window.prompt("Game Over! Please enter your name for the scoreboard:", "");
    if (!playerName || playerName.trim() === "") {
        playerName = "Anonymous";
    }
    playerName = playerName.trim().substring(0, 15);

    // 4. Submit score and then show scoreboard
    apiService.submitScore(playerName, finalScore, finalTime)
        .then(response => {
            // response contains { rank, topPercent }
            currentPage = 1; // Reset page to 1 on submission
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