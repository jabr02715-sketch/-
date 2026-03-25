import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Users, Swords, RefreshCw, Trophy, Gamepad2, Hash, Target, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

type GameType = 'tic-tac-toe' | 'snake' | 'number-guess';

export const MultiplayerGame: React.FC = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [room, setRoom] = useState<string>('');
  const [joined, setJoined] = useState(false);
  const [activeGame, setActiveGame] = useState<GameType | null>(null);
  const [playersCount, setPlayersCount] = useState(0);

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);
    newSocket.on('room-update', (roomData) => setPlayersCount(roomData.players.length));
    return () => { newSocket.disconnect(); };
  }, []);

  const handleJoin = () => {
    if (room.trim() && socket) {
      socket.emit('join-room', room);
      setJoined(true);
    }
  };

  if (!joined) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 bg-slate-900 text-white text-right" dir="rtl">
        <Gamepad2 className="w-16 h-16 text-red-500 mb-6" />
        <h2 className="text-2xl font-bold mb-2">ألعاب LAN الجماعية</h2>
        <p className="text-slate-400 text-center mb-8">ادخل اسم الغرفة للعب مع صديق على نفس الشبكة بدون إنترنت.</p>
        <div className="w-full max-w-xs space-y-4">
          <input
            type="text"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="اسم الغرفة (مثلاً: معركة)"
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 text-right"
          />
          <button
            onClick={handleJoin}
            className="w-full py-3 bg-red-600 hover:bg-red-700 rounded-xl font-bold transition-colors"
          >
            دخول الغرفة
          </button>
        </div>
      </div>
    );
  }

  if (!activeGame) {
    return (
      <div className="flex flex-col h-full bg-slate-900 text-white p-6 text-right" dir="rtl">
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-2xl font-bold">اختر لعبة</h2>
          <div className="px-3 py-1 bg-slate-800 rounded-full text-xs">الغرفة: {room}</div>
        </div>

        <div className="grid gap-4">
          {[
            { id: 'tic-tac-toe', name: 'إكس أو (Tic Tac Toe)', icon: Swords, color: 'bg-blue-600' },
            { id: 'snake', name: 'الثعبان (Snake)', icon: Target, color: 'bg-green-600' },
            { id: 'number-guess', name: 'تخمين الأرقام', icon: Hash, color: 'bg-purple-600' },
          ].map(game => (
            <button
              key={game.id}
              onClick={() => setActiveGame(game.id as GameType)}
              className="flex items-center justify-between p-6 bg-slate-800 rounded-3xl hover:bg-slate-700 transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", game.color)}>
                  <game.icon className="w-6 h-6" />
                </div>
                <span className="text-lg font-bold">{game.name}</span>
              </div>
              <ChevronLeft className="w-6 h-6 text-slate-600 group-hover:text-white transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 text-white">
      <div className="p-4 flex items-center justify-between border-b border-slate-800">
        <button onClick={() => setActiveGame(null)} className="p-2 hover:bg-slate-800 rounded-full">
          <ChevronLeft className="w-6 h-6 transform rotate-180" />
        </button>
        <span className="font-bold">{activeGame === 'tic-tac-toe' ? 'إكس أو' : activeGame === 'snake' ? 'الثعبان' : 'تخمين الأرقام'}</span>
        <div className="w-10" />
      </div>
      <div className="flex-1 overflow-hidden">
        {activeGame === 'tic-tac-toe' && <TicTacToe socket={socket} room={room} playersCount={playersCount} />}
        {activeGame === 'snake' && <SnakeGame />}
        {activeGame === 'number-guess' && <NumberGuess />}
      </div>
    </div>
  );
};

// --- Game Components ---

const TicTacToe: React.FC<{ socket: any, room: string, playersCount: number }> = ({ socket, room, playersCount }) => {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [isXNext, setIsXNext] = useState(true);
  const [playerSymbol, setPlayerSymbol] = useState<'X' | 'O' | null>(null);

  useEffect(() => {
    if (!socket) return;
    socket.on('opponent-move', (index: number) => {
      setBoard(prev => {
        const newBoard = [...prev];
        newBoard[index] = isXNext ? 'X' : 'O';
        return newBoard;
      });
      setIsXNext(prev => !prev);
    });
    return () => { socket.off('opponent-move'); };
  }, [socket, isXNext]);

  const handleClick = (index: number) => {
    if (board[index] || calculateWinner(board) || playersCount < 2) return;
    const currentTurnSymbol = isXNext ? 'X' : 'O';
    if (!playerSymbol) {
      const symbol = playersCount === 1 ? 'X' : 'O';
      setPlayerSymbol(symbol);
    }
    // Simple logic for symbol assignment if not already set
    const mySymbol = playersCount === 1 ? 'X' : 'O';
    if (currentTurnSymbol !== mySymbol) return;

    const newBoard = [...board];
    newBoard[index] = mySymbol;
    setBoard(newBoard);
    setIsXNext(!isXNext);
    socket?.emit('game-move', { roomId: room, move: index });
  };

  const winner = calculateWinner(board);
  return (
    <div className="flex flex-col items-center p-6">
      <div className="text-center mb-8">
        <h3 className="text-xl font-bold mb-2">{winner ? `الفائز: ${winner}` : `الدور على: ${isXNext ? 'X' : 'O'}`}</h3>
        <p className="text-xs text-slate-500">{playersCount < 2 ? 'في انتظار الخصم...' : 'اللعبة جارية'}</p>
      </div>
      <div className="grid grid-cols-3 gap-3 w-full max-w-[300px]">
        {board.map((cell, i) => (
          <button key={i} onClick={() => handleClick(i)} className="aspect-square bg-slate-800 border-2 border-slate-700 rounded-2xl text-4xl font-bold flex items-center justify-center">
            {cell}
          </button>
        ))}
      </div>
    </div>
  );
};

const SnakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let snake = [{ x: 10, y: 10 }];
    let food = { x: 15, y: 15 };
    let dx = 0;
    let dy = 0;
    const gridSize = 20;
    const tileCount = 20;

    const draw = () => {
      if (gameOver) return;
      
      // Move snake
      const head = { x: snake[0].x + dx, y: snake[0].y + dy };
      
      // Wall collision
      if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        setGameOver(true);
        return;
      }

      snake.unshift(head);

      // Food collision
      if (head.x === food.x && head.y === food.y) {
        setScore(s => s + 1);
        food = { x: Math.floor(Math.random() * tileCount), y: Math.floor(Math.random() * tileCount) };
      } else {
        snake.pop();
      }

      // Clear canvas
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw food
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(food.x * gridSize, food.y * gridSize, gridSize - 2, gridSize - 2);

      // Draw snake
      ctx.fillStyle = '#22c55e';
      snake.forEach(part => {
        ctx.fillRect(part.x * gridSize, part.y * gridSize, gridSize - 2, gridSize - 2);
      });
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' && dy === 0) { dx = 0; dy = -1; }
      if (e.key === 'ArrowDown' && dy === 0) { dx = 0; dy = 1; }
      if (e.key === 'ArrowLeft' && dx === 0) { dx = -1; dy = 0; }
      if (e.key === 'ArrowRight' && dx === 0) { dx = 1; dy = 0; }
    };

    window.addEventListener('keydown', handleKey);
    const interval = setInterval(draw, 150);
    return () => {
      window.removeEventListener('keydown', handleKey);
      clearInterval(interval);
    };
  }, [gameOver]);

  return (
    <div className="flex flex-col items-center p-6">
      <div className="mb-4 text-xl font-bold">النقاط: {score}</div>
      <canvas ref={canvasRef} width={400} height={400} className="bg-slate-800 rounded-xl border-4 border-slate-700" />
      {gameOver && <button onClick={() => window.location.reload()} className="mt-6 px-6 py-2 bg-red-600 rounded-full">إعادة المحاولة</button>}
      <div className="mt-6 grid grid-cols-3 gap-2">
        <div /> <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowUp'}))} className="p-4 bg-slate-800 rounded-xl">↑</button> <div />
        <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft'}))} className="p-4 bg-slate-800 rounded-xl">←</button>
        <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown'}))} className="p-4 bg-slate-800 rounded-xl">↓</button>
        <button onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight'}))} className="p-4 bg-slate-800 rounded-xl">→</button>
      </div>
    </div>
  );
};

