import { useState, useEffect, useRef, useCallback } from 'react'
import './index.css'

// Interfaces
interface Point {
  x: number;
  y: number;
}



// Constants
const GRID_SIZE = 20;
const CELL_SIZE = 15;
const CANVAS_SIZE = GRID_SIZE * CELL_SIZE;
const TICK_MS = 160;

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState<number>(0);
  const [isStarted, setIsStarted] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [uptime, setUptime] = useState<string>('0:00:00');
  
  const snakeRef = useRef<Point[]>([{ x: 10, y: 10 }]);
  const dirRef = useRef<Point>({ x: 1, y: 0 });
  const nextDirRef = useRef<Point>({ x: 1, y: 0 });
  const foodRef = useRef<Point>({ x: 15, y: 10 });
  const startTimeRef = useRef<number>(Date.now());

  const spawnFood = useCallback(() => {
    let newFood: Point;
    const snake = snakeRef.current;
    do {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
    } while (snake.some(s => s.x === newFood.x && s.y === newFood.y));
    foodRef.current = newFood;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear
    ctx.fillStyle = '#0D0D0D';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Grid (Subtle)
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL_SIZE, 0); ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL_SIZE); ctx.lineTo(CANVAS_SIZE, i * CELL_SIZE); ctx.stroke();
    }

    // Food
    const food = foodRef.current;
    ctx.fillStyle = '#ff4444';
    ctx.shadowColor = '#ff4444';
    ctx.shadowBlur = 8;
    ctx.fillRect(food.x * CELL_SIZE + 1, food.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    ctx.shadowBlur = 0;

    // Snake
    const snake = snakeRef.current;
    snake.forEach((seg, i) => {
      const brightness = 1 - (i / snake.length) * 0.5;
      ctx.fillStyle = `rgba(0, 255, 65, ${brightness})`;
      if (i === 0) {
        ctx.shadowColor = '#00FF41';
        ctx.shadowBlur = 6;
      }
      ctx.fillRect(seg.x * CELL_SIZE + 1, seg.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      ctx.shadowBlur = 0;
    });
  }, []);

  const tick = useCallback(() => {
    if (!isStarted || isGameOver) return;

    dirRef.current = nextDirRef.current;
    const snake = [...snakeRef.current];
    const direction = dirRef.current;
    const head: Point = {
      x: (snake[0].x + direction.x + GRID_SIZE) % GRID_SIZE,
      y: (snake[0].y + direction.y + GRID_SIZE) % GRID_SIZE
    };

    // Collision Check
    if (snake.length > 3 && snake.some(s => s.x === head.x && s.y === head.y)) {
      setIsGameOver(true);
      return;
    }

    snake.unshift(head);

    // Food Check
    const food = foodRef.current;
    if (head.x === food.x && head.y === food.y) {
      setScore(s => s + 10);
      spawnFood();
    } else {
      snake.pop();
    }

    snakeRef.current = snake;
    draw();
  }, [isStarted, isGameOver, spawnFood, draw]);

  const startGame = () => {
    snakeRef.current = [{ x: 10, y: 10 }];
    dirRef.current = { x: 1, y: 0 };
    nextDirRef.current = { x: 1, y: 0 };
    setScore(0);
    setIsGameOver(false);
    setIsStarted(true);
    spawnFood();
  };

  // Inputs
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if(isStarted) setIsStarted(false);
        return;
      }

      const key = e.key.toLowerCase();
      const direction = dirRef.current;

      if (['arrowup', 'w'].includes(key)) {
        if (direction.y !== 1) nextDirRef.current = { x: 0, y: -1 };
      } else if (['arrowdown', 's'].includes(key)) {
        if (direction.y !== -1) nextDirRef.current = { x: 0, y: 1 };
      } else if (['arrowleft', 'a'].includes(key)) {
        if (direction.x !== 1) nextDirRef.current = { x: -1, y: 0 };
      } else if (['arrowright', 'd'].includes(key)) {
        if (direction.x !== -1) nextDirRef.current = { x: 1, y: 0 };
      }

      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key)) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isStarted]);

  // Touch Swipe
  const touchStartRef = useRef<Point | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) nextDirRef.current = { x: 1, y: 0 };
        else nextDirRef.current = { x: -1, y: 0 };
      } else {
        if (dy > 0) nextDirRef.current = { x: 0, y: 1 };
        else nextDirRef.current = { x: 0, y: -1 };
      }
    }
  };

  // Game Loop
  useEffect(() => {
    if (isStarted && !isGameOver) {
      const interval = setInterval(tick, TICK_MS);
      return () => clearInterval(interval);
    }
  }, [isStarted, isGameOver, tick]);

  // Uptime
  useEffect(() => {
    const interval = setInterval(() => {
      const totalSeconds = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const h = Math.floor(totalSeconds / 3600);
      const m = Math.floor((totalSeconds % 3600) / 60);
      const s = totalSeconds % 60;
      setUptime(`${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Sync Draw
  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="terminal-container">
      <header className="terminal-header">
        <div className="window-controls">
          <span className="control close"></span>
          <span className="control minimize"></span>
          <span className="control maximize"></span>
        </div>
        <div className="terminal-title">guest@portfolio: ~/games/snake</div>
        <div className="header-spacer"></div>
      </header>

      <main className="game-viewPort">
        <div className="game-ui">
          <div className="stats">
            <span className="label">SCORE:</span>
            <span className="value">{score.toString().padStart(3, '0')}</span>
          </div>
          <div className="exit-hint">[ESC] Exit</div>
        </div>

        <div className="canvas-wrapper">
          <canvas 
            id="gameCanvas"
            ref={canvasRef} 
            width={CANVAS_SIZE} 
            height={CANVAS_SIZE}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          />
          
          <div className={`overlay ${!isStarted || isGameOver ? 'active' : ''}`}>
            <div className="overlay-content">
              {!isStarted && !isGameOver && (
                <div>
                  <h2 className="glow-text">TERMINAL_SNAKE v1.0</h2>
                  <p className="text-muted">Classic grid-based navigation simulation</p>
                  <button onClick={startGame} className="btn-primary">INITIATE GAME</button>
                </div>
              )}
              {isGameOver && (
                <div>
                  <h2 className="error-text">SYSTEM FAILURE</h2>
                  <p className="text-muted">Final Score: <span className="glow-text">{score}</span></p>
                  <button onClick={startGame} className="btn-primary">REBOOT SYSTEM</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="controls-hint desktop-only">
          <span className="key">↑</span> <span className="key">←</span> <span className="key">↓</span> <span className="key">→</span> or <span className="key">W</span> <span className="key">A</span> <span className="key">S</span> <span className="key">D</span> to navigate
        </div>
        <div className="controls-hint mobile-only">
          Swipe to navigate · Walls wrap around
        </div>
      </main>

      <footer className="terminal-footer">
        <div className="status-left">Connected: 127.0.0.1</div>
        <div className="status-right">UPTIME: <span>{uptime}</span></div>
      </footer>

      {/* Mobile D-Pad */}
      <div className="mobile-controls mobile-only">
        <div className="dpad">
          <button onClick={() => nextDirRef.current = { x: 0, y: -1 }} className="dpad-btn up">▲</button>
          <button onClick={() => nextDirRef.current = { x: -1, y: 0 }} className="dpad-btn left">◀</button>
          <button onClick={() => nextDirRef.current = { x: 0, y: 1 }} className="dpad-btn down">▼</button>
          <button onClick={() => nextDirRef.current = { x: 1, y: 0 }} className="dpad-btn right">▶</button>
        </div>
      </div>
    </div>
  )
}

export default App
