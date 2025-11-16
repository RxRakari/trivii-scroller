# 3D Trivia Runner

A Three.js scroller game where players move left/right to avoid obstacles and answer trivia questions. Correct answers maintain momentum while wrong answers cause slowdown.

## Features

- **3D Environment**: Built with Three.js for an immersive experience
- **Lane-Based Movement**: Move between 3 lanes using arrow keys or swipe gestures
- **Obstacle Avoidance**: Dodge randomly generated obstacles
- **Trivia Challenges**: Answer questions when colliding with obstacles
- **Dynamic Scoring**: Earn points for avoiding obstacles and bonus points for green obstacles
- **Sound Effects**: Audio feedback for game events (toggleable)
- **Responsive Design**: Works on both desktop and mobile devices

## How to Play

1. Open `index.html` in a web browser
2. Click "Start Game"
3. Use LEFT/RIGHT arrow keys (desktop) or swipe gestures (mobile) to move between lanes
4. Avoid red obstacles - colliding with them will pause the game and present a trivia question
5. Answer correctly to maintain speed or incorrectly to experience a slowdown
6. Collect green bonus obstacles for extra points without questions
7. Try to achieve the highest score before "falling off"

## Game Mechanics

- **Player Movement**: Smooth lane transitions with visual indicator
- **Obstacle Types**: Boxes, pyramids, and cylinders in red (regular) or green (bonus)
- **Scoring System**: 
  - +10 points for each obstacle avoided
  - +20 points for collecting bonus obstacles
- **Penalty System**: Wrong answers reduce player speed temporarily
- **Progression**: Game ends after reaching a certain score threshold

## Technical Implementation

### Core Components

1. **GameLoop Controller**: Manages the update/render cycle
2. **Player Class**: Handles player position and movement
3. **LaneManager**: Manages lane positions and player transitions
4. **Obstacle System**: Spawns and manages obstacles
5. **Question Manager**: Handles trivia questions and answers
6. **UI Overlay**: Displays score, questions, and game states

### Technologies Used

- Three.js for 3D rendering
- Web Audio API for sound effects
- HTML5/CSS3 for UI elements
- JavaScript for game logic

## File Structure

```
├── index.html          # Main HTML file
├── game.js             # Game logic and Three.js implementation
├── README.md           # This file
```

## Browser Support

This game requires a modern browser with support for:
- WebGL (for Three.js)
- Web Audio API (for sound effects)
- ES6 JavaScript features

Tested on:
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Development

To run locally:
1. Serve the files using a local web server
2. Open `index.html` in a browser

Example using Python:
```bash
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

## Future Enhancements

Potential improvements for future versions:
- Multiple difficulty levels
- Category-based trivia questions
- Particle effects for collisions
- High score tracking
- Power-ups and special abilities
- More diverse obstacle types
- Improved mobile controls