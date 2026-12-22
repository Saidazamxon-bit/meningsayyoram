<?php
// Mening Daraxtim API + Telegram bot for plain PHP hosting.
// Lives in <app folder>/api/. Routes (see .htaccess):
//   GET  config                -> { botUsername }
//   POST referrals             -> record { referrer, visitor }
//   GET  referrals/<id>        -> { count }
//   POST bot/<secret>          -> Telegram webhook (/start, /panel admin)
//   GET  setup?key=<secret>    -> register webhook, commands and menu button
declare(strict_types=1);

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
require __DIR__ . '/start.php';
require __DIR__ . '/tests.php';
$BOT_TOKEN = (string)($config['bot_token'] ?? '');
$ADMIN_IDS = array_map('strval', $config['admin_ids'] ?? []);
$DATA_FILE = __DIR__ . '/data/db.json';
define('TG_API', rtrim((string)($config['api_base'] ?? 'https://api.telegram.org'), '/'));
$SECRET = substr(hash('sha256', 'hook:' . $BOT_TOKEN), 0, 32);

// ---------- storage ----------
function db_update(callable $fn) {
    global $DATA_FILE;
    if (!is_dir(dirname($DATA_FILE))) mkdir(dirname($DATA_FILE), 0700, true);
    $fp = fopen($DATA_FILE, 'c+');
    flock($fp, LOCK_EX);
    $raw = stream_get_contents($fp);
    $db = json_decode($raw ?: '', true) ?: [];
    $db += ['users' => [], 'referrals' => [], 'counted' => [], 'settings' => [], 'tests' => []];
    $result = $fn($db);
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($db, JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    return $result;
}

function db_read(): array {
    global $DATA_FILE;
    $db = is_file($DATA_FILE) ? (json_decode((string)file_get_contents($DATA_FILE), true) ?: []) : [];
    return $db + ['users' => [], 'referrals' => [], 'counted' => [], 'settings' => [], 'tests' => []];
}

function valid_id($id): bool { return is_string($id) && preg_match('/^[a-z0-9]{3,40}$/i', $id) === 1; }

// Each visitor counts once, for the first person who invited them.
function count_referral($referrer, $visitor): int {
    if (!valid_id($referrer) || !valid_id($visitor) || $referrer === $visitor) return invite_count($referrer);
    return db_update(function (array &$db) use ($referrer, $visitor) {
        if (!isset($db['counted'][$visitor])) {
            $db['counted'][$visitor] = $referrer;
            $db['referrals'][$referrer][] = $visitor;
        }
        return count($db['referrals'][$referrer] ?? []);
    });
}

function invite_count($id): int {
    if (!valid_id($id)) return 0;
    return count(db_read()['referrals'][$id] ?? []);
}

// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
function verify_init_data(string $initData): ?array {
    global $BOT_TOKEN;
    if ($BOT_TOKEN === '' || $initData === '') return null;
    parse_str($initData, $params);
    $hash = $params['hash'] ?? '';
    unset($params['hash']);
    ksort($params);
    $check = implode("\n", array_map(fn($k, $v) => "$k=$v", array_keys($params), $params));
    $secret = hash_hmac('sha256', $BOT_TOKEN, 'WebAppData', true);
    if (!is_string($hash) || !hash_equals(hash_hmac('sha256', $check, $secret), $hash)) return null;
    $user = json_decode($params['user'] ?? 'null', true);
    return is_array($user) ? $user : null;
}

// ---------- Telegram ----------
function tg(string $method, array $body = []) {
    global $BOT_TOKEN;
    if ($BOT_TOKEN === '') return null;
    $ch = curl_init(TG_API . "/bot{$BOT_TOKEN}/{$method}");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 20,
    ]);
    $result = json_decode((string)curl_exec($ch), true);
    curl_close($ch);
    return ($result['ok'] ?? false) ? $result['result'] : null;
}

function bot_username(): string {
    $cache = __DIR__ . '/data/bot.json';
    if (is_file($cache)) {
        $saved = json_decode((string)file_get_contents($cache), true);
        if (!empty($saved['username'])) return $saved['username'];
    }
    $me = tg('getMe');
    if (!empty($me['username'])) {
        if (!is_dir(dirname($cache))) mkdir(dirname($cache), 0700, true);
        file_put_contents($cache, json_encode(['username' => $me['username']]));
        return $me['username'];
    }
    return '';
}

