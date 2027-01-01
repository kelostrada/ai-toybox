"""Rebuild the First Moves puzzle packs from the pinned CC0 Lichess CSV.

    zstd -dc lichess_db_puzzle.csv.zst | .venv/bin/python puzzles.py

IDs and the order of the solution moves belong to saved progress. Use the
original snapshot in README.md when reproducing these files.
"""
import csv
import json
from pathlib import Path
import sys
import chess

# One board per exercise, then its color reversal. The goal in the first
# lessons is a specific capture or destination, not a best-move evaluation.
pieces = [
    ('R', 'N', 'a1a6 d2h2 f3f7 h4b4 b7b2 e5a5'),
    ('B', 'N', 'c1g5 f1b5 a2f7 h3d7 b7e4 g7c3'),
    ('Q', 'R', 'd1d6 c2g6 a4h4 f6b2 g2g7 b6f2'),
    ('N', 'R', 'b1c3 g1e2 b5d6 f2h3 d7c5 e4g3'),
    ('P', 'n', 'e2e4 d2d3 c3c4 b2c3 e4d5 f5g6'),
    ('K', 'N', 'e2f3 b2b3 d4c4 a6b5 h3g3 e6d7'),
    ('R', '',  'a1a8 d2g2 f4f8 h3b3 c5c8 b4f4'),
    ('K', 'r', 'e1d1 d3e4 c5d5 g2f3 a4b3 d6e6'),
    ('K', '',  'e1g1 e1c1 e1g1 e1c1 e1g1 e1c1'),
    ('P', '',  'e7e8q a7a8q g7g8q c7c8q b7b8q f7f8q'),
    ('P', 'p', 'e5d6 c5d6 b5a6 f5g6 h5g6 d5e6'),
]


