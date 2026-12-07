<?php

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/database.php';

function prompt(string $label): string
{
    fwrite(STDOUT, $label);
    $value = fgets(STDIN);
    if ($value === false) {
        throw new RuntimeException('Could not read input from the terminal.');
    }
    return trim($value);
}

$db = database();
$lockName = 'rigifix_app_admin_setup';
$lock = $db->prepare('SELECT GET_LOCK(?, 10)');
$lock->execute([$lockName]);
if ((int) $lock->fetchColumn() !== 1) {
    throw new RuntimeException('Could not acquire the one-time admin setup lock. Try again.');
}

$exitCode = 0;
try {
    $adminCount = (int) $db->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")->fetchColumn();
    $setupCompleted = (int) $db->query('SELECT COUNT(*) FROM admin_setup WHERE id = 1')->fetchColumn();
    if ($adminCount > 0 || $setupCompleted > 0) {
        if ($adminCount > 0 && $setupCompleted === 0) {
            $db->exec('INSERT INTO admin_setup (id) VALUES (1)');
        }
        fwrite(STDERR, "Admin setup has already been completed and cannot be repeated.\n");
        $exitCode = 1;
    } else {
        $name = prompt('Admin full name: ');
        $email = strtolower(prompt('Admin email: '));
        $phone = prompt('Admin phone: ');
        $password = prompt('Admin password (input is visible): ');
        $confirmation = prompt('Confirm admin password: ');

        if ($name === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($password) < 8 || !hash_equals($password, $confirmation)) {
            fwrite(STDERR, "Invalid details. Check the email, required fields, password length, and confirmation.\n");
            $exitCode = 1;
        } else {
            $db->beginTransaction();
            try {
                $existingUser = $db->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
                $existingUser->execute([$email]);
                $userId = $existingUser->fetchColumn();
                if ($userId) {
                    $statement = $db->prepare(
                        "UPDATE users
                         SET full_name = ?, phone = ?, password_hash = ?, role = 'admin'
                         WHERE id = ?"
                    );
                    $statement->execute([$name, $phone, password_hash($password, PASSWORD_DEFAULT), (int) $userId]);
                    $successMessage = 'Existing account promoted to administrator. Sign in through the app with this email and password.';
                } else {
                    $statement = $db->prepare(
                        'INSERT INTO users (full_name, email, phone, password_hash, role)
                         VALUES (?, ?, ?, ?, \'admin\')'
                    );
                    $statement->execute([$name, $email, $phone, password_hash($password, PASSWORD_DEFAULT)]);
                    $successMessage = 'Administrator account created. Sign in through the app with this email and password.';
                }
                $db->exec('INSERT INTO admin_setup (id) VALUES (1)');
                $db->commit();
                fwrite(STDOUT, $successMessage . "\n");
            } catch (Throwable $error) {
                if ($db->inTransaction()) {
                    $db->rollBack();
                }
                throw $error;
            }
        }
    }
} finally {
    $db->prepare('SELECT RELEASE_LOCK(?)')->execute([$lockName]);
}

if ($exitCode !== 0) {
    exit($exitCode);
}