function app_url(): string {
    $https = ($_SERVER['HTTPS'] ?? '') === 'on' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || ($_SERVER['SERVER_PORT'] ?? '') === '443';
    $base = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php')), '/');
    return ($https ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $base . '/';
}

function esc($text): string { return htmlspecialchars((string)$text, ENT_NOQUOTES, 'UTF-8'); }
function is_admin($id): bool { global $ADMIN_IDS; return in_array((string)$id, $ADMIN_IDS, true); }

function panel_keyboard(): array {
    return ['inline_keyboard' => [
        [['text' => '📊 Statistika', 'callback_data' => 'panel:stats'], ['text' => '🏆 Top taklifchilar', 'callback_data' => 'panel:top']],
        [['text' => '✏️ Start xabari', 'callback_data' => 'panel:start'], ['text' => '🔘 Tugmalar', 'callback_data' => 'panel:buttons']],
        [['text' => '👁 Start ko‘rinishi', 'callback_data' => 'panel:preview'], ['text' => '🖼 Rasmsiz', 'callback_data' => 'panel:nophoto']],
        [['text' => '📣 Hammaga xabar', 'callback_data' => 'panel:broadcast'], ['text' => '♻️ Standart start', 'callback_data' => 'panel:reset']],
        [['text' => '🔄 Yangilash', 'callback_data' => 'panel:stats']],
    ]];
}

function stats_text(): string {
    $db = db_read();
    $day = (time() - 86400) * 1000;
    $users = array_values($db['users']);
    $total = array_sum(array_map('count', $db['referrals']));
    $lines = [
        '🛠 <b>Admin panel — Mening Daraxtim</b>', '',
        '👥 Bot foydalanuvchilari: <b>' . count($users) . '</b>',
        '🆕 Oxirgi 24 soatda: <b>' . count(array_filter($users, fn($u) => ($u['joined'] ?? 0) > $day)) . '</b>',
        '🟢 24 soatda faol: <b>' . count(array_filter($users, fn($u) => ($u['seen'] ?? 0) > $day)) . '</b>',
        '🤝 Jami takliflar: <b>' . $total . '</b> (' . count($db['referrals']) . ' kishi taklif qilgan)', '',
        '🔓 Ochilgan uslublar:',
    ];
    foreach ([[1, 'Sakura'], [3, 'Oltin kuz'], [5, 'Qishki archa'], [7, 'Tungi bog‘'], [10, 'Sehrli oltin']] as [$need, $name]) {
        $lines[] = "• {$name} ({$need}): " . count(array_filter($db['referrals'], fn($list) => count($list) >= $need)) . ' kishi';
    }
    return implode("\n", $lines);
}

function top_text(): string {
    $db = db_read();
    $refs = $db['referrals'];
    uasort($refs, fn($a, $b) => count($b) <=> count($a));
    $refs = array_slice($refs, 0, 15, true);
    if (!$refs) return '🏆 Hali hech kim taklif qilmagan.';
    $lines = ['🏆 <b>Top taklifchilar</b>', ''];
    $i = 1;
    foreach ($refs as $id => $list) {
        $user = str_starts_with($id, 'tg') ? ($db['users'][substr($id, 2)] ?? null) : null;
        $label = $user ? (!empty($user['username']) ? '@' . $user['username'] : ($user['name'] ?: $id)) : $id;
        $lines[] = $i++ . '. ' . esc($label) . ' — <b>' . count($list) . '</b>';
    }
    return implode("\n", $lines);
}

function remember_user(array $from): bool {
    return db_update(function (array &$db) use ($from) {
        $id = (string)$from['id'];
        $known = $db['users'][$id] ?? null;
        $now = (int)(microtime(true) * 1000);
        $db['users'][$id] = [
            'name' => trim(($from['first_name'] ?? '') . ' ' . ($from['last_name'] ?? '')),
            'username' => $from['username'] ?? '',
            'joined' => $known['joined'] ?? $now,
            'seen' => $now,
            'state' => $known['state'] ?? '',
        ];
        return $known === null;
    });
}

function set_state(string $id, string $state): void {
    db_update(function (array &$db) use ($id, $state) { if (isset($db['users'][$id])) $db['users'][$id]['state'] = $state; });
}

function finish_response(): void {
    if (function_exists('litespeed_finish_request')) litespeed_finish_request();
    elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
}

// Someone opened a friend's test link in the bot: one tap opens the test.
function send_test_invite($chat, array $test): void {
    $caption = '🌳 <b>' . esc($test['name']) . "ning daraxti</b>\n\n🤝 " . esc($test['name']) . ' sizni do‘stlik testiga chaqirdi: uni qanchalik yaxshi bilasiz? 10 ta savol — har bir to‘g‘ri javob uning daraxtiga meva bo‘lib qo‘shiladi 🍎';
    $markup = ['inline_keyboard' => [[['text' => '🍎 Testni boshlash', 'web_app' => ['url' => app_url() . '?test=' . $test['id']], 'style' => 'success']]]];
    $photo = share_photo();
    $body = ['chat_id' => $chat, 'photo' => $photo['file_id'] ?: $photo['url'], 'caption' => $caption, 'parse_mode' => 'HTML', 'reply_markup' => $markup];
    $sent = tg('sendPhoto', $body);
    if (!$sent) {
        unset($body['reply_markup']['inline_keyboard'][0][0]['style']);
        $sent = tg('sendPhoto', $body);
    }
    if (!$sent && $photo['file_id'] !== '') $sent = tg('sendPhoto', ['photo' => $photo['url']] + $body);
    if ($sent) {
        remember_share_photo($sent, $photo['version']);
        return;
    }
    tg('sendMessage', ['chat_id' => $chat, 'text' => $caption, 'parse_mode' => 'HTML', 'reply_markup' => $body['reply_markup']]);
}

function handle_update(array $update): void {
    if (isset($update['inline_query'])) {
        answer_inline_query($update['inline_query']);
        return;
    }
    if (isset($update['callback_query'])) {
        $q = $update['callback_query'];
        $action = $q['data'] ?? '';
        $chat = $q['message']['chat']['id'];
        $uid = (string)$q['from']['id'];

        // anyone: own invite count
        if ($action === 'me:invites') {
            $count = invite_count('tg' . $uid);
            tg('answerCallbackQuery', ['callback_query_id' => $q['id']]);
            tg('sendMessage', ['chat_id' => $chat, 'parse_mode' => 'HTML', 'text' => implode("\n", [
                "🏆 Sizning havolangiz orqali <b>{$count}</b> ta do‘st kirdi.",
                '',
                'Uslublar: Sakura — 1 · Oltin kuz — 3 · Qishki archa — 5 · Tungi bog‘ — 7 · Sehrli oltin — 10',
                '',
                '🔗 Taklif havolangiz:',
                esc(invite_link_for($uid)),
            ]), 'reply_markup' => ['inline_keyboard' => [[card_button('🎁 Do‘stlarga yuborish')]]]]);
            return;
        }

        if (!is_admin($uid)) { tg('answerCallbackQuery', ['callback_query_id' => $q['id'], 'text' => 'Ruxsat yo‘q']); return; }
        tg('answerCallbackQuery', ['callback_query_id' => $q['id']]);
        remember_user($q['from']);
        $edit = fn($text) => tg('editMessageText', ['chat_id' => $chat, 'message_id' => $q['message']['message_id'], 'text' => $text, 'parse_mode' => 'HTML', 'reply_markup' => panel_keyboard()]);
        if ($action === 'panel:stats') $edit(stats_text());
        elseif ($action === 'panel:top') $edit(top_text());
        elseif ($action === 'panel:broadcast') {
            set_state($uid, 'broadcast');
            tg('sendMessage', ['chat_id' => $chat, 'text' => "📣 Hammaga yuboriladigan xabarni yuboring (matn, rasm yoki video).\nBekor qilish: /cancel"]);
        } elseif ($action === 'panel:start') {
            set_state($uid, 'edit_start');
            tg('sendMessage', ['chat_id' => $chat, 'parse_mode' => 'HTML', 'text' => implode("\n", [
                '✏️ <b>Start xabarini o‘zgartirish</b>',
                '',
                'Yangi xabarni yuboring:',
                '• <b>rasm + izoh</b> — rasm ham, matn ham almashadi',
                '• <b>faqat matn</b> — rasm o‘zgarmaydi, matn almashadi',
                '',
                'Qalin, kursiv, havola va <b>premium emojilar</b> saqlanadi.',
                '<code>{name}</code> — foydalanuvchi ismi bilan almashadi.',
                'Rasm bilan izoh 1024 belgigacha bo‘lishi mumkin.',
                '',
                'Bekor qilish: /cancel',
            ])]);
        } elseif ($action === 'panel:buttons') {
            set_state($uid, 'edit_buttons');
            tg('sendMessage', ['chat_id' => $chat, 'parse_mode' => 'HTML', 'text' => buttons_help()]);
            [$text, $entities] = buttons_as_text(start_settings()['buttons']);
            tg('sendMessage', ['chat_id' => $chat, 'text' => $text, 'entities' => $entities]);
        } elseif ($action === 'panel:preview') {
            send_start($chat, $q['from']);
        } elseif ($action === 'panel:nophoto') {
            save_start(['photo' => '', 'photo_id' => '']);
            tg('sendMessage', ['chat_id' => $chat, 'text' => '🖼 Rasm olib tashlandi. Start xabari endi faqat matn.']);
        } elseif ($action === 'panel:reset') {
            db_update(function (array &$db) { unset($db['settings']['start']); });
            tg('sendMessage', ['chat_id' => $chat, 'text' => '♻️ Start xabari standart holatga qaytarildi.']);
            send_start($chat, $q['from']);
        }
        return;
    }

    $message = $update['message'] ?? null;
    if (!$message || empty($message['from'])) return;
    $chat = $message['chat']['id'];
    $text = $message['text'] ?? '';
    $fromId = (string)$message['from']['id'];
    $state = db_read()['users'][$fromId]['state'] ?? '';
    $isNew = remember_user($message['from']);

    if (is_admin($fromId) && $state !== '') {
        set_state($fromId, '');
        if ($text === '/cancel') { tg('sendMessage', ['chat_id' => $chat, 'text' => 'Bekor qilindi.']); return; }

        if ($state === 'edit_start') {
            $changes = ['mode' => 'entities'];
            if (!empty($message['photo'])) {
                $sizes = $message['photo'];
                $changes += ['photo' => '', 'photo_id' => end($sizes)['file_id'], 'text' => $message['caption'] ?? '', 'entities' => $message['caption_entities'] ?? []];
            } elseif ($text !== '') {
                $changes += ['text' => $text, 'entities' => $message['entities'] ?? []];
            } else {
                tg('sendMessage', ['chat_id' => $chat, 'text' => 'Rasm yoki matn yuboring. Qaytadan: /panel']);
                return;
            }
            $hasPhoto = !empty($changes['photo_id']) || (empty($message['photo']) && (start_settings()['photo_id'] || start_settings()['photo']));
            if ($hasPhoto && u16_len($changes['text']) > 1024) {
                tg('sendMessage', ['chat_id' => $chat, 'text' => '⚠️ Rasm bilan matn 1024 belgidan oshmasligi kerak. Qisqartirib qayta yuboring: /panel']);
                return;
            }
            save_start($changes);
            tg('sendMessage', ['chat_id' => $chat, 'text' => '✅ Start xabari saqlandi. Ko‘rinishi:']);
            send_start($chat, $message['from']);
            return;
        }

        if ($state === 'edit_buttons') {
            [$buttons, $errors] = parse_buttons($text, $message['entities'] ?? []);
            if ($errors) {
                tg('sendMessage', ['chat_id' => $chat, 'text' => "⚠️ Saqlanmadi:\n" . implode("\n", $errors) . "\n\nQaytadan: /panel"]);
                return;
            }
            save_start(['buttons' => $buttons]);
            tg('sendMessage', ['chat_id' => $chat, 'text' => '✅ Tugmalar saqlandi. Ko‘rinishi:']);
            send_start($chat, $message['from']);
            return;
        }

        if ($state === 'broadcast') {
            tg('sendMessage', ['chat_id' => $chat, 'text' => '⏳ Yuborilmoqda…']);
            finish_response();
            ignore_user_abort(true);
            set_time_limit(0);
            $ids = array_keys(db_read()['users']);
            $sent = 0;
            foreach ($ids as $id) {
                if (tg('copyMessage', ['chat_id' => $id, 'from_chat_id' => $chat, 'message_id' => $message['message_id']]) !== null) $sent++;
                usleep(45000); // stay under Telegram limits
            }
            tg('sendMessage', ['chat_id' => $chat, 'text' => "✅ Xabar yuborildi: {$sent} / " . count($ids)]);
            return;
        }
    }

    if (str_starts_with($text, '/panel')) {
        if (!is_admin($fromId)) { tg('sendMessage', ['chat_id' => $chat, 'text' => 'Bu buyruq faqat admin uchun.']); return; }
        tg('sendMessage', ['chat_id' => $chat, 'text' => stats_text(), 'parse_mode' => 'HTML', 'reply_markup' => panel_keyboard()]);
        // show /panel in this admin's command menu (needs the admin to have opened the bot)
        tg('setMyCommands', ['commands' => [['command' => 'start', 'description' => 'Daraxtni o‘stirish'], ['command' => 'panel', 'description' => 'Admin panel']], 'scope' => ['type' => 'chat', 'chat_id' => (int)$fromId]]);
        return;
    }

    if (str_starts_with($text, '/start')) {
        $payload = preg_split('/\s+/', $text)[1] ?? '';
        if (str_starts_with($payload, 'ref_') && $isNew) count_referral(substr($payload, 4), 'tg' . $fromId);
        if (preg_match('/^test_([A-Za-z0-9]{8})$/', $payload, $m) && ($test = get_test($m[1]))) {
            if ($isNew) count_referral($test['owner'], 'tg' . $fromId);
            send_test_invite($chat, $test);
            return;
        }
        send_start($chat, $message['from']);
    }
}

// ---------- routing ----------
function send_json($body, int $status = 200): void {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
}

$route = trim((string)($_GET['route'] ?? ''), '/');
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($route === 'config') {
        send_json(['botUsername' => bot_username()]);
    } elseif ($route === 'referrals' && $method === 'POST') {
        $body = json_decode((string)file_get_contents('php://input'), true) ?: [];
        $auth = preg_replace('/^tma\s+/', '', $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
        $tgUser = verify_init_data((string)$auth);
        $visitor = $tgUser ? 'tg' . $tgUser['id'] : ($body['visitor'] ?? '');
        send_json(['count' => count_referral($body['referrer'] ?? '', $visitor)]);
    } elseif (str_starts_with($route, 'referrals/') && $method === 'GET') {
        send_json(['count' => invite_count(substr($route, strlen('referrals/')))]);
    } elseif ($route === 'invite/prepare' && $method === 'POST') {
        $result = prepare_invite();
        $result ? send_json($result) : send_json(['message' => 'share unavailable'], 422);
    } elseif ($route === 'tests' && $method === 'POST') {
        try {
            send_json(create_test(json_decode((string)file_get_contents('php://input'), true) ?: []));
        } catch (InvalidArgumentException $error) {
            send_json(['message' => 'bad test: ' . $error->getMessage()], 400);
        }
    } elseif (preg_match('#^tests/([A-Za-z0-9]{8})$#', $route, $m) && $method === 'GET') {
        $test = get_test($m[1]);
        $test ? send_json($test) : send_json(['message' => 'not found'], 404);
    } elseif (preg_match('#^tests/([A-Za-z0-9]{8})/guess$#', $route, $m) && $method === 'POST') {
        $result = submit_guess($m[1], json_decode((string)file_get_contents('php://input'), true) ?: []);
        $result ? send_json($result) : send_json(['message' => 'not found'], 404);
    } elseif (preg_match('#^tests/([A-Za-z0-9]{8})/answer$#', $route, $m) && $method === 'POST') {
        $result = answer_question($m[1], json_decode((string)file_get_contents('php://input'), true) ?: []);
        $result ? send_json($result) : send_json(['message' => 'not found'], 404);
    } elseif (preg_match('#^tests/([A-Za-z0-9]{8})/prepare$#', $route, $m) && $method === 'POST') {
        $result = prepare_share($m[1]);
        $result ? send_json($result) : send_json(['message' => 'share unavailable'], 422);
    } elseif ($route === "bot/{$SECRET}" && $method === 'POST') {
        $update = json_decode((string)file_get_contents('php://input'), true) ?: [];
        send_json(['ok' => true]);
        finish_response();
        handle_update($update);
    } elseif ($route === 'setup' && hash_equals($SECRET, (string)($_GET['key'] ?? ''))) {
        $commands = [['command' => 'start', 'description' => 'Daraxtni o‘stirish']];
        $results = [
            'username' => bot_username(),
            'commands' => tg('setMyCommands', ['commands' => $commands]),
            'menu' => tg('setChatMenuButton', ['menu_button' => ['type' => 'web_app', 'text' => 'Daraxtim', 'web_app' => ['url' => app_url()]]]),
            'webhook' => tg('setWebhook', ['url' => app_url() . "api/bot/{$SECRET}", 'allowed_updates' => ['message', 'callback_query', 'inline_query']]),
        ];
        foreach ($ADMIN_IDS as $id) {
            $results["admin_$id"] = tg('setMyCommands', ['commands' => array_merge($commands, [['command' => 'panel', 'description' => 'Admin panel']]), 'scope' => ['type' => 'chat', 'chat_id' => (int)$id]]);
        }
        send_json($results);
    } else {
        send_json(['message' => 'not found'], 404);
    }
} catch (Throwable $error) {
    error_log('meningdaraxtim: ' . $error->getMessage());
    send_json(['message' => 'server error'], 500);
}
