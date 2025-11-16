// Game constants
const LANE_COUNT = 3;
const LANE_WIDTH = 2;
const PLAYER_SPEED = 0.1;
const OBSTACLE_SPEED = 0.15;
const SLOWDOWN_FACTOR = 0.3;
const SPAWN_DISTANCE = 20;
const BASE_TIMER = 10; // Base timer in seconds

// Game state
let gameState = {
    score: 0,
    playerLane: 1, // Center lane (0: left, 1: center, 2: right)
    isPaused: true, // Start with game paused for title screen
    gameOver: false,
    slowdownTimer: 0,
    currentSpeed: PLAYER_SPEED,
    timer: BASE_TIMER, // Current timer value
    baseTimer: BASE_TIMER, // Base timer value for next question
    wrongAnswerCount: 0, // Count of wrong answers to adjust timer
    currentQuestion: null, // Current question object
    questionAttempts: 0, // Number of attempts for current question
    maxAttempts: 3 // Maximum attempts per question
};

// Sound state
let soundEnabled = true;

// Three.js variables
let scene, camera, renderer;
let player, laneIndicator, obstacles = [];
let clock = new THREE.Clock();

// Audio context
let audioContext;
let soundEffects = {};

// Trivia questions (placeholder data)
const triviaQuestions = [
    {"q": "What is the capital of France?", "options": ["Paris", "Rome", "Madrid"], "answer": "Paris"},
    {"q": "What planet is red?", "options": ["Mars", "Venus", "Saturn"], "answer": "Mars"},
    {"q": "How many continents are there?", "options": ["5", "6", "7"], "answer": "7"},
    {"q": "What is the largest mammal?", "options": ["Elephant", "Blue Whale", "Giraffe"], "answer": "Blue Whale"},
    {"q": "Which element has the chemical symbol 'O'?", "options": ["Gold", "Oxygen", "Osmium"], "answer": "Oxygen"}
];

// DOM Elements
const uiElements = {
    scoreDisplay: document.getElementById('scoreDisplay'),
    speedDisplay: document.getElementById('speedDisplay'),
    timerDisplay: document.getElementById('timerDisplay'),
    titleScreen: document.getElementById('titleScreen'),
    startButton: document.getElementById('startButton'),
    questionPanel: document.getElementById('questionPanel'),
    questionTimerText: document.getElementById('questionTimerText'),
    questionText: document.getElementById('questionText'),
    optionsContainer: document.getElementById('optionsContainer'),
    gameOverPanel: document.getElementById('gameOverPanel'),
    gameOverReason: document.getElementById('gameOverReason'),
    finalScore: document.getElementById('finalScore'),
    restartButton: document.getElementById('restartButton'),
    muteButton: document.getElementById('muteButton')
};

// Initialize the game
function init() {
    // Initialize audio
    initAudio();
    
    // Set up Three.js scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Sky blue
    
    // Set up camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 5, 10);
    camera.lookAt(0, 0, 0);
    
    // Set up renderer
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    document.getElementById('gameContainer').appendChild(renderer.domElement);
    
    // Add lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(10, 20, 15);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    
    // Create ground
    const groundGeometry = new THREE.PlaneGeometry(100, 100);
    const groundMaterial = new THREE.MeshStandardMaterial({ 
        color: 0x2E8B57, // Green
        roughness: 0.8,
        metalness: 0.2
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    
    // Create lanes
    createLanes();
    
    // Create player
    createPlayer();
    
    // Create environment
    createEnvironment();
    
    // Add event listeners
    setupEventListeners();
    
    // Start game loop (but paused initially)
    animate();
}

// Initialize audio context and sound effects
function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Create sound effects
        soundEffects.correct = createTone(523.25, 0.2); // C5
        soundEffects.wrong = createTone(220, 0.3); // A3
        soundEffects.bonus = createTone(784, 0.15); // G5
        soundEffects.collision = createTone(330, 0.1); // E4
    } catch (e) {
        console.log("Web Audio API is not supported in this browser");
        soundEnabled = false;
    }
}

