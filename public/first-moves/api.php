<?php
declare(strict_types=1);

// A name is a shared profile key. Never send a directory or put names in URLs.
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $response): never {
    http_response_code($status);
    echo json_encode($response, JSON_THROW_ON_ERROR);
    exit;
}

function checkInput(bool $valid): void {
    if (!$valid) {
        throw new InvalidArgumentException();
    }
}

function database(): PDO {
    $path = getenv('FIRST_MOVES_DB') ?: '/var/www/first-moves-data/first-moves.sqlite';
    umask(0077);
    $db = new PDO('sqlite:' . $path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec('CREATE TABLE IF NOT EXISTS profiles (
        player TEXT PRIMARY KEY, summary TEXT NOT NULL
    ) WITHOUT ROWID');
    $db->exec('CREATE TABLE IF NOT EXISTS attempts (
        player TEXT NOT NULL, round TEXT NOT NULL, seq INTEGER NOT NULL,
        line TEXT NOT NULL, side TEXT NOT NULL, mode TEXT NOT NULL, lead TEXT NOT NULL,
        step INTEGER NOT NULL, move TEXT NOT NULL, expected TEXT NOT NULL,
        outcome TEXT NOT NULL, clean INTEGER NOT NULL, played INTEGER NOT NULL,
        PRIMARY KEY(player, round, seq)
    ) WITHOUT ROWID');
    return $db;
}

function updateSkill(array &$profile, string $key, int $step, string $outcome,
                     bool $first, bool $clean, bool $finished, int $level, bool $review, bool $guided, string $move): void {
    $stats = &$profile['lines'][$key];
    $stats ??= ['completed'=>0, 'clean'=>0, 'correct'=>0, 'mistakes'=>0, 'hints'=>0,
        'tests'=>0, 'first'=>0, 'strength'=>0.45, 'spots'=>[]];
    $stats['last'] = time();
    $stats['learned'] ??= 0;
    $stats['guided'] ??= 0;
    $stats['guidedErrors'] ??= 0;
    if ($outcome !== 'choice') {
        $spot = &$stats['spots']['m'.$step];
        $spot ??= ['tests'=>0, 'first'=>0, 'mistakes'=>0, 'hints'=>0];
        if ($outcome === 'wrong') $spot['lastMiss'] = $move;
    }
    if ($guided) {
        // A walkthrough teaches a line. It cannot confer mastery or lower practice Elo.
        if ($outcome === 'right') $stats['guided']++;
        else {
            $stats['guidedErrors']++;
            $spot['guidedErrors'] = ($spot['guidedErrors'] ?? 0) + 1;
        }
    } elseif ($outcome === 'choice') {
        $profile['choices']++;
    } else {
        if ($first) {
            // Only the first interaction with a position affects skill. Retries are free.
            $hit = (int)($outcome === 'right');
            $stats['tests']++;
            $spot['tests']++;
            $stats['first'] += $hit;
            $spot['first'] += $hit;
            // Replaying the familiar start counts for accuracy at its original
            // difficulty. Only the new decisions determine continuation strength.
            if (!$review) {
                $stats['strength'] = round($stats['strength'] * 0.78 + $hit * 0.22, 4);
            }
            $expected = 1 / (1 + 10 ** (($level * 350 - 200 - $profile['rating']) / 500));
            $profile['rating'] = max(100, min(2200, $profile['rating'] + (int)round(24 * ($hit - $expected))));
        }
        if ($outcome !== 'right') {
            $field = $outcome === 'hint' ? 'hints' : 'mistakes';
            $stats[$field]++;
            $spot[$field]++;
        }
    }
    if ($outcome === 'right' || $outcome === 'choice') $stats['correct']++;
    if ($finished) {
        $stats['completed']++;
        $stats['learned'] += (int)$guided;
        if ($clean && !$guided) {
            $stats['clean']++;
            $profile['rating'] = min(2200, $profile['rating'] + 3);
        }
    }
}

function validAttempt(array $position, string $move): bool {
    if (str_starts_with($move, 'illegal:')) {
        $uci = substr($move, 8);
        return preg_match('/^[a-h][1-8][a-h][1-8]$/D', $uci)
            && in_array(substr($uci, 0, 2), $position['own'], true)
            && !in_array(substr($uci, 2), $position['own'], true)
            && !in_array($uci, $position['legal'], true);
    }
    return $move === 'hint' || in_array($move, $position['legal'], true);
}

// Keep full-line misses and one-move results separate. The same opening
// position can have several wrong replies, each with its own frequency.
function addMiss(array &$drills, string $key, string $move, int $played, int $count = 1): void {
    $item = &$drills[$key];
    $item ??= ['errors'=>[], 'lastMiss'=>0, 'tests'=>0, 'first'=>0,
        'completed'=>0, 'mistakes'=>0, 'hints'=>0];
    $item['errors'][$move] = ($item['errors'][$move] ?? 0) + $count;
    $item['lastMiss'] = max($item['lastMiss'], $played);
    $item['streak'] = 0;
}

function previousMisses(PDO $db, string $player): array {
    // Older versions logged some illegal drops as wrong. Only include real
    // moves. Cache the result on the next write, leaving read requests read-only.
    $query = $db->prepare("SELECT line, side, step, move, COUNT(*) AS misses, MAX(played) AS lastMiss
        FROM attempts WHERE player=? AND outcome='wrong' AND mode NOT IN ('drill','puzzle') AND move NOT LIKE 'illegal:%'
        GROUP BY line, side, step, move");
    $query->execute([$player]);
    $drills = [];
    foreach ($query as $row) {
        $key = $row['line'].'.'.$row['side'].'.'.$row['step'];
        addMiss($drills, $key, $row['move'], $row['lastMiss'], $row['misses']);
    }
    return $drills;
}

function updateDrill(array &$item, string $outcome, bool $first): void {
    if ($first) {
        $item['tests']++;
        $hit = $outcome === 'right';
        $item['first'] += (int)$hit;
        $item['streak'] = $hit ? $item['streak'] + 1 : 0;
    }
    $field = match ($outcome) {
        'right'=>'completed', 'hint'=>'hints', 'wrong'=>'mistakes'
    };
    $item[$field]++;
}

// Each pack includes the legal moves at every decision. The server checks
// the side, turn and accepted answers itself, including alternate mates.
function puzzleTurn(string $id, string $side, int $step, string $move): array {
    static $current, $pack;
    checkInput((bool)preg_match('/^(L(?:[1-9]|[12][0-9]|3[0-6])):([a-zA-Z0-9]{3,5})$/D', $id, $parts));
    [, $level, $key] = $parts;
    if ($level !== $current) {
        $pack = json_decode(file_get_contents(__DIR__.'/puzzles/'.$level.'.json'), true, 12, JSON_THROW_ON_ERROR);
        $current = $level;
    }
    checkInput(isset($pack[$key][4][$step]));
    [$fen, $lead, , , $turns] = $pack[$key];
    $start = explode(' ', $fen)[1];
    checkInput(($side === $start) === ($lead === ''));
    [$legal, $answers] = $turns[$step];
    checkInput($move === 'hint' || in_array($move, explode(' ', $legal), true));
    $accepted = explode(' ', $answers);
    $outcome = $move === 'hint' ? 'hint' : (in_array($move, $accepted, true) ? 'right' : 'wrong');
    return [$accepted[0], $outcome, $step + 1 === count($turns)];
}

function updatePuzzle(array &$profile, string $id, string $outcome, bool $clean, bool $last): void {
    [$level, $key] = explode(':', $id);
    $stats = &$profile['puzzles'];
    $stats ??= ['solved'=>0, 'clean'=>0, 'correct'=>0, 'mistakes'=>0, 'hints'=>0,
        'streak'=>0, 'best'=>0, 'review'=>[], 'levels'=>[]];
    $stats['latest'] = (int)substr($level, 1);
    $item = &$stats['levels'][$level];
    $item ??= ['solved'=>0, 'clean'=>0, 'mistakes'=>0, 'hints'=>0, 'correct'=>0, 'seen'=>[]];
    $field = match ($outcome) {
        'right'=>'correct', 'wrong'=>'mistakes', 'hint'=>'hints'
    };
    $stats[$field]++;
    $item[$field]++;
    if ($outcome !== 'right') {
        $stats['streak'] = 0;
        $stats['review'] = array_slice(array_values(array_unique([...$stats['review'], $id])), -80);
    } elseif ($last) {
        $stats['solved']++;
        $item['solved']++;
        // Replaying the same board can't skip steps on the map.
        if (!in_array($key, $item['seen'], true)) $item['seen'][] = $key;
        if ($clean) {
            $stats['clean']++;
            $item['clean']++;
            $stats['best'] = max($stats['best'], ++$stats['streak']);
            $stats['review'] = array_values(array_diff($stats['review'], [$id]));
        }
    }
}

function record(PDO $db, string $player, array $book, array &$profile, array $event): void {
    foreach (['round','line','side','mode','lead','move'] as $field) {
        checkInput(is_string($event[$field] ?? null));
    }
    ['round'=>$round, 'line'=>$id, 'side'=>$side, 'mode'=>$mode, 'lead'=>$lead, 'move'=>$move] = $event;
    $seq = $event['seq'] ?? null;
    $step = $event['step'] ?? null;
    checkInput((bool)preg_match('/^[a-f0-9]{32}$/D', $round) && is_int($seq) && $seq >= 0);
    checkInput(in_array($mode, ['discover','recall','learn','drill','puzzle'], true) && in_array($side, ['w','b'], true));
    checkInput($mode !== 'learn' || $move !== 'hint');
    checkInput(is_int($step) && $step >= 0 && $step < 100 && ($side === 'w' || $mode === 'puzzle' ? $lead === '' : strlen($lead) === 4));
    $last = $db->prepare('SELECT * FROM attempts WHERE player=? AND round=? ORDER BY seq DESC LIMIT 1');
    $last->execute([$player, $round]);
    $prev = $last->fetch(PDO::FETCH_ASSOC);
    if ($prev && $prev['seq'] >= $seq) return; // A lost response or another tab replayed this event.
    checkInput($seq === ($prev ? $prev['seq'] + 1 : 0));
    checkInput(!$prev || ($prev['side'] === $side && $prev['mode'] === $mode && $prev['lead'] === $lead
        && (!$prev['line'] || $prev['line'] === $id)));
    $key = $id.'.'.$side.'.'.$step;
    if ($mode === 'drill') {
        // Practice starts at a saved miss and ends at the first correct move.
        checkInput(isset($profile['drills'][$key]) && !str_starts_with($move, 'illegal:'));
        checkInput(!$prev || ($prev['step'] === $step && $prev['outcome'] !== 'right'));
    } else {
        $next = $prev ? $prev['step'] + (int)in_array($prev['outcome'], ['right','choice'], true) : 0;
        // A guided London shortcut starts after Black's second move. Only
        // real attempts are stored. Scored rounds must still start at zero.
        if (!$prev && $mode === 'learn' && $side === 'w' && $step > 0) {
            $next = $book[$id]['guidedStart'] ?? 0;
        }
        checkInput($step === $next);
    }
    $ply = 2 * $step + (int)($side === 'b');
    $free = $mode === 'discover' && $step === 0;
    $expected = '';
    if ($mode === 'puzzle') {
        [$expected, $outcome, $lastStep] = puzzleTurn($id, $side, $step, $move);
    } elseif ($id === '') {
        // There is no target until the player chooses a supported opening.
        checkInput($free);
        $legal = false;
        foreach ($book as $line) {
            if ($lead !== '' && $lead !== $line['plies'][0]['uci']) continue;
            $legal = validAttempt($line['plies'][$ply], $move);
            break;
        }
        checkInput($legal);
        $outcome = 'explore';
    } else {
        $line = $book[$id] ?? null;
        checkInput(isset($line['plies'][$ply]) && ($lead === '' || $lead === $line['plies'][0]['uci']));
        $target = $line['plies'][$ply];
        $expected = $target['uci'];
        checkInput(validAttempt($target, $move));
        checkInput(!$free || $move === $expected);
        $outcome = $free ? 'choice' : ($move === 'hint' ? 'hint' : ($move === $expected ? 'right' : 'wrong'));
    }
    // Older clients may have queued illegal drops. Preserve their sequence
    // numbers for sync, but don't score them or consume a first try.
    if (str_starts_with($move, 'illegal:')) $outcome = 'slip';
    $clean = (!$prev || $prev['clean']) && !in_array($outcome, ['wrong','hint'], true);
    if ($mode === 'puzzle') {
        updatePuzzle($profile, $id, $outcome, $clean, $lastStep);
    } elseif ($outcome === 'explore') {
        $profile['explored']++;
    } elseif ($mode === 'drill') {
        updateDrill($profile['drills'][$key], $outcome, !$prev);
    } elseif ($outcome !== 'slip') {
        if ($outcome === 'wrong') addMiss($profile['drills'], $key, $move, time());
        $first = !$prev || $prev['step'] !== $step;
        if (($prev['outcome'] ?? null) === 'slip') {
            $tried = $db->prepare("SELECT 1 FROM attempts WHERE player=? AND round=? AND step=? AND outcome<>'slip' LIMIT 1");
            $tried->execute([$player, $round, $step]);
            $first = !$tried->fetchColumn();
        }
        $finished = $outcome === 'right' && $step + 1 === intdiv(count($line['plies']), 2);
        updateSkill($profile, $id.'.'.$side, $step, $outcome, $first,
            $clean, $finished, $target['reviewLevel'] ?? $line['level'], isset($target['reviewLevel']), $mode === 'learn', $move);
    }
    $add = $db->prepare('INSERT INTO attempts
        (player,round,seq,line,side,mode,lead,step,move,expected,outcome,clean,played)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $add->execute([$player,$round,$seq,$id,$side,$mode,$lead,$step,$move,$expected,$outcome,(int)$clean,time()]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    reply(405, ['error'=>'POST required']);
}
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/json') {
    reply(415, ['error'=>'Expected JSON']);
}
$raw = file_get_contents('php://input', false, null, 0, 32769);
if (strlen($raw) > 32768) reply(413, ['error'=>'Request too large']);
try {
    $input = json_decode($raw, true, 8);
    $name = $input['name'] ?? null;
    checkInput(is_string($name) && trim($name) !== '' && trim($name) === $name
        && preg_match('/^[^\p{C}\p{Zl}\p{Zp}]{1,32}$/uD', $name) === 1);
    $events = $input['events'] ?? [];
    checkInput(is_array($events) && array_is_list($events) && count($events) <= 64);
    $player = hash('sha256', $name);
    $db = database();
    if ($events) $db->exec('BEGIN IMMEDIATE');
    $get = $db->prepare('SELECT summary FROM profiles WHERE player=?');
    $get->execute([$player]);
    $json = $get->fetchColumn();
    $profile = $json ? json_decode($json, true, 32, JSON_THROW_ON_ERROR)
        : ['rating'=>300,'lines'=>[], 'choices'=>0, 'explored'=>0, 'revision'=>0];
    $profile['drills'] ??= $json ? previousMisses($db, $player) : [];
    if ($events) {
        $book = json_decode(file_get_contents(__DIR__.'/book.json'), true, 16, JSON_THROW_ON_ERROR);
        $count = $db->query('SELECT total_changes()')->fetchColumn();
        foreach ($events as $event) {
            checkInput(is_array($event));
            record($db, $player, $book, $profile, $event);
        }
        $profile['revision'] += $db->query('SELECT total_changes()')->fetchColumn() - $count;
        $save = $db->prepare('INSERT OR REPLACE INTO profiles(player, summary) VALUES (?, ?)');
        $save->execute([$player, json_encode($profile, JSON_THROW_ON_ERROR)]);
        $db->exec('COMMIT');
    }
    $profile['lines'] = (object)$profile['lines'];
    $profile['drills'] = (object)$profile['drills'];
    reply(200, $profile);
} catch (InvalidArgumentException $e) {
    if (isset($db) && !empty($events)) $db->exec('ROLLBACK');
    reply(422, ['error'=>'Invalid player or move sequence']);
} catch (Throwable $e) {
    error_log('First Moves database or book unavailable: '.get_class($e));
    reply(503, ['error'=>'Practice storage temporarily unavailable']);
}
