<?php
namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\Auth as AuthFilter;

class Auth extends BaseController
{
    public function login()
    {
        $in = $this->request->getJSON(true) ?? [];
        $users = db_connect()->table('users');
        $user = $users->where('email', (string) ($in['email'] ?? ''))->get()->getRowArray();

        if (! $user || ! $user['is_active'] || ! password_verify((string) ($in['password'] ?? ''), $user['password'])) {
            return $this->response->setStatusCode(401)->setJSON(['message' => 'Invalid email or password.']);
        }
        $token = bin2hex(random_bytes(32));
        $users->where('id', $user['id'])->update([
            'api_token' => hash('sha256', $token),
            'token_expires_at' => date('Y-m-d H:i:s', time() + 28800),
        ]);
        return $this->response->setJSON([
            'token' => $token,
            'user' => ['id' => (int) $user['id'], 'name' => $user['name'], 'role' => $user['role']],
        ]);
    }

    public function logout()
    {
        db_connect()->table('users')->where('id', AuthFilter::$user['id'])->update(['api_token' => null]);
        return $this->response->setJSON(['message' => 'Logged out.']);
    }
}