const NumberGuess: React.FC = () => {
  const [target] = useState(() => Math.floor(Math.random() * 100) + 1);
  const [guess, setGuess] = useState('');
  const [message, setMessage] = useState('خمن رقماً بين 1 و 100');
  const [attempts, setAttempts] = useState(0);

  const handleGuess = () => {
    const num = parseInt(guess);
    if (isNaN(num)) return;
    setAttempts(a => a + 1);
    if (num === target) setMessage(`مبروك! خمنت الرقم في ${attempts + 1} محاولات`);
    else if (num < target) setMessage('الرقم أكبر من ذلك!');
    else setMessage('الرقم أصغر من ذلك!');
    setGuess('');
  };

  return (
    <div className="flex flex-col items-center p-10 text-center space-y-6">
      <Hash className="w-16 h-16 text-purple-500" />
      <h3 className="text-2xl font-bold">{message}</h3>
      <input
        type="number"
        value={guess}
        onChange={(e) => setGuess(e.target.value)}
        className="w-full max-w-xs px-6 py-4 bg-slate-800 border-2 border-slate-700 rounded-2xl text-center text-2xl"
      />
      <button onClick={handleGuess} className="w-full max-w-xs py-4 bg-purple-600 rounded-2xl font-bold text-xl">تخمين</button>
    </div>
  );
};

function calculateWinner(squares: (string | null)[]) {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) return squares[a];
  }
  return null;
}

