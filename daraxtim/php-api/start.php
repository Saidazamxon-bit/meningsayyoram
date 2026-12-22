<?php
// /start message: banner picture, formatted text and coloured buttons.
// Admins change all of it from /panel; premium (custom) emoji are kept as
// message entities, and a premium emoji at the start of a button line
// becomes that button's icon.
declare(strict_types=1);

const BUTTON_STYLES = ['yashil' => 'success', 'green' => 'success', 'qizil' => 'danger', 'red' => 'danger', 'kok' => 'primary', 'ko‘k' => 'primary', "ko'k" => 'primary', 'blue' => 'primary', 'kulrang' => '', 'gray' => '', 'grey' => ''];
const STYLE_NAMES = ['success' => 'yashil', 'danger' => 'qizil', 'primary' => 'ko‘k', '' => 'kulrang'];

// ---------- UTF-16 helpers (Telegram entity offsets count UTF-16 units) ----------
function u16(string $s): string { return mb_convert_encoding($s, 'UTF-16LE', 'UTF-8'); }
function u16_len(string $s): int { return intdiv(strlen(u16($s)), 2); }
function u16_sub(string $s, int $offset, ?int $length = null): string {
    $bin = u16($s);
    $part = $length === null ? substr($bin, $offset * 2) : substr($bin, $offset * 2, $length * 2);
    return mb_convert_encoding($part, 'UTF-8', 'UTF-16LE');
}

// Replace {name} and keep entity offsets right.
function fill_placeholders(string $text, array $entities, string $name): array {
    $needle = '{name}';
    while (($pos = mb_strpos($text, $needle)) !== false) {
        $at = u16_len(mb_substr($text, 0, $pos));
        $delta = u16_len($name) - u16_len($needle);
        $text = mb_substr($text, 0, $pos) . $name . mb_substr($text, $pos + mb_strlen($needle));
        foreach ($entities as &$e) {
            if ($e['offset'] >= $at + u16_len($needle)) $e['offset'] += $delta;
            elseif ($e['offset'] <= $at && $e['offset'] + $e['length'] >= $at + u16_len($needle)) $e['length'] += $delta;
        }
        unset($e);
    }
    return [$text, $entities];
}

// ---------- settings ----------
function default_start(): array {
    return [
        'mode' => 'html',
        'photo' => 'start.jpg',
        'photo_id' => '',
        'text' => implode("\n", [
            '🌳 Salom, <b>{name}</b>!',
            '🍎 <b>Mening Daraxtim</b> — yaqiningiz uchun meva daraxti',
            '━━━━━━━━━━━━━━━━━━',
            '<b>Yaqiningizni qanchalik bilasiz?</b>',
            '',
            '❓ 10 ta savol — 1 daqiqa',
            '🍒 Har bir javob — shoxda bitta meva',
            '🤝 Do‘st taklif qiling — yangi uslublar ochiladi',
            '🖼 Story uchun chiroyli rasm — bepul',
            '',
            '✨ <i>3D daraxt · Bepul</i>',
        ]),
        'entities' => [],
        'buttons' => [
            ['text' => '🌱 Daraxtimni o‘stirish — bepul', 'action' => 'app', 'style' => 'success'],
            ['text' => '🎁 Do‘stlarni taklif qilish', 'action' => 'invite', 'style' => ''],
            ['text' => '🏆 Mening takliflarim', 'action' => 'stats', 'style' => 'danger'],
        ],
    ];
}

function start_settings(): array {
    $saved = db_read()['settings']['start'] ?? [];
    $st = array_merge(default_start(), $saved);
    // Telegram's copy of our own picture is only good while the file is the same
    if (start_photo_version($st) !== ($st['photo_version'] ?? '') && $st['photo'] !== '') $st['photo_id'] = '';
    return $st;
}

function start_photo_version(array $st): string {
    if ($st['photo'] === '' || preg_match('#^https?://#', $st['photo'])) return '';
    return substr((string)@md5_file(dirname(__DIR__) . '/' . $st['photo']), 0, 8);
}

