import { useState, useEffect, useCallback, useRef } from 'react';
import { Button, Typography } from 'antd';
import { RedoOutlined, TrophyOutlined, ClockCircleOutlined, SoundOutlined, AudioMutedOutlined } from '@ant-design/icons';
import './MatchGame.css';
import { createSFX } from './sfx';

const { Title } = Typography;

// 游戏配置
const GRID_SIZE = 8;
const COLORS = ['🍎', '🍊', '🍋', '🍇', '🍓', '🍒', '🥝'];
const MATCH_COUNT = 3;

const MatchGame = ({ embedded = false }) => {
  const [board, setBoard] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [draggedCell, setDraggedCell] = useState(null);
  const [matchingCells, setMatchingCells] = useState([]);
  const touchStartPos = useRef(null);
  const mouseStartPos = useRef(null);
  // 交换动效：记录每个 cell 的位移
  const [translateMap, setTranslateMap] = useState({}); // { [id]: {dx, dy} }
  const [isSwapping, setIsSwapping] = useState(false);
  const cellRefs = useRef({});
  // 音效
  const [soundOn, setSoundOn] = useState(true);
  const sfxRef = useRef(null);
  useEffect(() => {
    sfxRef.current = createSFX();
  }, []);
  const play = useCallback((name) => {
    if (soundOn && sfxRef.current) sfxRef.current.play(name);
  }, [soundOn]);

  // 初始化棋盘
  const initBoard = useCallback(() => {
    const newBoard = [];
    for (let i = 0; i < GRID_SIZE; i++) {
      const row = [];
      for (let j = 0; j < GRID_SIZE; j++) {
        row.push({
          id: `${i}-${j}`,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          row: i,
          col: j,
          matched: false,
        });
      }
      newBoard.push(row);
    }
    return newBoard;
  }, []);

  // 检查是否有匹配
  const checkMatches = useCallback((currentBoard) => {
    const matches = [];
    
    // 检查横向匹配
    for (let i = 0; i < GRID_SIZE; i++) {
      for (let j = 0; j < GRID_SIZE - MATCH_COUNT + 1; j++) {
        const color = currentBoard[i][j].color;
        let count = 1;
        const matchCells = [{ row: i, col: j }];
        
        for (let k = j + 1; k < GRID_SIZE; k++) {
          if (currentBoard[i][k].color === color) {
            count++;
            matchCells.push({ row: i, col: k });
          } else {
            break;
          }
        }
        
        if (count >= MATCH_COUNT) {
          matches.push(...matchCells);
        }
      }
    }
    
    // 检查纵向匹配
    for (let j = 0; j < GRID_SIZE; j++) {
      for (let i = 0; i < GRID_SIZE - MATCH_COUNT + 1; i++) {
        const color = currentBoard[i][j].color;
        let count = 1;
        const matchCells = [{ row: i, col: j }];
        
        for (let k = i + 1; k < GRID_SIZE; k++) {
          if (currentBoard[k][j].color === color) {
            count++;
            matchCells.push({ row: k, col: j });
          } else {
            break;
          }
        }
        
        if (count >= MATCH_COUNT) {
          matches.push(...matchCells);
        }
      }
    }
    
    return matches;
  }, []);

  // 判断是否还存在“可通过一次交换产生消除”的移动
  const hasPossibleMove = useCallback((currentBoard) => {
    const rows = currentBoard.length;
    const cols = currentBoard[0]?.length || 0;
    const trySwapAndCheck = (r1, c1, r2, c2) => {
      const b = currentBoard.map(row => row.map(cell => ({ ...cell })));
      const t = { ...b[r1][c1] };
      b[r1][c1] = { ...b[r2][c2], row: r1, col: c1, id: `${r1}-${c1}` };
      b[r2][c2] = { ...t, row: r2, col: c2, id: `${r2}-${c2}` };
      return checkMatches(b).length > 0;
    };
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        if (j + 1 < cols && trySwapAndCheck(i, j, i, j + 1)) return true; // 右侧
        if (i + 1 < rows && trySwapAndCheck(i, j, i + 1, j)) return true; // 下侧
      }
    }
    return false;
  }, [checkMatches]);

  // 打乱棋盘：保持颜色分布，避免初始化即有匹配，且保证至少存在一个可移动
  const reshuffleBoard = useCallback((currentBoard) => {
    const rows = currentBoard.length;
    const cols = currentBoard[0]?.length || 0;
    const colorsPool = [];
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        colorsPool.push(currentBoard[i][j].color);
      }
    }
    const shuffle = (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const k = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[k]] = [arr[k], arr[i]];
      }
      return arr;
    };

    let attempts = 0;
    while (attempts < 100) {
      attempts++;
      const pool = shuffle([...colorsPool]);
      const nb = [];
      let idx = 0;
      for (let i = 0; i < rows; i++) {
        const row = [];
        for (let j = 0; j < cols; j++) {
          row.push({
            id: `${i}-${j}`,
            color: pool[idx++],
            row: i,
            col: j,
            matched: false,
          });
        }
        nb.push(row);
      }
      if (checkMatches(nb).length === 0 && hasPossibleMove(nb)) return nb;
    }

    // 兜底：重建直至满足条件
    let nb = initBoard();
    let safe = 0;
    while ((checkMatches(nb).length !== 0 || !hasPossibleMove(nb)) && safe < 100) {
      nb = initBoard();
      safe++;
    }
    return nb;
  }, [checkMatches, hasPossibleMove, initBoard]);

  // 标记匹配的方块
  const markMatches = useCallback((currentBoard, matches) => {
    if (matches.length === 0) return currentBoard;
    
    const newBoard = currentBoard.map(row => row.map(cell => ({ ...cell })));
    const matchedCells = [];
    matches.forEach(({ row, col }) => {
      newBoard[row][col].matched = true;
      matchedCells.push(`${row}-${col}`);
    });
    
    // 设置匹配动画
    setMatchingCells(matchedCells);
    setTimeout(() => setMatchingCells([]), 500);
    
    return newBoard;
  }, []);

  // 移除匹配的方块并下落
  const removeAndDrop = useCallback((currentBoard) => {
    const newBoard = currentBoard.map(row => row.map(cell => ({ ...cell, appearing: false })));
    
    // 从下往上处理每一列
    for (let col = 0; col < GRID_SIZE; col++) {
      let emptyRow = GRID_SIZE - 1;
      
      // 从下往上扫描
      for (let row = GRID_SIZE - 1; row >= 0; row--) {
        if (!newBoard[row][col].matched) {
          if (row !== emptyRow) {
            newBoard[emptyRow][col] = {
              ...newBoard[row][col],
              row: emptyRow,
              id: `${emptyRow}-${col}`,
            };
          }
          emptyRow--;
        }
      }
      
      // 填充顶部空位
      for (let row = emptyRow; row >= 0; row--) {
        newBoard[row][col] = {
          id: `${row}-${col}`,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          row: row,
          col: col,
          matched: false,
          appearing: true, // 新生成元素标记
        };
      }
    }
    
    return newBoard;
  }, []);

  // 处理匹配
  const processMatches = useCallback((currentBoard) => {
    const matches = checkMatches(currentBoard);
    
    if (matches.length > 0) {
      setIsAnimating(true);
      play('match');
      const markedBoard = markMatches(currentBoard, matches);
      setBoard(markedBoard);
      setScore(prev => prev + matches.length * 10);
      
      setTimeout(() => {
        const droppedBoard = removeAndDrop(markedBoard);
        setBoard(droppedBoard);
        play('drop');
        // 清除出现动画标记
        setTimeout(() => {
          setBoard(prev => prev.map(r => r.map(c => ({ ...c, appearing: false }))));
          setIsAnimating(false);
        }, 180);
        
        // 递归检查新的匹配
        setTimeout(() => processMatches(droppedBoard), 280);
      }, 300);
      
      return true;
    }
    
    return false;
  }, [checkMatches, markMatches, removeAndDrop, play]);

  // 交换两个方块
  const swapCells = useCallback((cell1, cell2) => {
    const newBoard = board.map(row => row.map(cell => ({ ...cell })));
    const temp = { ...newBoard[cell1.row][cell1.col] };
    
    newBoard[cell1.row][cell1.col] = {
      ...newBoard[cell2.row][cell2.col],
      row: cell1.row,
      col: cell1.col,
      id: `${cell1.row}-${cell1.col}`,
    };
    
    newBoard[cell2.row][cell2.col] = {
      ...temp,
      row: cell2.row,
      col: cell2.col,
      id: `${cell2.row}-${cell2.col}`,
    };
    
    return newBoard;
  }, [board]);

  // 执行交换逻辑（带动效 + 不可消除时复原）
  const performSwap = useCallback((cell1, cell2) => {
    if (isAnimating || isSwapping) return;
    setIsSwapping(true);
    play('swap');
    // 计算位移（FLIP）
    const el1 = cellRefs.current[cell1.id];
    const el2 = cellRefs.current[cell2.id];
    if (!el1 || !el2) {
      setIsSwapping(false);
      return;
    }
    const r1 = el1.getBoundingClientRect();
    const r2 = el2.getBoundingClientRect();
    const dx = r2.left - r1.left;
    const dy = r2.top - r1.top;
    // 第一阶段：视觉交换
    setTranslateMap({
      [cell1.id]: { dx, dy },
      [cell2.id]: { dx: -dx, dy: -dy },
    });
    // 等待动画结束
    setTimeout(() => {
      const swappedBoard = swapCells(cell1, cell2);
      // 仅用于判断是否会产生消除
      const hasInitialMatches = checkMatches(swappedBoard).length > 0;
      if (hasInitialMatches) {
        setMoves(prev => prev + 1);
        // 第二阶段：更新布局到交换后的状态
        setBoard(swappedBoard);
        // 第三阶段：清除transform，让元素过渡到新布局
        requestAnimationFrame(() => {
          setTranslateMap({});
        });
        // 继续消除流程
        setTimeout(() => {
          processMatches(swappedBoard);
          setIsSwapping(false);
        }, 50);
      } else {
        // 第二阶段：复原动画（不改变board） -> 从偏移回到0
        play('swapBack');
        setTranslateMap({
          [cell1.id]: { dx: 0, dy: 0 },
          [cell2.id]: { dx: 0, dy: 0 },
        });
        // 动画结束后清理状态
        setTimeout(() => {
          setTranslateMap({});
          setIsSwapping(false);
        }, 180);
      }
    }, 180);
  }, [checkMatches, isAnimating, isSwapping, processMatches, swapCells, play]);

  // 处理方块点击
  const handleCellClick = useCallback((cell) => {
    if (isAnimating || isSwapping) return;
    
    if (!selectedCell) {
      setSelectedCell(cell);
      play('select');
    } else {
      // 检查是否相邻
      const rowDiff = Math.abs(selectedCell.row - cell.row);
      const colDiff = Math.abs(selectedCell.col - cell.col);
      
      if ((rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1)) {
        performSwap(selectedCell, cell);
      }
      
      setSelectedCell(null);
    }
  }, [selectedCell, isAnimating, isSwapping, performSwap, play]);

  // 触摸开始
  const handleTouchStart = useCallback((e, cell) => {
    if (isAnimating || isSwapping) return;
    touchStartPos.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      cell: cell
    };
    setDraggedCell(cell);
  }, [isAnimating, isSwapping]);

  // 触摸移动
  const handleTouchMove = useCallback((e) => {
    if (!touchStartPos.current || isAnimating || isSwapping) return;
  }, [isAnimating, isSwapping]);

  // 触摸结束
  const handleTouchEnd = useCallback((e) => {
    if (!touchStartPos.current || isAnimating || isSwapping) return;
    
    const touch = e.changedTouches[0];
    const deltaX = touch.clientX - touchStartPos.current.x;
    const deltaY = touch.clientY - touchStartPos.current.y;
    const threshold = 30; // 滑动阈值
    
    const cell = touchStartPos.current.cell;
    let targetCell = null;
    
    // 判断滑动方向
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      // 横向滑动
      if (Math.abs(deltaX) > threshold) {
        if (deltaX > 0 && cell.col < GRID_SIZE - 1) {
          // 向右
          targetCell = board[cell.row][cell.col + 1];
        } else if (deltaX < 0 && cell.col > 0) {
          // 向左
          targetCell = board[cell.row][cell.col - 1];
        }
      }
    } else {
      // 纵向滑动
      if (Math.abs(deltaY) > threshold) {
        if (deltaY > 0 && cell.row < GRID_SIZE - 1) {
          // 向下
          targetCell = board[cell.row + 1][cell.col];
        } else if (deltaY < 0 && cell.row > 0) {
          // 向上
          targetCell = board[cell.row - 1][cell.col];
        }
      }
    }
    
    if (targetCell) {
      performSwap(cell, targetCell);
    }
    
    touchStartPos.current = null;
    setDraggedCell(null);
  }, [board, isAnimating, isSwapping, performSwap]);

  // 鼠标拖动（PC端）
  const handleMouseUp = useCallback((e) => {
    if (!mouseStartPos.current || isAnimating || isSwapping) return;
    const deltaX = e.clientX - mouseStartPos.current.x;
    const deltaY = e.clientY - mouseStartPos.current.y;
    const threshold = 20; // 鼠标阈值略小，手感更好
    const cell = mouseStartPos.current.cell;
    let targetCell = null;

    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      if (Math.abs(deltaX) > threshold) {
        if (deltaX > 0 && cell.col < GRID_SIZE - 1) targetCell = board[cell.row][cell.col + 1];
        else if (deltaX < 0 && cell.col > 0) targetCell = board[cell.row][cell.col - 1];
      }
    } else {
      if (Math.abs(deltaY) > threshold) {
        if (deltaY > 0 && cell.row < GRID_SIZE - 1) targetCell = board[cell.row + 1][cell.col];
        else if (deltaY < 0 && cell.row > 0) targetCell = board[cell.row - 1][cell.col];
      }
    }

    if (targetCell) {
      performSwap(cell, targetCell);
    }
    mouseStartPos.current = null;
    setDraggedCell(null);
  }, [board, isAnimating, isSwapping, performSwap]);

  const handleMouseDown = useCallback((e, cell) => {
    if (isAnimating || isSwapping) return;
    // 仅左键
    if (e.button !== 0) return;
    mouseStartPos.current = { x: e.clientX, y: e.clientY, cell };
    setDraggedCell(cell);
    play('select');
    // 监听整个窗口的鼠标释放，确保在任意位置松开都能触发
    const onUp = (ev) => {
      try {
        // 复用统一的 mouseUp 处理逻辑
        handleMouseUp(ev);
      } finally {
        window.removeEventListener('mouseup', onUp);
      }
    };
    window.addEventListener('mouseup', onUp);
  }, [isAnimating, isSwapping, handleMouseUp, play]);

  // 重置游戏
  const resetGame = () => {
    const newBoard = initBoard();
    setBoard(newBoard);
    setScore(0);
    setMoves(0);
    setSelectedCell(null);
    
    // 初始化后检查并消除匹配
    setTimeout(() => processMatches(newBoard), 100);
  };

  // 初始化
  useEffect(() => {
    resetGame();
  }, []);

  // 无可消除时自动重新排列
  useEffect(() => {
    if (!board || board.length === 0) return;
    if (isAnimating || isSwapping) return;
    // 当前没有可直接消除，且也不存在可移动 -> 重排
    if (checkMatches(board).length === 0 && !hasPossibleMove(board)) {
      const nb = reshuffleBoard(board);
      setSelectedCell(null);
      setBoard(nb);
    }
  }, [board, isAnimating, isSwapping, checkMatches, hasPossibleMove, reshuffleBoard]);

  return (
    <div className={`match-game ${embedded ? 'embedded' : ''}`}>
      <div className="game-header">
        <Title level={2} className="game-title">🎮 消消乐</Title>
        <div className="stats-bar">
          <div className="stat-item">
            <TrophyOutlined className="stat-icon score" />
            <span className="stat-value">{score}</span>
          </div>
          <div className="stat-item">
            <ClockCircleOutlined className="stat-icon moves" />
            <span className="stat-value">{moves}</span>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <Button 
              type="default"
              size="middle"
              icon={soundOn ? <SoundOutlined /> : <AudioMutedOutlined />}
              onClick={() => setSoundOn(v => !v)}
              className="compact"
            >
              {soundOn ? '音效开' : '音效关'}
            </Button>
            <Button 
              type="primary"
              size="middle"
              icon={<RedoOutlined />}
              onClick={() => { play('reset'); resetGame(); }}
              className="reset-button compact"
            >
              重置
            </Button>
          </div>
        </div>
      </div>

      <div className="game-board">
        {board.map((row, rowIndex) => (
          <div key={rowIndex} className="board-row">
            {row.map((cell) => (
              <div
                key={cell.id}
                className={`cell ${cell.matched ? 'matched' : ''} ${
                  selectedCell?.id === cell.id ? 'selected' : ''
                } ${draggedCell?.id === cell.id ? 'dragging' : ''} ${
                  matchingCells.includes(cell.id) ? 'matching' : ''
                } ${translateMap[cell.id] ? 'swapping' : ''} ${cell.appearing ? 'appearing' : ''}`}
                onClick={() => handleCellClick(cell)}
                onTouchStart={(e) => handleTouchStart(e, cell)}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onMouseDown={(e) => handleMouseDown(e, cell)}
                onMouseUp={handleMouseUp}
                onDragStart={(e) => e.preventDefault()}
                ref={(el) => { if (el) cellRefs.current[cell.id] = el; }}
                style={translateMap[cell.id]
                  ? { transform: `translate3d(${translateMap[cell.id].dx}px, ${translateMap[cell.id].dy}px, 0)` }
                  : undefined}
              >
                <span className="cell-content">{cell.color}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      
      <div className="game-hint">
        💡 滑动或点击相邻方块交换位置
      </div>
    </div>
  );
};

export default MatchGame;
