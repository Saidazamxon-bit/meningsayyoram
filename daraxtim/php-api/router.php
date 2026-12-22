<?php
// Local development: php -S 127.0.0.1:8787 php-api/router.php
// Serves /api/<route> like the .htaccess rewrite does on the host.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
if (preg_match('#^/api/(.*)$#', $path, $m)) {
    $_GET['route'] = $m[1];
    $_SERVER['SCRIPT_NAME'] = '/api/index.php';
    require __DIR__ . '/index.php';
    return true;
}
http_response_code(404);
echo 'not found';