function start_photo_url(array $st): string {
    if ($st['photo'] === '' || preg_match('#^https?://#', $st['photo'])) return $st['photo'];
    return app_url() . $st['photo'] . '?v=' . start_photo_version($st);
}

function save_start(array $changes): void {
    db_update(function (array &$db) use ($changes) {
        $db['settings']['start'] = array_merge($db['settings']['start'] ?? [], $changes);
    });
}

function invite_link_for(string $userId): string {
    $bot = bot_username();
    return $bot ? "https://t.me/{$bot}?start=ref_tg{$userId}" : app_url() . "?ref=tg{$userId}";
}

// ---------- sending ----------
function start_keyboard(array $buttons, string $userId, bool $styled = true): array {
    $rows = [];
    foreach ($buttons as $b) {
        $btn = ['text' => $b['text']];
        $action = $b['action'] ?? 'app';
        if ($action === 'app') $btn['web_app'] = ['url' => app_url()];
        elseif ($action === 'invite') {
            $btn = card_button($b['text']);
        } elseif ($action === 'stats') $btn['callback_data'] = 'me:invites';
        else $btn['url'] = $action;
        if ($styled && !empty($b['style'])) $btn['style'] = $b['style'];
        if ($styled && !empty($b['icon'])) $btn['icon_custom_emoji_id'] = $b['icon'];
        $rows[] = [$btn];
    }
    return ['inline_keyboard' => $rows];
}

function tg_full(string $method, array $body): array {
    global $BOT_TOKEN;
    $ch = curl_init(TG_API . "/bot{$BOT_TOKEN}/{$method}");
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE),
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 25,
    ]);
    $result = json_decode((string)curl_exec($ch), true) ?: ['ok' => false, 'description' => 'no response'];
    curl_close($ch);
    return $result;
}

function send_start($chatId, array $from, ?array $settings = null): void {
    $st = $settings ?? start_settings();
    $name = trim((string)($from['first_name'] ?? '')) ?: 'do‘stim';
    $userId = (string)$from['id'];
    if (($st['mode'] ?? 'html') === 'html') {
        $text = str_replace('{name}', esc($name), $st['text']);
        $format = ['parse_mode' => 'HTML'];
        $entityKey = null;
    } else {
        [$text, $entities] = fill_placeholders((string)$st['text'], $st['entities'] ?? [], $name);
        $format = ['entities' => $entities];
        $entityKey = 'entities';
    }
    $photo = $st['photo_id'] ?: start_photo_url($st);

    // Try the full version first, then fall back step by step so /start
    // always answers: without button colours, without premium emoji, without picture.
    $attempts = [];
    foreach ([true, false] as $styled) {
        foreach ([true, false] as $withCustomEmoji) {
            $attempts[] = [$styled, $withCustomEmoji, $photo !== ''];
        }
    }
    if ($photo !== '') $attempts[] = [false, false, false];
    foreach ($attempts as [$styled, $withCustomEmoji, $withPhoto]) {
        $fmt = $format;
        if ($entityKey && !$withCustomEmoji) $fmt['entities'] = array_values(array_filter($fmt['entities'], fn($e) => ($e['type'] ?? '') !== 'custom_emoji'));
        $markup = start_keyboard($st['buttons'] ?? [], $userId, $styled);
        if ($withPhoto) {
            $body = ['chat_id' => $chatId, 'photo' => $photo, 'caption' => $text, 'reply_markup' => $markup];
            if ($entityKey) $body['caption_entities'] = $fmt['entities']; else $body['parse_mode'] = 'HTML';
            $result = tg_full('sendPhoto', $body);
        } else {
            $body = ['chat_id' => $chatId, 'text' => $text, 'reply_markup' => $markup, 'link_preview_options' => ['is_disabled' => true]] + $fmt;
            $result = tg_full('sendMessage', $body);
        }
        if ($result['ok'] ?? false) {
            // remember Telegram's copy of a picture sent by link
            if ($withPhoto && empty($st['photo_id']) && !empty($result['result']['photo'])) {
                $sizes = $result['result']['photo'];
                save_start(['photo_id' => end($sizes)['file_id'], 'photo_version' => start_photo_version($st)]);
            }
            return;
        }
        error_log('meningdaraxtim start: ' . ($result['description'] ?? ''));
    }
}

