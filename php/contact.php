<?php
/**
 * Contact form endpoint (PHP 8, no framework, no database, no e-mail sending).
 *
 *  GET  /contact.php?token=1  -> {"ts": "<base64(timestamp)>.<hmac-sha256>"} (Cache-Control: no-store)
 *  POST /contact.php          -> validates, applies anti-spam, stores the message,
 *                                303 redirect to /<lang>/contact.html?status=<code>#status-<code>
 *                                (<code> = sent|invalid|spam|limit|error)
 *  anything else              -> 405
 *
 * Storage (HTTP access denied by private-data/.htaccess):
 *  private-data/secret.php      random 32-byte secret, created on first use
 *  private-data/messages.jsonl  one JSON object per line; rotated at 1 MB (max. 5 archived files)
 *  private-data/rl-<hash>.json  rate-limit timestamps per sha256(ip or IPv6 /64 + secret); deleted after 1 day
 *  private-data/rl-global.json  site-wide limit (all visitors together)
 *
 * Cross-site posts (Sec-Fetch-Site: cross-site, or an Origin of another host) are rejected (review R-04).
 *
 * User input is never echoed back.
 */

declare(strict_types=1);

const DATA_DIR       = __DIR__ . '/private-data';
const LANGS          = ['kk', 'ru', 'en'];
const TOKEN_MIN_AGE  = 3;          // seconds
const TOKEN_MAX_AGE  = 7200;       // 2 hours
const RL_WINDOW      = 600;        // 10 minutes
const RL_MAX         = 3;          // messages per window with a valid token
const RL_MAX_NOTOKEN = 1;          // stricter limit when no token was sent (JavaScript off)
const MAX_FILE_BYTES = 1048576;    // rotate messages.jsonl at 1 MB
const MAX_ARCHIVES   = 5;          // keep at most 5 rotated files (≈ 6 MB in total)
const GLOBAL_WINDOW  = 3600;       // site-wide limit: ...
const GLOBAL_MAX     = 30;         // ... 30 messages per hour from all visitors together
const RL_FILE_TTL    = 86400;      // rate-limit files older than 1 day are deleted

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('X-Frame-Options: DENY');

/** Create the private folder (if needed) and return the signing secret. */
function get_secret(): string
{
    if (!is_dir(DATA_DIR) && !@mkdir(DATA_DIR, 0700, true) && !is_dir(DATA_DIR)) {
        throw new RuntimeException('cannot create data dir');
    }
    $file = DATA_DIR . '/secret.php';
    if (!is_file($file)) {
        $secret = bin2hex(random_bytes(32));
        $fh = @fopen($file, 'x'); // fails if another request created it meanwhile
        if ($fh !== false) {
            fwrite($fh, "<?php\n// Generated automatically. Do not commit or share.\nreturn '" . $secret . "';\n");
            fclose($fh);
            @chmod($file, 0600);
        } else {
            usleep(100000);
        }
    }
    $secret = @include $file;
    if (!is_string($secret) || strlen($secret) !== 64) {
        throw new RuntimeException('invalid secret');
    }
    return $secret;
}

function make_token(string $secret): string
{
    $ts = (string) time();
    return base64_encode($ts) . '.' . hash_hmac('sha256', $ts, $secret);
}

/** Returns 'ok', 'missing' or 'bad' (bad signature, too fast or too old). */
function check_token(string $token, string $secret): string
{
    if ($token === '') {
        return 'missing';
    }
    $parts = explode('.', $token);
    if (count($parts) !== 2) {
        return 'bad';
    }
    $ts = base64_decode($parts[0], true);
    if ($ts === false || !ctype_digit($ts)) {
        return 'bad';
    }
    if (!hash_equals(hash_hmac('sha256', $ts, $secret), $parts[1])) {
        return 'bad';
    }
    $age = time() - (int) $ts;
    return ($age >= TOKEN_MIN_AGE && $age <= TOKEN_MAX_AGE) ? 'ok' : 'bad';
}

function redirect_status(string $lang, string $status): void
{
    header('Cache-Control: no-store');
    // The fragment lets the static page show the matching message via CSS :target when JavaScript is off.
    header('Location: /' . $lang . '/contact.html?status=' . $status . '#status-' . $status, true, 303);
    exit;
}

/** Read a POST field as a trimmed string (arrays and invalid UTF-8 become null). */
function field(string $name): ?string
{
    $v = $_POST[$name] ?? '';
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) {
        return null;
    }
    return trim(str_replace("\r\n", "\n", $v));
}

function length_ok(string $v, int $min, int $max): bool
{
    $len = mb_strlen($v, 'UTF-8');
    return $len >= $min && $len <= $max;
}

/** Control characters: none at all in single-line fields; only \n and \t allowed in the message. */
function has_control_chars(string $v, bool $multiline): bool
{
    $pattern = $multiline ? '/[\x00-\x08\x0B-\x1F\x7F\x{80}-\x{9F}]/u' : '/[\x00-\x1F\x7F\x{80}-\x{9F}]/u';
    return preg_match($pattern, $v) !== 0;
}

function contact_ok(string $v): bool
{
    if (preg_match('/^@[A-Za-z0-9_]{5,32}$/', $v)) {
        return true; // Telegram username
    }
    return filter_var($v, FILTER_VALIDATE_EMAIL) !== false;
}

/** Rate-limit key: the IPv4 address, or the /64 network of an IPv6 address (one home network = one key). */
function client_key(): string
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    $bin = @inet_pton($ip);
    if ($bin !== false && strlen($bin) === 16) {
        return 'v6:' . bin2hex(substr($bin, 0, 8));
    }
    return $ip;
}