// Create a tone sound effect
function createTone(frequency, duration) {
    return function() {
        if (!soundEnabled || !audioContext) return;
        
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
        
        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);
    };
}

// Play a sound effect
function playSound(soundName) {
    if (soundEffects[soundName]) {
        soundEffects[soundName]();
    }
}

// Create lane markings
function createLanes() {
    const laneMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    
    for (let i = 0; i < LANE_COUNT - 1; i++) {
        const laneLineGeometry = new THREE.BoxGeometry(0.1, 0.1, 100);
        const laneLine = new THREE.Mesh(laneLineGeometry, laneMaterial);
        laneLine.position.x = (i + 1) * LANE_WIDTH - (LANE_COUNT * LANE_WIDTH) / 2;
        laneLine.position.y = 0.05;
        laneLine.position.z = -50;
        scene.add(laneLine);
    }
}

// Create player character
function createPlayer() {
    const playerGeometry = new THREE.BoxGeometry(0.8, 1.5, 0.8);
    const playerMaterial = new THREE.MeshStandardMaterial({ color: 0xFF4500 }); // Orange red
    player = new THREE.Mesh(playerGeometry, playerMaterial);
    player.position.y = 0.75;
    player.castShadow = true;
    updatePlayerPosition();
    scene.add(player);
    
    // Create lane indicator
    createLaneIndicator();
}

// Create a visual indicator for the current lane
function createLaneIndicator() {
    const indicatorGeometry = new THREE.RingGeometry(0.5, 1, 32);
    const indicatorMaterial = new THREE.MeshBasicMaterial({ 
        color: 0xFFFF00,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide
    });
    laneIndicator = new THREE.Mesh(indicatorGeometry, indicatorMaterial);
    laneIndicator.rotation.x = Math.PI / 2;
    laneIndicator.position.y = 0.1;
    scene.add(laneIndicator);
}

// Update player position based on current lane
function updatePlayerPosition() {
    player.position.x = (gameState.playerLane - 1) * LANE_WIDTH;
    
    // Update lane indicator position
    if (laneIndicator) {
        laneIndicator.position.x = player.position.x;
    }
}

// Move player to a specific lane
function movePlayerToLane(laneIndex) {
    if (laneIndex >= 0 && laneIndex < LANE_COUNT && !gameState.isPaused) {
        gameState.playerLane = laneIndex;
        updatePlayerPosition();
    }
}

// Spawn a new obstacle
function spawnObstacle() {
    const lane = Math.floor(Math.random() * LANE_COUNT);
    
    // Randomly select obstacle type
    const obstacleTypes = ['box', 'pyramid', 'cylinder'];
    const type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
    
    let obstacleGeometry;
    let color = 0xDC143C; // Default crimson
    
    switch(type) {
        case 'box':
            obstacleGeometry = new THREE.BoxGeometry(1.5, 1.5, 1.5);
            break;
        case 'pyramid':
            obstacleGeometry = new THREE.ConeGeometry(1, 1.5, 4);
            break;
        case 'cylinder':
            obstacleGeometry = new THREE.CylinderGeometry(0.8, 0.8, 1.5, 16);
            break;
    }
    
    // Occasionally make special "bonus" obstacles (green color)
    if (Math.random() < 0.2) {
        color = 0x32CD32; // Lime green
    }
    
    const obstacleMaterial = new THREE.MeshStandardMaterial({ color: color });
    const obstacle = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
    
    obstacle.position.x = (lane - 1) * LANE_WIDTH;
    obstacle.position.y = 0.75;
    obstacle.position.z = -SPAWN_DISTANCE;
    obstacle.castShadow = true;
    
    scene.add(obstacle);
    obstacles.push({
        mesh: obstacle,
        lane: lane,
        isBonus: color === 0x32CD32
    });
}

