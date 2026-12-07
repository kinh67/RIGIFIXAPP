<?php

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/database.php';

function prompt(string $label, bool $preserveWhitespace = false): string
{
    fwrite(STDOUT, $label);
    $value = fgets(STDIN);
    if ($value === false) {
        throw new RuntimeException('Could not read input from the terminal.');
    }
    return $preserveWhitespace ? rtrim($value, "\r\n") : trim($value);
}

$email = strtolower(prompt('Existing admin email: '));
$password = prompt('New admin password (input is visible): ', true);
$confirmation = prompt('Confirm new admin password (input is visible): ', true);

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8
    || !hash_equals($password, $confirmation)) {
    fwrite(STDERR, "Invalid email, password length, or password confirmation.\n");
    exit(1);
}

$db = database();
$statement = $db->prepare("SELECT id FROM users WHERE email = ? AND role = 'admin' LIMIT 1");
$statement->execute([$email]);
$adminId = $statement->fetchColumn();
if (!$adminId) {
    fwrite(STDERR, "No administrator account exists for that email.\n");
    exit(1);
}

$db->beginTransaction();
try {
    $update = $db->prepare('UPDATE users SET password_hash = ? WHERE id = ? AND role = \'admin\'');
    $update->execute([password_hash($password, PASSWORD_DEFAULT), (int) $adminId]);
    $revokeTokens = $db->prepare('DELETE FROM api_tokens WHERE user_id = ?');
    $revokeTokens->execute([(int) $adminId]);
    $db->commit();
    fwrite(STDOUT, "Admin password updated. Sign in through the app with this email and your new password.\n");
} catch (Throwable $error) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    throw $error;
}
