<?php

require_once __DIR__ . '/database.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Authorization, Content-Type');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond($data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function readInput(): array
{
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        respond(['error' => 'Request body must be valid JSON.'], 400);
    }
    return $input;
}

function requireMethod(string $method): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        header('Allow: ' . $method . ', OPTIONS');
        respond(['error' => 'Method not allowed.'], 405);
    }
}

function createToken(PDO $db, int $userId): string
{
    global $config;
    $token = bin2hex(random_bytes(32));
    $expires = (new DateTimeImmutable())
        ->modify('+' . (int) $config['token_lifetime_days'] . ' days')
        ->format('Y-m-d H:i:s');
    $statement = $db->prepare(
        'INSERT INTO api_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
    );
    $statement->execute([$userId, hash('sha256', $token), $expires]);
    return $token;
}

function publicUser(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['full_name'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'role' => $row['role'],
    ];
}

function requireUser(PDO $db): array
{
    $header = authorizationHeader();
    if (!preg_match('/^Bearer ([a-f0-9]{64})$/i', $header, $matches)) {
        respond(['error' => 'Please sign in to continue.'], 401);
    }
    $statement = $db->prepare(
        'SELECT p.id, p.full_name, p.email, p.phone, p.role, t.token_hash
         FROM api_tokens t
         JOIN users p ON p.id = t.user_id
         WHERE t.token_hash = ? AND t.expires_at > NOW()
         LIMIT 1'
    );
    $statement->execute([hash('sha256', $matches[1])]);
    $user = $statement->fetch();
    if (!$user) {
        respond(['error' => 'Your session has expired. Please sign in again.'], 401);
    }
    return $user;
}

function requireAdmin(array $user): void
{
    if ($user['role'] !== 'admin') {
        respond(['error' => 'Only an administrator can perform this action.'], 403);
    }
}

function authorizationHeader(): string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if ($header !== '' || !function_exists('getallheaders')) {
        return $header;
    }
    foreach (getallheaders() as $name => $value) {
        if (strtolower($name) === 'authorization') {
            return $value;
        }
    }
    return '';
}

function listRepairs(PDO $db, array $user): array
{
    if ($user['role'] === 'admin') {
        $statement = $db->query(
            'SELECT id, ticket_number, service_name, device, issue, admin_note, customer_name, phone, status, created_at
             FROM repair_requests ORDER BY created_at DESC'
        );
    } else {
        $statement = $db->prepare(
            'SELECT id, ticket_number, service_name, device, issue, admin_note, customer_name, phone, status, created_at
             FROM repair_requests WHERE user_id = ? ORDER BY created_at DESC'
        );
        $statement->execute([(int) $user['id']]);
    }
    $repairs = $statement->fetchAll();
    if (!$repairs) {
        return [];
    }

    $ids = array_column($repairs, 'id');
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $historyStatement = $db->prepare(
        "SELECT id, repair_id, new_status, note, created_at
         FROM repair_status_history
         WHERE repair_id IN ($placeholders)
         ORDER BY created_at DESC"
    );
    $historyStatement->execute($ids);
    $historyByRepair = [];
    foreach ($historyStatement->fetchAll() as $entry) {
        $repairId = (int) $entry['repair_id'];
        if (!isset($historyByRepair[$repairId])) {
            $historyByRepair[$repairId] = [];
        }
        if (count($historyByRepair[$repairId]) < 3) {
            $historyByRepair[$repairId][] = $entry;
        }
    }

    foreach ($repairs as &$repair) {
        $repair['id'] = (int) $repair['id'];
        $repair['ticket'] = $repair['ticket_number'];
        $repair['service'] = $repair['service_name'];
        $repair['created'] = date('n/j/Y', strtotime($repair['created_at']));
        $repair['history'] = $historyByRepair[(int) $repair['id']] ?? [];
    }
    unset($repair);
    return $repairs;
}