// Check collision between player and obstacles
function checkCollisions() {
    for (let i = 0; i < obstacles.length; i++) {
        const obstacle = obstacles[i];
        const distance = Math.abs(obstacle.mesh.position.z - player.position.z);
        
        // If obstacle is close to player
        if (distance < 1.5 && !gameState.isPaused) {
            // Check if in same lane
            if (obstacle.lane === gameState.playerLane) {
                playSound('collision');
                
                // Handle bonus obstacles differently
                if (obstacle.isBonus) {
                    // Bonus obstacle - increase score without question
                    playSound('bonus');
                    scene.remove(obstacle.mesh);
                    obstacles.splice(i, 1);
                    gameState.score += 20;
                    updateScore();
                    return;
                } else {
                    // Regular obstacle - trigger trivia question
                    showTriviaQuestion();
                    return;
                }
            }
        }
    }
}

// Show trivia question panel
function showTriviaQuestion() {
    gameState.isPaused = true;
    
    // Reset timer for this question (always start from base timer)
    gameState.timer = BASE_TIMER;
    updateTimer();
    updateQuestionTimer(); // Update the circular timer
    
    // Select random question if we don't have one yet or if we're starting a new question
    if (!gameState.currentQuestion || gameState.questionAttempts === 0) {
        gameState.currentQuestion = triviaQuestions[Math.floor(Math.random() * triviaQuestions.length)];
        gameState.questionAttempts = 0; // Reset attempts for new question
    }
    
    // Update UI
    uiElements.questionText.textContent = gameState.currentQuestion.q;
    uiElements.optionsContainer.innerHTML = '';
    
    // Create option buttons
    gameState.currentQuestion.options.forEach(option => {
        const button = document.createElement('button');
        button.className = 'optionButton';
        button.textContent = option;
        button.onclick = () => checkAnswer(option, gameState.currentQuestion.answer);
        uiElements.optionsContainer.appendChild(button);
    });
    
    // Show panel
    uiElements.questionPanel.style.display = 'block';
}

// Check if answer is correct
function checkAnswer(selectedOption, correctAnswer) {
    uiElements.questionPanel.style.display = 'none';
    
    if (selectedOption === correctAnswer) {
        // Correct answer - continue at normal speed
        playSound('correct');
        gameState.currentSpeed = PLAYER_SPEED;
        
        // Reset for next question
        gameState.currentQuestion = null;
        gameState.questionAttempts = 0;
    } else {
        // Wrong answer - apply slowdown and deduct points
        playSound('wrong');
        gameState.currentSpeed = PLAYER_SPEED * SLOWDOWN_FACTOR;
        gameState.slowdownTimer = 180; // Slowdown duration in frames
        
        // Deduct points for wrong answer
        gameState.score = Math.max(0, gameState.score - 10); // Don't go below 0
        updateScore(); // This will check if score reached zero
        
        // Increment attempts
        gameState.questionAttempts++;
        
        // If we've reached max attempts, move on to next question
        if (gameState.questionAttempts >= gameState.maxAttempts) {
            gameState.currentQuestion = null;
            gameState.questionAttempts = 0;
        }
        // Otherwise, show the same question again
        else {
            // Show the same question again
            setTimeout(() => {
                showTriviaQuestion();
            }, 500); // Small delay before showing question again
            return;
        }
    }
    
    // Immediately continue the game after answering
    gameState.isPaused = false;
}

// Apply slowdown effect
function applySlowdown() {
    if (gameState.slowdownTimer > 0) {
        gameState.slowdownTimer--;
        if (gameState.slowdownTimer === 0) {
            gameState.currentSpeed = PLAYER_SPEED;
        }
    }
}

// Update obstacles positions
function updateObstacles(delta) {
    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obstacle = obstacles[i];
        obstacle.mesh.position.z += gameState.currentSpeed * delta * 60;
        
        // Remove obstacles that have passed the player
        if (obstacle.mesh.position.z > 10) {
            scene.remove(obstacle.mesh);
            obstacles.splice(i, 1);
            gameState.score += 10;
            updateScore();
        }
    }
}

