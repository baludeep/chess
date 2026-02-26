// Chess piece Unicode characters
const PIECES = {
    white: {
        king: '♔',
        queen: '♕',
        rook: '♖',
        bishop: '♗',
        knight: '♘',
        pawn: '♙'
    },
    black: {
        king: '♚',
        queen: '♛',
        rook: '♜',
        bishop: '♝',
        knight: '♞',
        pawn: '♟'
    }
};

// Game state
class ChessGame {
    constructor() {
        this.board = this.initializeBoard();
        this.currentTurn = 'white';
        this.selectedSquare = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.lastMove = null;
        this.enPassantTarget = null;
        this.gameOver = false;
        this.initializeUI();
    }

    initializeBoard() {
        const board = Array(8).fill(null).map(() => Array(8).fill(null));
        
        // Black pieces
        board[0] = [
            { type: 'rook', color: 'black', moved: false },
            { type: 'knight', color: 'black', moved: false },
            { type: 'bishop', color: 'black', moved: false },
            { type: 'queen', color: 'black', moved: false },
            { type: 'king', color: 'black', moved: false },
            { type: 'bishop', color: 'black', moved: false },
            { type: 'knight', color: 'black', moved: false },
            { type: 'rook', color: 'black', moved: false }
        ];
        board[1] = Array(8).fill(null).map(() => ({ type: 'pawn', color: 'black', moved: false }));
        
        // White pieces
        board[6] = Array(8).fill(null).map(() => ({ type: 'pawn', color: 'white', moved: false }));
        board[7] = [
            { type: 'rook', color: 'white', moved: false },
            { type: 'knight', color: 'white', moved: false },
            { type: 'bishop', color: 'white', moved: false },
            { type: 'queen', color: 'white', moved: false },
            { type: 'king', color: 'white', moved: false },
            { type: 'bishop', color: 'white', moved: false },
            { type: 'knight', color: 'white', moved: false },
            { type: 'rook', color: 'white', moved: false }
        ];
        
        return board;
    }

    initializeUI() {
        this.renderBoard();
        this.updateTurnIndicator();
        
        document.getElementById('restart-btn').addEventListener('click', () => this.restart());
        document.getElementById('undo-btn').addEventListener('click', () => this.undoMove());
    }