// ---------- admin: buttons as text ----------
// One button per line:  <text> | <action> | <colour>
//   action: app (web app) · invite (send a card with buttons) · stats (my invites) · https://link
//   colour: yashil · qizil · ko‘k · kulrang
// A premium emoji at the very start of the line becomes the button icon.
function parse_buttons(string $text, array $entities): array {
    $buttons = [];
    $errors = [];
    $lineStart = 0;
    foreach (explode("\n", $text) as $n => $line) {
        $lineLen = u16_len($line);
        $trimmed = trim($line);
        if ($trimmed !== '') {
            $parts = array_map('trim', explode('|', $line));
            $label = $parts[0];
            $action = strtolower($parts[1] ?? 'app') ?: 'app';
            $colour = mb_strtolower($parts[2] ?? '');
            $icon = '';
            $iconChar = '';
            foreach ($entities as $e) {
                if (($e['type'] ?? '') !== 'custom_emoji') continue;
                if ($e['offset'] < $lineStart || $e['offset'] >= $lineStart + $lineLen) continue;
                $before = trim(u16_sub($line, 0, $e['offset'] - $lineStart));
                if ($before !== '') continue; // only a leading emoji is an icon
                $icon = $e['custom_emoji_id'];
                $iconChar = u16_sub($line, $e['offset'] - $lineStart, $e['length']);
                $label = trim(u16_sub(explode('|', $line)[0], $e['offset'] - $lineStart + $e['length']));
                break;
            }
            if (!in_array($action, ['app', 'invite', 'stats'], true) && !preg_match('#^https?://\S+$#i', $action)) {
                $errors[] = ($n + 1) . '-qator: amal noto‘g‘ri («' . $action . '»)';
            } elseif ($label === '') {
                $errors[] = ($n + 1) . '-qator: tugma matni bo‘sh';
            } elseif ($colour !== '' && !array_key_exists($colour, BUTTON_STYLES)) {
                $errors[] = ($n + 1) . '-qator: rang noma’lum («' . $colour . '»)';
            } else {
                $buttons[] = ['text' => mb_substr($label, 0, 64), 'action' => $action, 'style' => BUTTON_STYLES[$colour] ?? '', 'icon' => $icon, 'icon_char' => $iconChar];
            }
        }
        $lineStart += $lineLen + 1;
    }
    if (!$buttons && !$errors) $errors[] = 'Hech bo‘lmasa bitta tugma kerak';
    return [$buttons, $errors];
}

// Current buttons written back in the same text format (premium icons included),
// so the admin can copy, edit and send it back.
function buttons_as_text(array $buttons): array {
    $text = '';
    $entities = [];
    foreach ($buttons as $b) {
        if ($text !== '') $text .= "\n";
        if (!empty($b['icon']) && !empty($b['icon_char'])) {
            $entities[] = ['type' => 'custom_emoji', 'offset' => u16_len($text), 'length' => u16_len($b['icon_char']), 'custom_emoji_id' => $b['icon']];
            $text .= $b['icon_char'] . ' ';
        }
        $text .= $b['text'] . ' | ' . ($b['action'] ?? 'app') . ' | ' . (STYLE_NAMES[$b['style'] ?? ''] ?? 'kulrang');
    }
    return [$text, $entities];
}

function buttons_help(): string {
    return implode("\n", [
        '🔘 <b>Tugmalarni o‘zgartirish</b>',
        '',
        'Har bir qatorda bitta tugma:',
        '<code>Matn | amal | rang</code>',
        '',
        '<b>amal</b>: <code>app</code> — ilovani ochadi · <code>invite</code> — do‘stga tugmali karta yuboradi · <code>stats</code> — takliflar soni · yoki <code>https://…</code> havola',
        '<b>rang</b>: yashil · qizil · ko‘k · kulrang',
        'Qator boshidagi premium emoji tugma belgisiga aylanadi.',
        '',
        'Hozirgi tugmalar keyingi xabarda — nusxalab, o‘zgartirib yuboring. Bekor qilish: /cancel',
    ]);
}