// Update score display
function updateScore() {
    uiElements.scoreDisplay.textContent = `Score: ${gameState.score}`;
    
    // Check if score has reached zero
    if (gameState.score <= 0) {
        endGame("Score reached zero!");
    }
}

// Update timer display
function updateTimer() {
    uiElements.timerDisplay.textContent = gameState.timer.toFixed(1);
    
    // Add urgency effect when time is running low
    if (gameState.timer < 3 && gameState.timer > 0) {
        uiElements.timerDisplay.classList.add('urgent');
    } else {
        uiElements.timerDisplay.classList.remove('urgent');
    }
}

// Update speed display
function updateSpeed() {
    // Calculate speed multiplier
    const speedMultiplier = gameState.currentSpeed / PLAYER_SPEED;
    uiElements.speedDisplay.textContent = `Speed: ${speedMultiplier.toFixed(1)}x`;
}

// Update circular timer in question panel
function updateQuestionTimer() {
    const progressElement = document.querySelector('.timer-progress');
    const circumference = 2 * Math.PI * 54; // 54 is the radius
    const progress = (gameState.timer / BASE_TIMER) * circumference;
    
    progressElement.style.strokeDasharray = circumference;
    progressElement.style.strokeDashoffset = circumference - progress;
    
    // Update timer text
    uiElements.questionTimerText.textContent = gameState.timer.toFixed(1);
    
    // Add urgency effect when time is running low
    if (gameState.timer < 3 && gameState.timer > 0) {
        progressElement.classList.add('urgent');
    } else {
        progressElement.classList.remove('urgent');
    }
}

// Check if player "fell off"
function checkGameOver() {
    // Player falls off if they're moving too slowly for too long
    // Simplified for MVP - we'll just end the game after some time
    if (gameState.score > 500) {
        endGame();
    }
}

// End the game
function endGame(reason = "Game Over") {
    gameState.gameOver = true;
    uiElements.gameOverReason.textContent = reason;
    uiElements.finalScore.textContent = gameState.score;
    uiElements.gameOverPanel.style.display = 'block';
}

// Restart the game
function restartGame() {
    // Reset game state
    gameState = {
        score: 0,
        playerLane: 1,
        isPaused: true, // Start with game paused for title screen
        gameOver: false,
        slowdownTimer: 0,
        currentSpeed: PLAYER_SPEED,
        timer: BASE_TIMER,
        baseTimer: BASE_TIMER, // Reset to base value
        wrongAnswerCount: 0,
        currentQuestion: null, // Reset current question
        questionAttempts: 0 // Reset question attempts
    };
    
    // Clear obstacles
    obstacles.forEach(obstacle => {
        scene.remove(obstacle.mesh);
    });
    obstacles = [];
    
    // Reset UI
    uiElements.gameOverPanel.style.display = 'none';
    uiElements.scoreDisplay.textContent = 'Score: 0';
    uiElements.speedDisplay.textContent = 'Speed: 1.0x';
    uiElements.timerDisplay.textContent = BASE_TIMER.toFixed(1);
    uiElements.timerDisplay.classList.remove('urgent');
    
    // Reset player position
    updatePlayerPosition();
    
    // Show title screen
    uiElements.titleScreen.style.display = 'block';
}