/** True when the browser says the POST came from another site (CSRF-style abuse of visitors' browsers). */
function is_cross_site(): bool
{
    $site = (string) ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '');
    if ($site === 'cross-site') {
        return true;
    }
    $origin = (string) ($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($origin !== '' && $origin !== 'null') {
        $host = parse_url($origin, PHP_URL_HOST);
        $self = strtolower(preg_replace('/:\d+$/', '', (string) ($_SERVER['HTTP_HOST'] ?? '')));
        return !is_string($host) || strtolower($host) !== $self;
    }
    return false;
}

/** Delete rate-limit files that have not been touched for a day (runs on ~5 % of posts). */
function cleanup_rate_files(): void
{
    if (random_int(1, 20) !== 1) {
        return;
    }
    foreach (glob(DATA_DIR . '/rl-*.json') ?: [] as $f) {
        if (basename($f) !== 'rl-global.json' && @filemtime($f) < time() - RL_FILE_TTL) {
            @unlink($f);
        }
    }
}

/**
 * Sliding-window rate limit stored in one locked file. Returns true if allowed and records the hit.
 */
function rate_limit_allows(string $file, int $max, int $window): bool
{
    $fh = @fopen($file, 'c+');
    if ($fh === false) {
        throw new RuntimeException('cannot open rate-limit file');
    }
    try {
        flock($fh, LOCK_EX);
        $raw = stream_get_contents($fh);
        $list = json_decode($raw === false || $raw === '' ? '[]' : $raw, true);
        $now = time();
        $list = array_values(array_filter(is_array($list) ? $list : [], static fn ($t) => is_int($t) && $t > $now - $window));
        if (count($list) >= $max) {
            return false;
        }
        $list[] = $now;
        ftruncate($fh, 0);
        rewind($fh);
        fwrite($fh, json_encode($list));
        fflush($fh);
        return true;
    } finally {
        flock($fh, LOCK_UN);
        fclose($fh);
    }
}

/** Rotate a full messages file to messages-<UTC time>.jsonl; false if MAX_ARCHIVES is reached. */
function rotate_messages(string $file): bool
{
    if (count(glob(DATA_DIR . '/messages-*.jsonl') ?: []) >= MAX_ARCHIVES) {
        return false;
    }
    return @rename($file, DATA_DIR . '/messages-' . gmdate('Ymd-His') . '.jsonl');
}

/** Append one JSON line with an exclusive lock; rotates the file at 1 MB instead of refusing new messages. */
function store_message(array $record): bool
{
    $line = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n";
    $file = DATA_DIR . '/messages.jsonl';
    $isNew = !is_file($file);
    $fh = @fopen($file, 'ab');
    if ($fh === false) {
        return false;
    }
    if ($isNew) {
        @chmod($file, 0600);
    }
    try {
        if (!flock($fh, LOCK_EX)) {
            return false;
        }
        clearstatcache(true, $file);
        $size = fstat($fh)['size'] ?? 0;
        if ($size + strlen($line) > MAX_FILE_BYTES) {
            flock($fh, LOCK_UN);
            fclose($fh);
            $fh = null;
            return rotate_messages($file) && store_message($record);
        }
        $ok = fwrite($fh, $line) === strlen($line);
        fflush($fh);
        return $ok;
    } finally {
        if ($fh !== null) {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
    }
}

// ------------------------------------------------------------------ request handling

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET' && ($_GET['token'] ?? '') === '1') {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, max-age=0');
    try {
        echo json_encode(['ts' => make_token(get_secret())]);
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['ts' => '']);
    }
    exit;
}

if ($method !== 'POST') {
    http_response_code(405);
    header('Allow: POST');
    header('Content-Type: text/plain; charset=utf-8');
    echo "405 Method Not Allowed\n";
    exit;
}

$lang = $_POST['lang'] ?? '';
if (!is_string($lang) || !in_array($lang, LANGS, true)) {
    redirect_status('en', 'invalid');
}

try {
    // Posts triggered from other websites are not accepted (review R-04).
    if (is_cross_site()) {
        redirect_status($lang, 'spam');
    }

    // Honeypot: real visitors never see or fill this field.
    $honeypot = $_POST['website'] ?? '';
    if (!is_string($honeypot) || $honeypot !== '') {
        redirect_status($lang, 'spam');
    }

    $name    = field('name');
    $contact = field('contact');
    $message = field('message');
    $token   = field('ts');

    if ($name === null || $contact === null || $message === null || $token === null
        || !length_ok($name, 2, 60) || !length_ok($contact, 3, 100) || !length_ok($message, 10, 1000)
        || has_control_chars($name, false) || has_control_chars($contact, false) || has_control_chars($message, true)
        || !contact_ok($contact)) {
        redirect_status($lang, 'invalid');
    }

    $secret = get_secret();
    $tokenState = check_token($token, $secret);
    if ($tokenState === 'bad') {
        redirect_status($lang, 'spam');
    }

    // A missing token is allowed so the form works without JavaScript (FR-11), but such posts get the stricter limit.
    cleanup_rate_files();
    $perClient = DATA_DIR . '/rl-' . hash('sha256', client_key() . $secret) . '.json';
    if (!rate_limit_allows($perClient, $tokenState === 'ok' ? RL_MAX : RL_MAX_NOTOKEN, RL_WINDOW)
        || !rate_limit_allows(DATA_DIR . '/rl-global.json', GLOBAL_MAX, GLOBAL_WINDOW)) {
        redirect_status($lang, 'limit');
    }

    $stored = store_message([
        'time'    => gmdate('c'),
        'lang'    => $lang,
        'name'    => $name,
        'contact' => $contact,
        'message' => $message,
    ]);
    redirect_status($lang, $stored ? 'sent' : 'error');
} catch (Throwable $e) {
    error_log('contact.php: ' . $e->getMessage());
    redirect_status($lang, 'error');
}
