"""Replay the server's book with python-chess, independently of chess.js."""
import json
from pathlib import Path
import chess

book = json.loads((Path(__file__).resolve().parents[3] / 'public/first-moves/book.json').read_text())
count = 0
for key, line in book.items():
    board = chess.Board()
    for i, ply in enumerate(line['plies']):
        assert set(ply['legal']) == {m.uci() for m in board.legal_moves}, (key, i)
        own = {chess.square_name(sq) for sq, p in board.piece_map().items() if p.color == board.turn}
        assert set(ply['own']) == own, (key, i)
        move = board.parse_san(ply['san'])
        assert move.uci() == ply['uci'] and board.san(move) == ply['san'], (key, i)
        board.push(move)
        count += 1
print(f'Validated {len(book)} openings, {count} plies and every legal alternative.')