// Set up event listeners
function setupEventListeners() {
    // Start button
    uiElements.startButton.addEventListener('click', () => {
        uiElements.titleScreen.style.display = 'none';
        gameState.isPaused = false;
    });
    
    // Mute button
    uiElements.muteButton.addEventListener('click', () => {
        soundEnabled = !soundEnabled;
        uiElements.muteButton.textContent = soundEnabled ? '🔊' : '🔇';
    });
    
    // Keyboard controls
    document.addEventListener('keydown', (event) => {
        if (gameState.gameOver || gameState.isPaused) return;
        
        switch(event.key) {
            case 'ArrowLeft':
                movePlayerToLane(gameState.playerLane - 1);
                break;
            case 'ArrowRight':
                movePlayerToLane(gameState.playerLane + 1);
                break;
        }
    });
    
    // Touch/swipe controls for mobile
    let touchStartX = 0;
    document.addEventListener('touchstart', (event) => {
        touchStartX = event.touches[0].clientX;
    });
    
    document.addEventListener('touchend', (event) => {
        if (gameState.gameOver || gameState.isPaused) return;
        
        const touchEndX = event.changedTouches[0].clientX;
        const diff = touchEndX - touchStartX;
        
        // Minimum swipe distance
        if (Math.abs(diff) > 50) {
            if (diff > 0) {
                // Swipe right
                movePlayerToLane(gameState.playerLane + 1);
            } else {
                // Swipe left
                movePlayerToLane(gameState.playerLane - 1);
            }
        }
    });
    
    // Restart button
    uiElements.restartButton.addEventListener('click', restartGame);
    
    // Window resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// Main animation loop
function animate() {
    requestAnimationFrame(animate);
    
    if (!gameState.gameOver) {
        const delta = clock.getDelta();
        
        // Update timer if game is not paused and question is not active
        if (!gameState.isPaused && uiElements.questionPanel.style.display === 'none') {
            gameState.timer -= delta;
            updateTimer();
            updateQuestionTimer(); // Update the circular timer
            
            // Check if time ran out
            if (gameState.timer <= 0) {
                endGame("Time ran out!");
                return;
            }
        }
        // Update question timer if question panel is active
        else if (!gameState.isPaused && uiElements.questionPanel.style.display === 'block') {
            gameState.timer -= delta;
            updateTimer();
            updateQuestionTimer();
            
            // Check if time ran out
            if (gameState.timer <= 0) {
                endGame("Time ran out!");
                return;
            }
        }
        
        // Update speed display
        updateSpeed();
        
        // Update obstacles if not paused
        if (!gameState.isPaused) {
            updateObstacles(delta);
            
            // Apply slowdown effect
            applySlowdown();
            
            // Occasionally spawn new obstacles
            if (Math.random() < 0.02) {
                spawnObstacle();
            }
            
            // Check collisions
            checkCollisions();
            
            // Check game over condition
            checkGameOver();
        }
    }
    
    renderer.render(scene, camera);
}

// Create environment elements
function createEnvironment() {
    // Create some trees
    const treePositions = [
        { x: -5, z: -10 },
        { x: 5, z: -20 },
        { x: -7, z: -30 },
        { x: 7, z: -40 },
        { x: -3, z: -50 },
        { x: 3, z: -60 }
    ];
    
    treePositions.forEach(pos => {
        createTree(pos.x, pos.z);
    });
    
    // Create distant mountains
    createMountains();
}

// Create a tree
function createTree(x, z) {
    const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 2, 8);
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x8B4513 }); // Brown
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.set(x, 1, z);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    scene.add(trunk);
    
    const leavesGeometry = new THREE.SphereGeometry(1.5, 8, 8);
    const leavesMaterial = new THREE.MeshStandardMaterial({ color: 0x228B22 }); // Forest green
    const leaves = new THREE.Mesh(leavesGeometry, leavesMaterial);
    leaves.position.set(x, 3, z);
    leaves.castShadow = true;
    scene.add(leaves);
}

// Create distant mountains
function createMountains() {
    const mountainGroup = new THREE.Group();
    
    // Create several mountains
    for (let i = 0; i < 5; i++) {
        const mountainGeometry = new THREE.ConeGeometry(5, 10, 4);
        const mountainMaterial = new THREE.MeshStandardMaterial({ 
            color: 0x778899, // Light gray
            flatShading: true
        });
        const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);
        mountain.position.set(-20 + i * 10, 5, -100 - i * 5);
        mountain.rotation.y = Math.PI / 4;
        mountain.receiveShadow = true;
        mountainGroup.add(mountain);
    }
    
    scene.add(mountainGroup);
}

// Start the game when page loads
window.onload = init;