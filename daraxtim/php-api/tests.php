<?php
// Friendship tests: the owner answers 10 questions about themselves and
// shares a link; friends guess the owner's answers. Correct answers never
// leave the server before a friend submits, and scoring happens here.
declare(strict_types=1);

function request_user(): ?array {
    $auth = preg_replace('/^tma\s+/', '', $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    return verify_init_data((string)$auth);
}

function clean_text($value, int $max): string {
    $text = trim(preg_replace('/\s+/u', ' ', (string)$value) ?? '');
    return mb_substr($text, 0, $max);
}

function new_test_id(): string {
    $chars = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $id = '';
    for ($i = 0; $i < 8; $i++) $id .= $chars[random_int(0, strlen($chars) - 1)];
    return $id;
}

function test_link(string $id): string {
    global $config;
    $bot = bot_username();
    if ($bot === '') return app_url() . '?test=' . $id;
    // With a Main Mini App set in @BotFather the link opens the app directly.
    return !empty($config['main_app']) ? "https://t.me/{$bot}?startapp=test_{$id}" : "https://t.me/{$bot}?start=test_{$id}";
}

function create_test(array $body): array {
    $tgUser = request_user();
    $owner = $tgUser ? 'tg' . $tgUser['id'] : (string)($body['owner'] ?? '');
    if (!valid_id($owner)) throw new InvalidArgumentException('owner');
    $items = $body['items'] ?? null;
    if (!is_array($items) || count($items) !== 10) throw new InvalidArgumentException('items');
    $questions = [];
    foreach ($items as $item) {
        $options = array_values(array_filter(array_map(fn($o) => clean_text($o, 120), (array)($item['options'] ?? [])), 'strlen'));
        $correct = (int)($item['correct'] ?? -1);
        if (count($options) < 2 || count($options) > 6 || $correct < 0 || $correct >= count($options)) throw new InvalidArgumentException('options');
        $questions[] = ['q' => clean_text($item['q'] ?? '', 200), 'options' => $options, 'correct' => $correct];
    }
    $test = [
        'owner' => $owner,
        'name' => clean_text($body['name'] ?? '', 40) ?: 'Do‘stingiz',
        'category' => preg_replace('/[^a-z]/', '', (string)($body['category'] ?? 'friends')),
        'systemId' => preg_replace('/[^a-z]/', '', (string)($body['systemId'] ?? 'classic')),
        'lang' => ($body['lang'] ?? 'uz') === 'ru' ? 'ru' : 'uz',
        'questions' => $questions,
    ];
    $hash = hash('sha256', json_encode($test, JSON_UNESCAPED_UNICODE));
    return db_update(function (array &$db) use ($test, $hash) {
        $db['tests'] ??= [];
        // the same tree shared twice keeps one link (and its results)
        foreach ($db['tests'] as $id => $existing) {
            if (($existing['hash'] ?? '') === $hash) return ['id' => $id, 'link' => test_link($id)];
        }
        do { $id = new_test_id(); } while (isset($db['tests'][$id]));
        $db['tests'][$id] = $test + ['hash' => $hash, 'created' => time(), 'results' => []];
        return ['id' => $id, 'link' => test_link($id)];
    });
}

function public_results(array $test): array {
    $results = $test['results'] ?? [];
    usort($results, fn($a, $b) => [$b['score'], $a['at']] <=> [$a['score'], $b['at']]);
    return array_map(fn($r) => ['name' => $r['name'], 'score' => $r['score'], 'at' => $r['at']], array_slice($results, 0, 50));
}

function get_test(string $id): ?array {
    $test = db_read()['tests'][$id] ?? null;
    if (!$test) return null;
    return [
        'id' => $id,
        'name' => $test['name'],
        'category' => $test['category'],
        'systemId' => $test['systemId'],
        'lang' => $test['lang'],
        'owner' => $test['owner'],
        'link' => test_link($id),
        'questions' => array_map(fn($q) => ['q' => $q['q'], 'options' => $q['options']], $test['questions']),
        'results' => public_results($test),
        'total' => count($test['results'] ?? []),
    ];
}

// One tap on an option: tell the friend right away whether it is right.
// The first tap is locked per visitor, since the reply reveals the answer.
// Always returns every answer locked so far, so a reopened test can resume.
function answer_question(string $id, array $body): ?array {
    $tgUser = request_user();
    $visitor = $tgUser ? 'tg' . $tgUser['id'] : (string)($body['visitor'] ?? '');
    $index = (int)($body['index'] ?? -1);
    $guess = (int)($body['guess'] ?? -1);
    return db_update(function (array &$db) use ($id, $visitor, $index, $guess) {
        if (!isset($db['tests'][$id])) return null;
        $test = &$db['tests'][$id];
        $question = $test['questions'][$index] ?? null;
        $given = $question && $guess >= 0 && $guess < count($question['options']);
        // the owner just looks around, and a visitor without an id can't be remembered
        $locks = valid_id($visitor) && $visitor !== $test['owner'];
        $answers = $locks ? ($test['progress'][$visitor] ?? []) : [];
        if ($given && !isset($answers[$index])) {
            $answers[$index] = $guess;
            if ($locks) $test['progress'][$visitor] = $answers;
        }
        $list = [];
        foreach ($answers as $i => $g) $list[] = ['index' => $i, 'guess' => $g, 'correct' => $test['questions'][$i]['correct']];
        return ['answers' => $list];
    });
}

function submit_guess(string $id, array $body): ?array {
    $tgUser = request_user();
    $visitor = $tgUser ? 'tg' . $tgUser['id'] : (string)($body['visitor'] ?? '');
    $name = clean_text($body['name'] ?? '', 40) ?: ($tgUser['first_name'] ?? 'Do‘st');
    $guesses = array_map('intval', array_slice((array)($body['guesses'] ?? []), 0, 10));
    $outcome = db_update(function (array &$db) use ($id, $visitor, $name, $guesses) {
        if (!isset($db['tests'][$id])) return null;
        $test = &$db['tests'][$id];
        if ($visitor === $test['owner']) {
            $correct = array_map(fn($q) => $q['correct'], $test['questions']);
            return ['own' => true, 'correct' => $correct, 'score' => 10, 'owner' => $test['owner'], 'ownerName' => $test['name']];
        }
        $correct = array_map(fn($q) => $q['correct'], $test['questions']);
        // answers already locked question by question win over the submitted list
        $locked = valid_id($visitor) ? ($test['progress'][$visitor] ?? []) : [];
        foreach ($correct as $i => $_) $guesses[$i] = $locked[$i] ?? $guesses[$i] ?? -1;
        if (valid_id($visitor)) $test['progress'][$visitor] = $guesses;
        $score = 0;
        foreach ($correct as $i => $c) if (($guesses[$i] ?? -1) === $c) $score++;
        $entry = ['name' => $name, 'score' => $score, 'at' => time(), 'uid' => valid_id($visitor) ? $visitor : ''];
        $replaced = false;
        if ($entry['uid'] !== '') {
            foreach ($test['results'] as &$r) {
                if (($r['uid'] ?? '') === $entry['uid']) { $r = $entry; $replaced = true; break; }
            }
            unset($r);
        }
        if (!$replaced) $test['results'][] = $entry;
        if (count($test['results']) > 500) array_shift($test['results']);
        return ['own' => false, 'correct' => $correct, 'score' => $score, 'owner' => $test['owner'], 'ownerName' => $test['name'], 'first' => !$replaced, 'guesses' => $guesses];
    });
    if (!$outcome) return null;
    if (!$outcome['own']) {
        // a friend who played counts as an invite for the owner
        count_referral($outcome['owner'], $visitor);
        // let the owner know in Telegram
        if ($outcome['first'] && str_starts_with($outcome['owner'], 'tg')) {
            tg('sendMessage', [
                'chat_id' => substr($outcome['owner'], 2),
                'parse_mode' => 'HTML',
                'text' => '🍎 <b>' . esc($name) . '</b> testingizni yechdi: <b>' . $outcome['score'] . '/10</b>' . ($outcome['score'] >= 8 ? ' — sizni juda yaxshi biladi! 🏆' : ''),
                'reply_markup' => ['inline_keyboard' => [[['text' => '📊 Natijalarni ko‘rish', 'web_app' => ['url' => app_url() . '?results=' . $id]]]]],
            ]);
        }
    }
    $results = public_results(db_read()['tests'][$id]);
    $rank = 1;
    foreach ($results as $r) { if ($r['score'] > $outcome['score']) $rank++; }
    return ['score' => $outcome['score'], 'total' => 10, 'correct' => $outcome['correct'], 'guesses' => $outcome['guesses'] ?? null, 'own' => $outcome['own'], 'rank' => $rank, 'results' => $results];
}

// The share picture: Telegram's own copy (file_id) once known, otherwise a
// versioned URL. Telegram remembers a URL that failed once, so the address has
// to change whenever the picture does.
function share_photo(): array {
    $version = substr((string)@md5_file(dirname(__DIR__) . '/share.jpg'), 0, 8);
    $cache = json_decode((string)@file_get_contents(__DIR__ . '/data/share.json'), true) ?: [];
    return [
        'url' => app_url() . 'share.jpg?v=' . $version,
        'file_id' => ($cache['version'] ?? '') === $version ? (string)($cache['file_id'] ?? '') : '',
        'version' => $version,
    ];
}

function remember_share_photo($message, string $version): void {
    $sizes = is_array($message) ? ($message['photo'] ?? []) : [];
    if (!$sizes) return;
    if (!is_dir(__DIR__ . '/data')) mkdir(__DIR__ . '/data', 0700, true);
    file_put_contents(__DIR__ . '/data/share.json', json_encode(['version' => $version, 'file_id' => end($sizes)['file_id']]), LOCK_EX);
}

// ---------- cards: a picture with buttons, sent into any chat ----------
function photo_card(string $caption, array $rows, array $photo): array {
    $file = $photo['file_id'] !== ''
        ? ['photo_file_id' => $photo['file_id']]
        : ['photo_url' => $photo['url'], 'thumbnail_url' => $photo['url'], 'photo_width' => 1280, 'photo_height' => 640];
    return ['type' => 'photo', 'id' => bin2hex(random_bytes(12)), 'caption' => $caption, 'parse_mode' => 'HTML', 'reply_markup' => ['inline_keyboard' => $rows]] + $file;
}

function test_card(string $id, array $test): array {
    $bot = bot_username();
    return photo_card(
        '🌳 <b>' . esc($test['name']) . "ning daraxti</b>\n\n🤝 Do‘stlik testi: meni qanchalik yaxshi bilasiz? 10 ta savolga javob bering va daraxtimga meva qo‘shing! 🍎",
        [
            [['text' => '🍎 Testni yechish', 'url' => test_link($id), 'style' => 'success']],
            [['text' => '🌱 O‘zimga ham daraxt yasash', 'url' => $bot ? "https://t.me/{$bot}?start=ref_{$test['owner']}" : app_url()]],
        ],
        share_photo()
    );
}

function invite_card(string $userId): array {
    $st = start_settings();
    $photo = share_photo();
    // the /start picture (also when the admin replaced it), else the share picture
    if (!empty($st['photo_id'])) $photo = ['file_id' => $st['photo_id'], 'url' => app_url() . 'start.jpg'];
    elseif (!empty($st['photo'])) $photo = ['file_id' => '', 'url' => preg_match('#^https?://#', $st['photo']) ? $st['photo'] : app_url() . $st['photo']];
    return photo_card(
        "🌳 <b>Mening Daraxtim</b>\n\nMen o‘z 3D meva daraxtimni bezayapman — sen ham o‘zingnikini beza! 🍎\n\n❓ 10 ta savol — har bir javob bitta meva\n✨ Bepul",
        [[['text' => '🌳 Daraxt bezash', 'url' => invite_link_for($userId), 'style' => 'success']]],
        $photo
    );
}

// The same card without the parts Telegram might refuse: button colours, cached picture.
function plain_card(array $card): array {
    foreach ($card['reply_markup']['inline_keyboard'] as &$row) foreach ($row as &$button) unset($button['style']);
    unset($row, $button);
    if (isset($card['photo_file_id'])) {
        unset($card['photo_file_id']);
        $url = share_photo()['url'];
        $card += ['photo_url' => $url, 'thumbnail_url' => $url, 'photo_width' => 1280, 'photo_height' => 640];
    }
    return $card;
}

function save_prepared(string $userId, array $card): ?array {
    foreach ([$card, plain_card($card)] as $result) {
        $prepared = tg('savePreparedInlineMessage', ['user_id' => (int)$userId, 'result' => $result, 'allow_user_chats' => true, 'allow_bot_chats' => true, 'allow_group_chats' => true, 'allow_channel_chats' => true]);
        if ($prepared) return ['preparedId' => $prepared['id']];
    }
    return null;
}

// For WebApp.shareMessage inside the app.
function prepare_share(string $id): ?array {
    $tgUser = request_user();
    $test = db_read()['tests'][$id] ?? null;
    return $tgUser && $test ? save_prepared((string)$tgUser['id'], test_card($id, $test)) : null;
}

function prepare_invite(): ?array {
    $tgUser = request_user();
    return $tgUser ? save_prepared((string)$tgUser['id'], invite_card((string)$tgUser['id'])) : null;
}

// "@bot" typed in any chat: the person's newest test, then the invite card.
function answer_inline_query(array $query): void {
    $userId = (string)$query['from']['id'];
    $newest = null;
    foreach (db_read()['tests'] as $id => $test) {
        if ($test['owner'] === 'tg' . $userId && (!$newest || $test['created'] >= $newest[1]['created'])) $newest = [(string)$id, $test];
    }
    $cards = $newest ? [test_card($newest[0], $newest[1])] : [];
    $cards[] = invite_card($userId);
    foreach ([$cards, array_map('plain_card', $cards)] as $results) {
        if (tg('answerInlineQuery', ['inline_query_id' => $query['id'], 'results' => $results, 'is_personal' => true, 'cache_time' => 0])) return;
    }
}

// Opens the chat list, then puts "@bot" into the chosen chat, where the cards appear.
function card_button(string $text): array {
    return ['text' => $text, 'switch_inline_query_chosen_chat' => ['query' => '', 'allow_user_chats' => true, 'allow_group_chats' => true, 'allow_channel_chats' => true]];
}