def lessons():
    for level, (piece, target, instructions) in enumerate(pieces, 1):
        for index, uci in enumerate(instructions.split()):
            start, end = uci[:2], uci[2:4]
            white = start if piece == 'K' else 'h1' if level == 4 else 'g1'
            if level == 3 and end[0] == 'g': white = 'h1'
            if level == 4 and end == 'h3': white = 'a1'
            black = 'g8'
            tokens = {start: piece, white: 'K'}
            lead = ''
            if level == 7:
                black = ['g8', 'g8', 'b8', 'b8', 'h8', 'f8'][index]
            elif level == 8:
                tokens[start[0] + '8'] = 'r'
                black = 'h7' if index != 3 else 'a7'
            elif level == 9:
                rook = 'h1' if end == 'g1' else 'a1'
                tokens[rook] = 'R'
                black = 'e8'
                for f in ['', 'fg', 'abf'][index // 2]:
                    tokens[f + '2'] = 'P'
            elif level == 10:
                black = 'd6'
            elif level == 11:
                lead = end[0] + '7' + end[0] + '5'
                tokens[lead[:2]] = 'p'
            elif level != 5 or start[0] != end[0]:
                tokens[end] = target.lower()
            if level == 4:
                # A knight can jump over its own pawns.
                for f in ['ab', 'fg', 'bc', 'fg', 'cd', 'ef'][index]:
                    square = f + str(int(start[1]) + (1 if end[1] > start[1] else -1))
                    tokens[square] = 'P'
            if level == 5:
                tokens['a7'] = 'p'
            if level == 6:
                tokens['h7'] = 'p'
            board = chess.Board.empty()
            board.turn = not lead
            tokens[black] = 'k'
            for square, token in tokens.items():
                board.set_piece_at(chess.parse_square(square), chess.Piece.from_symbol(token))
            if level == 9:
                board.castling_rights = board.rooks
            for flip in (False, True):
                def reflect(move):
                    return move.translate(str.maketrans('12345678', '87654321')) if flip else move
                yield level, f'r{index * 2 + int(flip):02}', pack(
                    board.mirror() if flip else board.copy(), reflect(lead), [reflect(uci)], 0, level)


def pack(board, setup, solution, rating, level):
    assert board.is_valid(), (level, board.fen(), setup, solution)
    fen = board.fen()
    if setup:
        board.push_uci(setup)
    assert not board.is_game_over(), (level, fen)
    choices = []
    for i, uci in enumerate(solution):
        if i % 2 == 0:
            legal, accepted = [], [uci]
            if level == 8:
                assert board.is_check()
            for move in board.legal_moves:
                key = move.uci()
                legal.append(key)
                if level == 7 and board.gives_check(move) or level == 8:
                    accepted.append(key)
                if level >= 12 and board.gives_check(move):
                    board.push(move)
                    mate = board.is_checkmate()
                    board.pop()
                    if mate:
                        if i != len(solution) - 1:
                            return None
                        accepted.append(key)
            assert uci in legal and (level != 7 or uci in accepted[1:]), (level, fen, uci)
            choices.append([' '.join(sorted(legal)), ' '.join(dict.fromkeys(accepted))])
        board.push_uci(uci)
    assert len(solution) % 2 and board.is_valid()
    return [fen, setup, ' '.join(solution), rating, choices]


# Difficulty ranges only select positions. A puzzle rating is not a player rating.
topics = [
    ('mateIn1', 400, 920),
    ('hangingPiece', 500, 1200), ('backRankMate', 600, 1320), ('fork', 650, 1320),
    ('pin', 750, 1450), ('skewer', 800, 1480), ('mateIn2', 700, 1500),
    ('discoveredAttack', 950, 1650), ('capturingDefender', 1000, 1700), ('deflection', 1050, 1750),
    ('promotion', 1000, 1750), ('sacrifice', 1150, 1800), ('mateIn3', 1050, 1900),
    ('pawnEndgame', 1000, 1850), ('rookEndgame', 1150, 1950), ('advancedPawn', 1200, 1950),
    ('bishopEndgame', 1250, 2050), ('knightEndgame', 1300, 2100), ('queenEndgame', 1350, 2150),
    ('attraction', 1450, 2200), ('clearance', 1500, 2300), ('intermezzo', 1550, 2350),
    ('quietMove', 1650, 2450), ('mateIn4', 1650, 2550), ('veryLong', 1950, 2700),
]


def main():
    directory = Path(__file__).resolve().parents[2] / 'public/first-moves/puzzles'
    directory.mkdir(exist_ok=True)
    packs = {level: {} for level in range(1, 37)}
    for level, key, value in lessons():
        packs[level][key] = value
    seen = set()
    left = {tag: (i, low, high) for i, (tag, low, high) in enumerate(topics, 12)}
    # Four bands of equal size in every topic. Each has 30 per color.
    counts = {}
    reader = csv.reader(sys.stdin)
    next(reader)
    for row in reader:
        key, fen, moves, rating, deviation, votes, plays, tags = row[:8]
        if int(votes) < 82 or int(plays) < 100 or int(deviation) > 90:
            continue
        tags = tags.split()
        targets = left.keys() & set(tags)
        if not targets or 'equality' in tags:
            continue
        rating = int(rating)
        for tag in sorted(targets):
            level, low, high = left[tag]
            if not low <= rating < high or (level == 27 and 'endgame' not in tags):
                continue
            if (level in (13, 15, 16, 17) and 'mate' in tags) or (level >= 13 and 'mateIn1' in tags):
                continue
            group = (level, (rating - low) * 4 // (high - low), fen.split()[1])
            if counts.get(group, 0) >= 30:
                continue
            lead, *solution = moves.split()
            if len(solution) % 2 != 1 or len(solution) > (5 if level < 19 else 11):
                continue
            board = chess.Board(fen)
            board.push_uci(lead)
            position = board.epd()
            if position in seen or board.is_game_over():
                continue
            board.pop()
            value = pack(board, lead, solution, rating, level)
            if value is None:
                continue
            packs[level][key] = value
            seen.add(position)
            counts[group] = counts.get(group, 0) + 1
            if len(packs[level]) == 240:
                del left[tag]
            break
        if not left:
            # Drain the compressed input so the decompressor can verify its checksum.
            for _ in sys.stdin:
                pass
            break
    for level, data in packs.items():
        print(level, len(data), topics[level-12][0] if level >= 12 else 'rules')
    if left:
        print({k: [counts.get((v[0], band, color), 0) for band in range(4) for color in 'wb'] for k, v in left.items()})
        raise ValueError('Not enough positions')
    for level, data in packs.items():
        path = directory / f'L{level}.json'
        path.write_text('{\n' + ',\n'.join(f'"{key}":' + json.dumps(row, separators=(',', ':'))
            for key, row in sorted(data.items(), key=lambda item: item[1][3])) + '\n}\n')


if __name__ == '__main__':
    main()
