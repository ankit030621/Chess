        document.addEventListener('DOMContentLoaded', () => {
            // Game state
            const gameState = {
                board: [],
                currentPlayer: 'white',
                selectedPiece: null,
                validMoves: [],
                moveHistory: [],
                capturedPieces: { white: [], black: [] },
                gameStatus: 'active',
                kingPositions: { white: [7, 4], black: [0, 4] },
                timers: { white: 600, black: 600 } // 10 minutes in seconds
            };
            
            // Unicode chess pieces
            const pieces = {
                'white': {
                    'king': '♔',
                    'queen': '♕',
                    'rook': '♖',
                    'bishop': '♗',
                    'knight': '♘',
                    'pawn': '♙'
                },
                'black': {
                    'king': '♚',
                    'queen': '♛',
                    'rook': '♜',
                    'bishop': '♝',
                    'knight': '♞',
                    'pawn': '♟'
                }
            };
            
            // Initialize the board
            function initializeBoard() {
                // Clear the board
                gameState.board = Array(8).fill().map(() => Array(8).fill(null));
                
                // Set up pawns
                for (let col = 0; col < 8; col++) {
                    gameState.board[1][col] = { type: 'pawn', color: 'black' };
                    gameState.board[6][col] = { type: 'pawn', color: 'white' };
                }
                
                // Set up other pieces
                const backRow = [
                    'rook', 'knight', 'bishop', 'queen', 
                    'king', 'bishop', 'knight', 'rook'
                ];
                
                for (let col = 0; col < 8; col++) {
                    gameState.board[0][col] = { type: backRow[col], color: 'black' };
                    gameState.board[7][col] = { type: backRow[col], color: 'white' };
                }
                
                // Reset game state
                gameState.currentPlayer = 'white';
                gameState.selectedPiece = null;
                gameState.validMoves = [];
                gameState.moveHistory = [];
                gameState.capturedPieces = { white: [], black: [] };
                gameState.gameStatus = 'active';
                gameState.kingPositions = { white: [7, 4], black: [0, 4] };
                gameState.timers = { white: 600, black: 600 };
                
                // Update UI
                updateTurnIndicator();
                document.getElementById('status-message').textContent = 'Game in progress. White to move.';
                document.getElementById('white-captured').innerHTML = '';
                document.getElementById('black-captured').innerHTML = '';
                document.getElementById('moves-list').innerHTML = '';
                renderBoard();
                updateTimers();
            }
            
            // Render the chess board
            function renderBoard() {
                const boardElement = document.getElementById('chess-board');
                boardElement.innerHTML = '';
                
                for (let row = 0; row < 8; row++) {
                    for (let col = 0; col < 8; col++) {
                        const square = document.createElement('div');
                        square.className = `square ${(row + col) % 2 === 0 ? 'white' : 'black'}`;
                        square.dataset.row = row;
                        square.dataset.col = col;
                        
                        // Highlight selected piece
                        if (gameState.selectedPiece && 
                            gameState.selectedPiece.row === row && 
                            gameState.selectedPiece.col === col) {
                            square.classList.add('selected');
                        }
                        
                        // Highlight valid moves
                        const isValidMove = gameState.validMoves.some(move => 
                            move.row === row && move.col === col
                        );
                        
                        if (isValidMove) {
                            square.classList.add('valid-move');
                            
                            // Highlight capture moves
                            if (gameState.board[row][col]) {
                                square.classList.add('capture-move');
                            }
                        }
                        
                        // Add piece to square
                        const piece = gameState.board[row][col];
                        if (piece) {
                            const pieceElement = document.createElement('div');
                            pieceElement.className = 'piece';
                            pieceElement.textContent = pieces[piece.color][piece.type];
                            pieceElement.dataset.color = piece.color;
                            pieceElement.dataset.type = piece.type;
                            square.appendChild(pieceElement);
                        }
                        
                        square.addEventListener('click', () => handleSquareClick(row, col));
                        boardElement.appendChild(square);
                    }
                }
            }
            
            // Handle square clicks
            function handleSquareClick(row, col) {
                if (gameState.gameStatus !== 'active') return;
                
                const piece = gameState.board[row][col];
                
                // If a piece is already selected
                if (gameState.selectedPiece) {
                    const isValidMove = gameState.validMoves.some(move => 
                        move.row === row && move.col === col
                    );
                    
                    // If the move is valid
                    if (isValidMove) {
                        movePiece(gameState.selectedPiece.row, gameState.selectedPiece.col, row, col);
                        return;
                    }
                    
                    // If clicking on another piece of the same color
                    if (piece && piece.color === gameState.currentPlayer) {
                        selectPiece(row, col);
                        return;
                    }
                    
                    // Deselect if clicking elsewhere
                    deselectPiece();
                    return;
                }
                
                // If no piece is selected, select this piece if it's the current player's
                if (piece && piece.color === gameState.currentPlayer) {
                    selectPiece(row, col);
                }
            }
            
            // Select a piece
            function selectPiece(row, col) {
                gameState.selectedPiece = { row, col };
                gameState.validMoves = calculateValidMoves(row, col);
                renderBoard();
            }
            
            // Deselect the current piece
            function deselectPiece() {
                gameState.selectedPiece = null;
                gameState.validMoves = [];
                renderBoard();
            }
            
            // Calculate valid moves for a piece
            function calculateValidMoves(row, col) {
                const piece = gameState.board[row][col];
                if (!piece) return [];
                
                const moves = [];
                
                // Pawn movement
                if (piece.type === 'pawn') {
                    const direction = piece.color === 'white' ? -1 : 1;
                    const startRow = piece.color === 'white' ? 6 : 1;
                    
                    // Move forward
                    if (isInBounds(row + direction, col) && 
                        !gameState.board[row + direction][col]) {
                        moves.push({ row: row + direction, col });
                        
                        // First move two squares
                        if (row === startRow && 
                            !gameState.board[row + 2 * direction][col]) {
                            moves.push({ row: row + 2 * direction, col });
                        }
                    }
                    
                    // Capture diagonally
                    const captureOffsets = [[direction, -1], [direction, 1]];
                    for (const [rOffset, cOffset] of captureOffsets) {
                        const newRow = row + rOffset;
                        const newCol = col + cOffset;
                        
                        if (isInBounds(newRow, newCol) && 
                            gameState.board[newRow][newCol] && 
                            gameState.board[newRow][newCol].color !== piece.color) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                
                // Rook movement
                if (piece.type === 'rook') {
                    const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];
                    moves.push(...calculateSlidingMoves(row, col, directions));
                }
                
                // Knight movement
                if (piece.type === 'knight') {
                    const knightMoves = [
                        [2, 1], [2, -1], [-2, 1], [-2, -1],
                        [1, 2], [1, -2], [-1, 2], [-1, -2]
                    ];
                    
                    for (const [rOffset, cOffset] of knightMoves) {
                        const newRow = row + rOffset;
                        const newCol = col + cOffset;
                        
                        if (isInBounds(newRow, newCol) && 
                            (!gameState.board[newRow][newCol] || 
                            gameState.board[newRow][newCol].color !== piece.color)) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                
                // Bishop movement
                if (piece.type === 'bishop') {
                    const directions = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
                    moves.push(...calculateSlidingMoves(row, col, directions));
                }
                
                // Queen movement
                if (piece.type === 'queen') {
                    const directions = [
                        [0, 1], [1, 0], [0, -1], [-1, 0],
                        [1, 1], [1, -1], [-1, -1], [-1, 1]
                    ];
                    moves.push(...calculateSlidingMoves(row, col, directions));
                }
                
                // King movement
                if (piece.type === 'king') {
                    const kingMoves = [
                        [0, 1], [1, 1], [1, 0], [1, -1],
                        [0, -1], [-1, -1], [-1, 0], [-1, 1]
                    ];
                    
                    for (const [rOffset, cOffset] of kingMoves) {
                        const newRow = row + rOffset;
                        const newCol = col + cOffset;
                        
                        if (isInBounds(newRow, newCol) && 
                            (!gameState.board[newRow][newCol] || 
                            gameState.board[newRow][newCol].color !== piece.color)) {
                            moves.push({ row: newRow, col: newCol });
                        }
                    }
                }
                
                return moves;
            }
            
            // Calculate sliding moves for pieces like rooks, bishops, and queens
            function calculateSlidingMoves(row, col, directions) {
                const piece = gameState.board[row][col];
                const moves = [];
                
                for (const [rDir, cDir] of directions) {
                    for (let i = 1; i < 8; i++) {
                        const newRow = row + i * rDir;
                        const newCol = col + i * cDir;
                        
                        if (!isInBounds(newRow, newCol)) break;
                        
                        if (!gameState.board[newRow][newCol]) {
                            moves.push({ row: newRow, col: newCol });
                        } else {
                            if (gameState.board[newRow][newCol].color !== piece.color) {
                                moves.push({ row: newRow, col: newCol });
                            }
                            break;
                        }
                    }
                }
                
                return moves;
            }
            
            // Move a piece
            function movePiece(fromRow, fromCol, toRow, toCol) {
                const piece = gameState.board[fromRow][fromCol];
                
                // Handle captures
                if (gameState.board[toRow][toCol]) {
                    const capturedPiece = gameState.board[toRow][toCol];
                    gameState.capturedPieces[piece.color].push(capturedPiece);
                    updateCapturedPiecesDisplay();
                }
                
                // Update king position
                if (piece.type === 'king') {
                    gameState.kingPositions[piece.color] = [toRow, toCol];
                }
                
                // Move the piece
                gameState.board[toRow][toCol] = piece;
                gameState.board[fromRow][fromCol] = null;
                
                // Record the move
                const fromPos = `${String.fromCharCode(97 + fromCol)}${8 - fromRow}`;
                const toPos = `${String.fromCharCode(97 + toCol)}${8 - toRow}`;
                const moveNotation = piece.type === 'pawn' ? toPos : `${piece.type[0].toUpperCase()}${toPos}`;
                
                gameState.moveHistory.push({
                    from: { row: fromRow, col: fromCol },
                    to: { row: toRow, col: toCol },
                    piece,
                    notation: moveNotation
                });
                
                updateMoveHistory();
                
                // Check for pawn promotion
                if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
                    promotePawn(toRow, toCol);
                } else {
                    // Switch players
                    gameState.currentPlayer = gameState.currentPlayer === 'white' ? 'black' : 'white';
                    updateTurnIndicator();
                    deselectPiece();
                    
                    // Update status message
                    document.getElementById('status-message').textContent = 
                        `Game in progress. ${gameState.currentPlayer.charAt(0).toUpperCase() + gameState.currentPlayer.slice(1)} to move.`;
                    
                    // Check for check/checkmate
                    checkGameStatus();
                }
            }
            
            // Promote a pawn when it reaches the opposite side
            function promotePawn(row, col) {
                const piece = gameState.board[row][col];
                
                // Promote to queen for simplicity
                gameState.board[row][col] = { type: 'queen', color: piece.color };
                
                // Switch players
                gameState.currentPlayer = gameState.currentPlayer === 'white' ? 'black' : 'white';
                updateTurnIndicator();
                deselectPiece();
                
                // Update status message
                document.getElementById('status-message').textContent = 
                    `Pawn promoted to Queen! ${gameState.currentPlayer.charAt(0).toUpperCase() + gameState.currentPlayer.slice(1)} to move.`;
                
                // Update the display
                renderBoard();
            }
            
            // Update the captured pieces display
            function updateCapturedPiecesDisplay() {
                const whiteCaptured = document.getElementById('white-captured');
                const blackCaptured = document.getElementById('black-captured');
                
                whiteCaptured.innerHTML = '';
                blackCaptured.innerHTML = '';
                
                gameState.capturedPieces.white.forEach(piece => {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = 'captured-piece';
                    pieceElement.textContent = pieces[piece.color][piece.type];
                    whiteCaptured.appendChild(pieceElement);
                });
                
                gameState.capturedPieces.black.forEach(piece => {
                    const pieceElement = document.createElement('div');
                    pieceElement.className = 'captured-piece';
                    pieceElement.textContent = pieces[piece.color][piece.type];
                    blackCaptured.appendChild(pieceElement);
                });
            }
            
            // Update the move history display
            function updateMoveHistory() {
                const movesList = document.getElementById('moves-list');
                movesList.innerHTML = '';
                
                for (let i = 0; i < gameState.moveHistory.length; i += 2) {
                    const moveRow = document.createElement('div');
                    moveRow.className = 'move-row';
                    
                    // Move number
                    const moveNumber = document.createElement('div');
                    moveNumber.className = 'move-number';
                    moveNumber.textContent = `${Math.floor(i/2) + 1}.`;
                    movesList.appendChild(moveNumber);
                    
                    // White move
                    const whiteMove = document.createElement('div');
                    whiteMove.className = 'move';
                    whiteMove.textContent = gameState.moveHistory[i].notation;
                    movesList.appendChild(whiteMove);
                    
                    // Black move (if exists)
                    if (i + 1 < gameState.moveHistory.length) {
                        const blackMove = document.createElement('div');
                        blackMove.className = 'move';
                        blackMove.textContent = gameState.moveHistory[i + 1].notation;
                        movesList.appendChild(blackMove);
                    } else {
                        // Empty cell if no black move
                        const emptyCell = document.createElement('div');
                        movesList.appendChild(emptyCell);
                    }
                }
                
                // Scroll to bottom
                movesList.scrollTop = movesList.scrollHeight;
            }
            
            // Update the turn indicator
            function updateTurnIndicator() {
                const indicator = document.getElementById('turn-indicator');
                indicator.textContent = gameState.currentPlayer.charAt(0).toUpperCase() + gameState.currentPlayer.slice(1);
            }
            
            // Check game status (check, checkmate, etc.)
            function checkGameStatus() {
                // Simplified game status detection
                const kingPos = gameState.kingPositions[gameState.currentPlayer];
                const king = gameState.board[kingPos[0]][kingPos[1]];
                
                if (!king) return;
                
                // Check if the king is in check
                let inCheck = false;
                
                // Check all opponent pieces to see if they can attack the king
                for (let row = 0; row < 8; row++) {
                    for (let col = 0; col < 8; col++) {
                        const piece = gameState.board[row][col];
                        if (piece && piece.color !== gameState.currentPlayer) {
                            const moves = calculateValidMoves(row, col);
                            if (moves.some(move => move.row === kingPos[0] && move.col === kingPos[1])) {
                                inCheck = true;
                                break;
                            }
                        }
                    }
                    if (inCheck) break;
                }
                
                if (inCheck) {
                    // Check for checkmate (simplified)
                    let hasValidMoves = false;
                    
                    // Check if any move can get out of check
                    for (let row = 0; row < 8; row++) {
                        for (let col = 0; col < 8; col++) {
                            const piece = gameState.board[row][col];
                            if (piece && piece.color === gameState.currentPlayer) {
                                const moves = calculateValidMoves(row, col);
                                if (moves.length > 0) {
                                    hasValidMoves = true;
                                    break;
                                }
                            }
                        }
                        if (hasValidMoves) break;
                    }
                    
                    if (!hasValidMoves) {
                        gameState.gameStatus = 'checkmate';
                        const winner = gameState.currentPlayer === 'white' ? 'Black' : 'White';
                        document.getElementById('status-message').textContent = 
                            `Checkmate! ${winner} wins!`;
                        document.getElementById('status-message').classList.add('highlight', 'pulse');
                    } else {
                        document.getElementById('status-message').textContent = 
                            `${gameState.currentPlayer.charAt(0).toUpperCase() + gameState.currentPlayer.slice(1)} is in check!`;
                    }
                } else {
                    // Check for stalemate (simplified)
                    let hasValidMoves = false;
                    
                    for (let row = 0; row < 8; row++) {
                        for (let col = 0; col < 8; col++) {
                            const piece = gameState.board[row][col];
                            if (piece && piece.color === gameState.currentPlayer) {
                                const moves = calculateValidMoves(row, col);
                                if (moves.length > 0) {
                                    hasValidMoves = true;
                                    break;
                                }
                            }
                        }
                        if (hasValidMoves) break;
                    }
                    
                    if (!hasValidMoves) {
                        gameState.gameStatus = 'stalemate';
                        document.getElementById('status-message').textContent = 'Stalemate! Game is a draw.';
                        document.getElementById('status-message').classList.add('highlight', 'pulse');
                    }
                }
            }
            
            // Update timer display
            function updateTimers() {
                const whiteTimer = document.querySelector('.timer-box:first-child .timer-value');
                const blackTimer = document.querySelector('.timer-box:last-child .timer-value');
                
                const formatTime = (seconds) => {
                    const mins = Math.floor(seconds / 60);
                    const secs = seconds % 60;
                    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
                };
                
                whiteTimer.textContent = formatTime(gameState.timers.white);
                blackTimer.textContent = formatTime(gameState.timers.black);
            }
            
            // Utility function to check if coordinates are within bounds
            function isInBounds(row, col) {
                return row >= 0 && row < 8 && col >= 0 && col < 8;
            }
            
            // Event listeners
            document.getElementById('new-game').addEventListener('click', initializeBoard);
            document.getElementById('undo-move').addEventListener('click', () => {
                if (gameState.moveHistory.length > 0) {
                    const lastMove = gameState.moveHistory.pop();
                    
                    // Move piece back
                    gameState.board[lastMove.from.row][lastMove.from.col] = lastMove.piece;
                    
                    // Reset king position if needed
                    if (lastMove.piece.type === 'king') {
                        gameState.kingPositions[lastMove.piece.color] = [
                            lastMove.from.row, 
                            lastMove.from.col
                        ];
                    }
                    
                    // Restore captured piece if any
                    const capturedPiece = gameState.board[lastMove.to.row][lastMove.to.col];
                    if (capturedPiece) {
                        // Remove from captured pieces
                        const index = gameState.capturedPieces[lastMove.piece.color]
                            .findIndex(p => p.type === capturedPiece.type && p.color === capturedPiece.color);
                        if (index !== -1) {
                            gameState.capturedPieces[lastMove.piece.color].splice(index, 1);
                        }
                        
                        // Put back on board
                        gameState.board[lastMove.to.row][lastMove.to.col] = capturedPiece;
                    } else {
                        gameState.board[lastMove.to.row][lastMove.to.col] = null;
                    }
                    
                    // Switch player back
                    gameState.currentPlayer = lastMove.piece.color;
                    updateTurnIndicator();
                    
                    // Update displays
                    updateCapturedPiecesDisplay();
                    updateMoveHistory();
                    renderBoard();
                    
                    // Reset game status
                    gameState.gameStatus = 'active';
                    document.getElementById('status-message').textContent = 
                        `Game in progress. ${gameState.currentPlayer.charAt(0).toUpperCase() + gameState.currentPlayer.slice(1)} to move.`;
                    document.getElementById('status-message').classList.remove('highlight', 'pulse');
                }
            });
            
            // Initialize the game
            initializeBoard();
        });