    renderBoard() {
        const boardElement = document.getElementById('chessboard');
        boardElement.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const square = document.createElement('div');
                square.className = `square ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                square.dataset.row = row;
                square.dataset.col = col;
                
                const piece = this.board[row][col];
                if (piece) {
                    const pieceElement = document.createElement('span');
                    pieceElement.className = 'piece';
                    pieceElement.textContent = PIECES[piece.color][piece.type];
                    square.appendChild(pieceElement);
                }
                
                square.addEventListener('click', () => this.handleSquareClick(row, col));
                boardElement.appendChild(square);
            }
        }
        
        this.highlightLastMove();
        this.highlightCheck();
    }

    handleSquareClick(row, col) {
        if (this.gameOver) return;
        
        const piece = this.board[row][col];
        
        // If a square is selected and this is a valid move
        if (this.selectedSquare && this.isValidMove(row, col)) {
            this.makeMove(this.selectedSquare.row, this.selectedSquare.col, row, col);
            return;
        }
        
        // Select a piece
        if (piece && piece.color === this.currentTurn) {
            this.selectSquare(row, col);
        } else {
            this.deselectSquare();
        }
    }

    selectSquare(row, col) {
        this.selectedSquare = { row, col };
        this.validMoves = this.getValidMoves(row, col);
        this.highlightSquares();
    }

    deselectSquare() {
        this.selectedSquare = null;
        this.validMoves = [];
        this.highlightSquares();
    }

    highlightSquares() {
        document.querySelectorAll('.square').forEach(square => {
            square.classList.remove('selected', 'valid-move', 'has-piece');
        });
        
        if (this.selectedSquare) {
            const selectedElement = document.querySelector(
                `[data-row="${this.selectedSquare.row}"][data-col="${this.selectedSquare.col}"]`
            );
            selectedElement.classList.add('selected');
            
            this.validMoves.forEach(move => {
                const moveElement = document.querySelector(
                    `[data-row="${move.row}"][data-col="${move.col}"]`
                );
                moveElement.classList.add('valid-move');
                if (this.board[move.row][move.col]) {
                    moveElement.classList.add('has-piece');
                }
            });
        }
    }

    isValidMove(row, col) {
        return this.validMoves.some(move => move.row === row && move.col === col);
    }

    getValidMoves(row, col) {
        const piece = this.board[row][col];
        if (!piece) return [];
        
        let moves = [];
        
        switch (piece.type) {
            case 'pawn':
                moves = this.getPawnMoves(row, col, piece.color);
                break;
            case 'rook':
                moves = this.getRookMoves(row, col, piece.color);
                break;
            case 'knight':
                moves = this.getKnightMoves(row, col, piece.color);
                break;
            case 'bishop':
                moves = this.getBishopMoves(row, col, piece.color);
                break;
            case 'queen':
                moves = this.getQueenMoves(row, col, piece.color);
                break;
            case 'king':
                moves = this.getKingMoves(row, col, piece.color);
                break;
        }
        
        // Filter out moves that would leave king in check
        return moves.filter(move => !this.wouldBeInCheck(row, col, move.row, move.col, piece.color));
    }

    getPawnMoves(row, col, color) {
        const moves = [];
        const direction = color === 'white' ? -1 : 1;
        const startRow = color === 'white' ? 6 : 1;
        
        // Forward move
        if (this.isInBounds(row + direction, col) && !this.board[row + direction][col]) {
            moves.push({ row: row + direction, col });
            
            // Double move from start
            if (row === startRow && !this.board[row + 2 * direction][col]) {
                moves.push({ row: row + 2 * direction, col });
            }
        }
        
        // Captures
        [-1, 1].forEach(dc => {
            const newRow = row + direction;
            const newCol = col + dc;
            if (this.isInBounds(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (target && target.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
                
                // En passant
                if (this.enPassantTarget && 
                    this.enPassantTarget.row === newRow && 
                    this.enPassantTarget.col === newCol) {
                    moves.push({ row: newRow, col: newCol, enPassant: true });
                }
            }
        });
        
        return moves;
    }

    getRookMoves(row, col, color) {
        return this.getLineMoves(row, col, color, [
            [-1, 0], [1, 0], [0, -1], [0, 1]
        ]);
    }

    getBishopMoves(row, col, color) {
        return this.getLineMoves(row, col, color, [
            [-1, -1], [-1, 1], [1, -1], [1, 1]
        ]);
    }

    getQueenMoves(row, col, color) {
        return this.getLineMoves(row, col, color, [
            [-1, 0], [1, 0], [0, -1], [0, 1],
            [-1, -1], [-1, 1], [1, -1], [1, 1]
        ]);
    }

    getLineMoves(row, col, color, directions) {
        const moves = [];
        
        directions.forEach(([dr, dc]) => {
            let newRow = row + dr;
            let newCol = col + dc;
            
            while (this.isInBounds(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                
                if (!target) {
                    moves.push({ row: newRow, col: newCol });
                } else {
                    if (target.color !== color) {
                        moves.push({ row: newRow, col: newCol });
                    }
                    break;
                }
                
                newRow += dr;
                newCol += dc;
            }
        });
        
        return moves;
    }

    getKnightMoves(row, col, color) {
        const moves = [];
        const knightMoves = [
            [-2, -1], [-2, 1], [-1, -2], [-1, 2],
            [1, -2], [1, 2], [2, -1], [2, 1]
        ];
        
        knightMoves.forEach(([dr, dc]) => {
            const newRow = row + dr;
            const newCol = col + dc;
            
            if (this.isInBounds(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target || target.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        });
        
        return moves;
    }

    getKingMoves(row, col, color) {
        const moves = [];
        const kingMoves = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1], [0, 1],
            [1, -1], [1, 0], [1, 1]
        ];
        
        kingMoves.forEach(([dr, dc]) => {
            const newRow = row + dr;
            const newCol = col + dc;
            
            if (this.isInBounds(newRow, newCol)) {
                const target = this.board[newRow][newCol];
                if (!target || target.color !== color) {
                    moves.push({ row: newRow, col: newCol });
                }
            }
        });
        
        // Castling
        const piece = this.board[row][col];
        if (!piece.moved && !this.isKingInCheck(color)) {
            // Kingside castling
            if (this.canCastle(row, col, row, 7, color)) {
                moves.push({ row, col: col + 2, castling: 'kingside' });
            }
            // Queenside castling
            if (this.canCastle(row, col, row, 0, color)) {
                moves.push({ row, col: col - 2, castling: 'queenside' });
            }
        }
        
        return moves;
    }

    canCastle(kingRow, kingCol, rookRow, rookCol, color) {
        const rook = this.board[rookRow][rookCol];
        if (!rook || rook.type !== 'rook' || rook.moved) return false;
        
        const direction = rookCol > kingCol ? 1 : -1;
        const end = rookCol > kingCol ? rookCol : rookCol + 1;
        
        // Check if squares between are empty
        for (let col = kingCol + direction; col < end && col > 0; col += direction) {
            if (this.board[kingRow][col]) return false;
        }
        
        // Check if king passes through check
        for (let col = kingCol; col !== kingCol + 2 * direction + direction; col += direction) {
            if (this.isSquareUnderAttack(kingRow, col, color)) return false;
            if (col === kingCol + 2 * direction) break;
        }
        
        return true;
    }

    isInBounds(row, col) {
        return row >= 0 && row < 8 && col >= 0 && col < 8;
    }

    makeMove(fromRow, fromCol, toRow, toCol) {
        const piece = this.board[fromRow][fromCol];
        const capturedPiece = this.board[toRow][toCol];
        const move = this.validMoves.find(m => m.row === toRow && m.col === toCol);
        
        // Save state for undo
        const moveData = {
            from: { row: fromRow, col: fromCol },
            to: { row: toRow, col: toCol },
            piece: { ...piece },
            captured: capturedPiece ? { ...capturedPiece } : null,
            enPassantTarget: this.enPassantTarget,
            castling: move?.castling,
            enPassant: move?.enPassant
        };
        
        // Handle en passant capture
        if (move?.enPassant) {
            const captureRow = this.currentTurn === 'white' ? toRow + 1 : toRow - 1;
            const capturedPawn = this.board[captureRow][toCol];
            this.capturedPieces[this.currentTurn].push(capturedPawn.type);
            this.board[captureRow][toCol] = null;
            moveData.enPassantCaptureRow = captureRow;
        }
        
        // Handle castling
        if (move?.castling) {
            const rookCol = move.castling === 'kingside' ? 7 : 0;
            const newRookCol = move.castling === 'kingside' ? toCol - 1 : toCol + 1;
            this.board[toRow][newRookCol] = this.board[fromRow][rookCol];
            this.board[toRow][newRookCol].moved = true;
            this.board[fromRow][rookCol] = null;
        }
        
        // Move piece
        this.board[toRow][toCol] = piece;
        this.board[fromRow][fromCol] = null;
        piece.moved = true;
        
        // Handle capture
        if (capturedPiece) {
            this.capturedPieces[this.currentTurn].push(capturedPiece.type);
        }
        
        // Set en passant target
        this.enPassantTarget = null;
        if (piece.type === 'pawn' && Math.abs(toRow - fromRow) === 2) {
            this.enPassantTarget = {
                row: (fromRow + toRow) / 2,
                col: toCol
            };
        }
        
        // Check for pawn promotion
        if (piece.type === 'pawn' && (toRow === 0 || toRow === 7)) {
            this.showPromotionModal(toRow, toCol, moveData);
            return;
        }
        
        this.completeMove(moveData);
    }

    completeMove(moveData) {
        this.moveHistory.push(moveData);
        this.lastMove = { from: moveData.from, to: moveData.to };
        this.currentTurn = this.currentTurn === 'white' ? 'black' : 'white';
        this.deselectSquare();
        this.renderBoard();
        this.updateTurnIndicator();
        this.updateMoveHistory();
        this.updateCapturedPieces();
        this.checkGameStatus();
    }

    showPromotionModal(row, col, moveData) {
        const modal = document.getElementById('promotion-modal');
        const choices = document.getElementById('promotion-choices');
        choices.innerHTML = '';
        
        const pieces = ['queen', 'rook', 'bishop', 'knight'];
        pieces.forEach(type => {
            const choice = document.createElement('div');
            choice.className = 'promotion-choice';
            choice.textContent = PIECES[this.currentTurn][type];
            choice.addEventListener('click', () => {
                this.board[row][col].type = type;
                modal.classList.remove('active');
                this.completeMove(moveData);
            });
            choices.appendChild(choice);
        });
        
        modal.classList.add('active');
    }

    undoMove() {
        if (this.moveHistory.length === 0) return;
        
        const lastMove = this.moveHistory.pop();
        const { from, to, piece, captured, enPassantTarget, castling, enPassant, enPassantCaptureRow } = lastMove;
        
        // Restore piece
        this.board[from.row][from.col] = { ...piece };
        this.board[to.row][to.col] = captured ? { ...captured } : null;
        
        // Restore en passant capture
        if (enPassant) {
            const capturedPawn = this.capturedPieces[this.currentTurn].pop();
            this.board[enPassantCaptureRow][to.col] = {
                type: capturedPawn,
                color: this.currentTurn === 'white' ? 'black' : 'white',
                moved: true
            };
        }
        
        // Restore castling
        if (castling) {
            const rookCol = castling === 'kingside' ? to.col - 1 : to.col + 1;
            const originalRookCol = castling === 'kingside' ? 7 : 0;
            this.board[from.row][originalRookCol] = this.board[to.row][rookCol];
            this.board[from.row][originalRookCol].moved = false;
            this.board[to.row][rookCol] = null;
        }
        
        // Restore captured piece
        if (captured && !enPassant) {
            this.capturedPieces[this.currentTurn].pop();
        }
        
        this.enPassantTarget = enPassantTarget;
        this.currentTurn = this.currentTurn === 'white' ? 'black' : 'white';
        this.lastMove = this.moveHistory.length > 0 ? 
            { from: this.moveHistory[this.moveHistory.length - 1].from, 
              to: this.moveHistory[this.moveHistory.length - 1].to } : null;
        this.gameOver = false;
        
        this.deselectSquare();
        this.renderBoard();
        this.updateTurnIndicator();
        this.updateMoveHistory();
        this.updateCapturedPieces();
        this.checkGameStatus();
    }

    wouldBeInCheck(fromRow, fromCol, toRow, toCol, color) {
        // Simulate move
        const originalPiece = this.board[toRow][toCol];
        const movingPiece = this.board[fromRow][fromCol];
        this.board[toRow][toCol] = movingPiece;
        this.board[fromRow][fromCol] = null;
        
        const inCheck = this.isKingInCheck(color);
        
        // Restore board
        this.board[fromRow][fromCol] = movingPiece;
        this.board[toRow][toCol] = originalPiece;
        
        return inCheck;
    }

    isKingInCheck(color) {
        const kingPos = this.findKing(color);
        if (!kingPos) return false;
        return this.isSquareUnderAttack(kingPos.row, kingPos.col, color);
    }

    findKing(color) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.type === 'king' && piece.color === color) {
                    return { row, col };
                }
            }
        }
        return null;
    }

    isSquareUnderAttack(row, col, color) {
        const opponentColor = color === 'white' ? 'black' : 'white';
        
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = this.board[r][c];
                if (piece && piece.color === opponentColor) {
                    const moves = this.getPieceMoves(r, c, piece);
                    if (moves.some(move => move.row === row && move.col === col)) {
                        return true;
                    }
                }
            }
        }
        
        return false;
    }

    getPieceMoves(row, col, piece) {
        switch (piece.type) {
            case 'pawn':
                return this.getPawnAttacks(row, col, piece.color);
            case 'rook':
                return this.getRookMoves(row, col, piece.color);
            case 'knight':
                return this.getKnightMoves(row, col, piece.color);
            case 'bishop':
                return this.getBishopMoves(row, col, piece.color);
            case 'queen':
                return this.getQueenMoves(row, col, piece.color);
            case 'king':
                return this.getKingAttacks(row, col, piece.color);
            default:
                return [];
        }
    }

    getPawnAttacks(row, col, color) {
        const attacks = [];
        const direction = color === 'white' ? -1 : 1;
        
        [-1, 1].forEach(dc => {
            const newRow = row + direction;
            const newCol = col + dc;
            if (this.isInBounds(newRow, newCol)) {
                attacks.push({ row: newRow, col: newCol });
            }
        });
        
        return attacks;
    }

    getKingAttacks(row, col, color) {
        const attacks = [];
        const kingMoves = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1], [0, 1],
            [1, -1], [1, 0], [1, 1]
        ];
        
        kingMoves.forEach(([dr, dc]) => {
            const newRow = row + dr;
            const newCol = col + dc;
            if (this.isInBounds(newRow, newCol)) {
                attacks.push({ row: newRow, col: newCol });
            }
        });
        
        return attacks;
    }

    checkGameStatus() {
        const inCheck = this.isKingInCheck(this.currentTurn);
        const hasValidMoves = this.hasAnyValidMoves(this.currentTurn);
        
        const statusElement = document.getElementById('game-status');
        
        if (!hasValidMoves) {
            if (inCheck) {
                statusElement.textContent = `Checkmate! ${this.currentTurn === 'white' ? 'Black' : 'White'} wins!`;
                statusElement.className = 'game-status checkmate';
                this.gameOver = true;
            } else {
                statusElement.textContent = 'Stalemate! Game is a draw.';
                statusElement.className = 'game-status stalemate';
                this.gameOver = true;
            }
        } else if (inCheck) {
            statusElement.textContent = 'Check!';
            statusElement.className = 'game-status check';
        } else {
            statusElement.textContent = '';
            statusElement.className = 'game-status';
        }
    }

    hasAnyValidMoves(color) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const piece = this.board[row][col];
                if (piece && piece.color === color) {
                    const moves = this.getValidMoves(row, col);
                    if (moves.length > 0) return true;
                }
            }
        }
        return false;
    }

    highlightLastMove() {
        if (this.lastMove) {
            const fromSquare = document.querySelector(
                `[data-row="${this.lastMove.from.row}"][data-col="${this.lastMove.from.col}"]`
            );
            const toSquare = document.querySelector(
                `[data-row="${this.lastMove.to.row}"][data-col="${this.lastMove.to.col}"]`
            );
            fromSquare?.classList.add('last-move');
            toSquare?.classList.add('last-move');
        }
    }

    highlightCheck() {
        if (this.isKingInCheck(this.currentTurn)) {
            const kingPos = this.findKing(this.currentTurn);
            if (kingPos) {
                const kingSquare = document.querySelector(
                    `[data-row="${kingPos.row}"][data-col="${kingPos.col}"]`
                );
                kingSquare?.classList.add('in-check');
            }
        }
    }

    updateTurnIndicator() {
        document.getElementById('current-turn').textContent = 
            this.currentTurn.charAt(0).toUpperCase() + this.currentTurn.slice(1);
    }

    updateMoveHistory() {
        const historyElement = document.getElementById('move-history');
        historyElement.innerHTML = '';
        
        this.moveHistory.forEach((move, index) => {
            const moveNumber = Math.floor(index / 2) + 1;
            const color = index % 2 === 0 ? 'White' : 'Black';
            const from = String.fromCharCode(97 + move.from.col) + (8 - move.from.row);
            const to = String.fromCharCode(97 + move.to.col) + (8 - move.to.row);
            
            const entry = document.createElement('div');
            entry.className = 'move-entry';
            entry.textContent = `${moveNumber}. ${color}: ${from} → ${to}`;
            historyElement.appendChild(entry);
        });
        
        historyElement.scrollTop = historyElement.scrollHeight;
    }

    updateCapturedPieces() {
        const capturedBlack = document.getElementById('captured-black');
        const capturedWhite = document.getElementById('captured-white');
        
        capturedBlack.textContent = this.capturedPieces.white.map(type => PIECES.black[type]).join(' ');
        capturedWhite.textContent = this.capturedPieces.black.map(type => PIECES.white[type]).join(' ');
    }

    restart() {
        this.board = this.initializeBoard();
        this.currentTurn = 'white';
        this.selectedSquare = null;
        this.validMoves = [];
        this.moveHistory = [];
        this.capturedPieces = { white: [], black: [] };
        this.lastMove = null;
        this.enPassantTarget = null;
        this.gameOver = false;
        
        this.renderBoard();
        this.updateTurnIndicator();
        this.updateMoveHistory();
        this.updateCapturedPieces();
        document.getElementById('game-status').textContent = '';
        document.getElementById('game-status').className = 'game-status';
    }
}

// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    new ChessGame();
});