try {
    $db = database();
    $route = trim($_GET['route'] ?? '', '/');
    $method = $_SERVER['REQUEST_METHOD'];

    if ($route === 'health' && $method === 'GET') {
        respond(['ok' => true]);
    }

    if ($route === 'services' && $method === 'GET') {
        $statement = $db->query(
            'SELECT id, name, category, icon, description
             FROM service_catalog WHERE active = 1 ORDER BY name'
        );
        respond(['services' => $statement->fetchAll()]);
    }

    if ($route === 'auth/register') {
        requireMethod('POST');
        $input = readInput();
        $name = trim($input['name'] ?? '');
        $email = strtolower(trim($input['email'] ?? ''));
        $phone = trim($input['phone'] ?? '');
        $password = $input['password'] ?? '';
        if ($name === '' || $phone === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || !is_string($password) || strlen($password) < 8) {
            respond(['error' => 'Enter a name, valid email, phone number, and password with at least 8 characters.'], 422);
        }
        $statement = $db->prepare(
            'INSERT INTO users (full_name, email, phone, password_hash) VALUES (?, ?, ?, ?)'
        );
        $db->beginTransaction();
        try {
            $statement->execute([$name, $email, $phone, password_hash($password, PASSWORD_DEFAULT)]);
        } catch (PDOException $error) {
            if ($error->getCode() === '23000') {
                $db->rollBack();
                respond(['error' => 'An account with this email already exists.'], 409);
            }
            throw $error;
        }
        $userId = (int) $db->lastInsertId();
        $user = ['id' => $userId, 'full_name' => $name, 'email' => $email, 'phone' => $phone, 'role' => 'customer'];
        $adminQuery = $db->query("SELECT id FROM users WHERE role = 'admin'");
        $notifyAdmin = $db->prepare(
            'INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)'
        );
        foreach ($adminQuery->fetchAll(PDO::FETCH_COLUMN) as $adminId) {
            $notifyAdmin->execute([
                (int) $adminId,
                'New customer registered',
                $name . ' · ' . $email . ' · ' . $phone,
            ]);
        }
        $db->commit();
        respond(['user' => publicUser($user)], 201);
    }

    if ($route === 'auth/login') {
        requireMethod('POST');
        $input = readInput();
        $email = strtolower(trim($input['email'] ?? ''));
        $password = $input['password'] ?? '';
        $statement = $db->prepare(
            'SELECT id, full_name, email, phone, role, password_hash FROM users WHERE email = ? LIMIT 1'
        );
        $statement->execute([$email]);
        $user = $statement->fetch();
        if (!$user || !is_string($password) || !password_verify($password, $user['password_hash'])) {
            respond(['error' => 'Email or password is incorrect.'], 401);
        }
        respond([
            'user' => publicUser($user),
            'token' => createToken($db, (int) $user['id']),
        ]);
    }

    if ($route === 'auth/reset-password') {
        requireMethod('POST');
        respond(['error' => 'Password reset email is not configured on this XAMPP server.'], 501);
    }

    $user = requireUser($db);

    if ($route === 'auth/me' && $method === 'GET') {
        respond(['user' => publicUser($user)]);
    }

    if ($route === 'admin/customers' && $method === 'GET') {
        requireAdmin($user);
        $statement = $db->query(
            "SELECT id, full_name AS name, email, phone, created_at
             FROM users WHERE role = 'customer' ORDER BY created_at DESC"
        );
        $customers = $statement->fetchAll();
        foreach ($customers as &$customer) {
            $customer['id'] = (int) $customer['id'];
        }
        unset($customer);
        respond(['customers' => $customers]);
    }

    if ($route === 'auth/logout') {
        requireMethod('POST');
        $header = authorizationHeader();
        preg_match('/^Bearer ([a-f0-9]{64})$/i', $header, $matches);
        $statement = $db->prepare('DELETE FROM api_tokens WHERE token_hash = ?');
        $statement->execute([hash('sha256', $matches[1])]);
        respond(['ok' => true]);
    }

    if ($route === 'repairs' && $method === 'GET') {
        respond(['repairs' => listRepairs($db, $user)]);
    }

    if ($route === 'repairs' && $method === 'POST') {
        $input = readInput();
        $service = trim($input['service'] ?? '');
        $device = trim($input['device'] ?? '');
        $issue = trim($input['issue'] ?? '');
        $customer = trim($input['customer'] ?? '');
        $phone = trim($input['phone'] ?? '');
        if ($service === '' || $device === '' || $issue === '' || $customer === '' || $phone === '') {
            respond(['error' => 'Complete all repair request fields.'], 422);
        }

        $db->beginTransaction();
        $serviceStatement = $db->prepare('SELECT id FROM service_catalog WHERE name = ? AND active = 1 LIMIT 1');
        $serviceStatement->execute([$service]);
        $serviceId = $serviceStatement->fetchColumn();
        $insert = $db->prepare(
            "INSERT INTO repair_requests
             (user_id, service_id, service_name, device, issue, customer_name, phone)
             VALUES (?, ?, ?, ?, ?, ?, ?)"
        );
        $insert->execute([(int) $user['id'], $serviceId ?: null, $service, $device, $issue, $customer, $phone]);
        $repairId = (int) $db->lastInsertId();
        $ticket = 'RF-' . date('Ymd') . '-' . str_pad((string) $repairId, 6, '0', STR_PAD_LEFT);
        $db->prepare('UPDATE repair_requests SET ticket_number = ? WHERE id = ?')->execute([$ticket, $repairId]);
        $db->prepare(
            "INSERT INTO repair_status_history (repair_id, changed_by, new_status, note)
             VALUES (?, ?, 'request_received', 'Repair request submitted')"
        )->execute([$repairId, (int) $user['id']]);
        $db->prepare(
            'INSERT INTO notifications (user_id, repair_id, title, message) VALUES (?, ?, ?, ?)'
        )->execute([(int) $user['id'], $repairId, 'Request received', $ticket . ' is now in the repair queue.']);
        $adminQuery = $db->query("SELECT id FROM users WHERE role = 'admin'");
        $notifyAdmin = $db->prepare(
            'INSERT INTO notifications (user_id, repair_id, title, message) VALUES (?, ?, ?, ?)'
        );
        foreach ($adminQuery->fetchAll(PDO::FETCH_COLUMN) as $adminId) {
            $notifyAdmin->execute([(int) $adminId, $repairId, 'New repair request', $ticket . ' · ' . $service . ' · ' . $device]);
        }
        $db->commit();
        respond(['id' => $repairId, 'ticket' => $ticket], 201);
    }

    if ($route === 'repairs/status' && $method === 'POST') {
        requireAdmin($user);
        $input = readInput();
        $repairId = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
        $statusOrder = ['request_received', 'diagnosing', 'in_repair', 'ready_for_pickup', 'completed'];
        $nextStatus = $input['status'] ?? '';
        if (!$repairId || !in_array($nextStatus, $statusOrder, true)) {
            respond(['error' => 'A valid repair and status are required.'], 422);
        }
        $db->beginTransaction();
        $find = $db->prepare('SELECT id, user_id, ticket_number, status FROM repair_requests WHERE id = ? FOR UPDATE');
        $find->execute([$repairId]);
        $repair = $find->fetch();
        if (!$repair) {
            $db->rollBack();
            respond(['error' => 'Repair request not found.'], 404);
        }
        $oldIndex = array_search($repair['status'], $statusOrder, true);
        if ($oldIndex === false || $oldIndex + 1 !== array_search($nextStatus, $statusOrder, true)) {
            $db->rollBack();
            respond(['error' => 'Repair status can only advance one step at a time.'], 409);
        }
        $db->prepare('UPDATE repair_requests SET status = ? WHERE id = ?')->execute([$nextStatus, $repairId]);
        $noteByStatus = [
            'diagnosing' => 'A technician is checking your device.',
            'in_repair' => 'Work is underway on your repair.',
            'ready_for_pickup' => 'Your repair is complete and ready.',
            'completed' => 'Your device has been returned.',
        ];
        $labels = [
            'diagnosing' => 'Diagnosing',
            'in_repair' => 'In repair',
            'ready_for_pickup' => 'Ready for pickup',
            'completed' => 'Completed',
        ];
        $db->prepare(
            'INSERT INTO repair_status_history (repair_id, changed_by, old_status, new_status, note)
             VALUES (?, ?, ?, ?, ?)'
        )->execute([$repairId, (int) $user['id'], $repair['status'], $nextStatus, $noteByStatus[$nextStatus]]);
        $db->prepare(
            'INSERT INTO notifications (user_id, repair_id, title, message) VALUES (?, ?, ?, ?)'
        )->execute([
            (int) $repair['user_id'],
            $repairId,
            'Repair ' . strtolower($labels[$nextStatus]),
            $repair['ticket_number'] . ': ' . $noteByStatus[$nextStatus],
        ]);
        $db->commit();
        respond(['ok' => true]);
    }

    if ($route === 'repairs/feedback') {
        requireMethod('POST');
        requireAdmin($user);
        $input = readInput();
        $repairId = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
        $feedback = $input['feedback'] ?? null;
        if (!$repairId || !is_string($feedback)) {
            respond(['error' => 'A valid repair and feedback message are required.'], 422);
        }
        $feedback = trim($feedback);
        $feedbackLength = preg_match_all('/./us', $feedback);
        if ($feedbackLength === false || $feedbackLength === 0 || $feedbackLength > 2000) {
            respond(['error' => 'Feedback must contain 1 to 2000 characters.'], 422);
        }

        $db->beginTransaction();
        $find = $db->prepare('SELECT id, user_id, ticket_number FROM repair_requests WHERE id = ? FOR UPDATE');
        $find->execute([$repairId]);
        $repair = $find->fetch();
        if (!$repair) {
            $db->rollBack();
            respond(['error' => 'Repair request not found.'], 404);
        }
        $db->prepare('UPDATE repair_requests SET admin_note = ? WHERE id = ?')
            ->execute([$feedback, $repairId]);
        $ticket = $repair['ticket_number'] ?: 'Repair #' . $repairId;
        $db->prepare(
            'INSERT INTO notifications (user_id, repair_id, title, message) VALUES (?, ?, ?, ?)'
        )->execute([
            (int) $repair['user_id'],
            $repairId,
            'Feedback on your repair',
            $ticket . ': ' . $feedback,
        ]);
        $db->commit();
        respond(['ok' => true, 'admin_note' => $feedback]);
    }

    if ($route === 'notifications' && $method === 'GET') {
        $statement = $db->prepare(
            'SELECT id, repair_id, title, message, read_at, created_at
             FROM notifications WHERE user_id = ? ORDER BY created_at DESC'
        );
        $statement->execute([(int) $user['id']]);
        respond(['notifications' => $statement->fetchAll()]);
    }

    if ($route === 'notifications/read' && $method === 'POST') {
        $db->prepare(
            'UPDATE notifications SET read_at = NOW() WHERE user_id = ? AND read_at IS NULL'
        )->execute([(int) $user['id']]);
        respond(['ok' => true]);
    }

    respond(['error' => 'Endpoint not found.'], 404);
} catch (Throwable $error) {
    if (isset($db) && $db instanceof PDO && $db->inTransaction()) {
        $db->rollBack();
    }
    error_log($error->__toString());
    respond(['error' => 'The server could not complete the request. Check the PHP and MySQL server logs.'], 500);
}
