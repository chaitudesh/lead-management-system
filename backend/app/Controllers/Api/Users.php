<?php
namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\Auth;

class Users extends BaseController
{
    public function index()
    {
        return $this->response->setJSON(db_connect()->table('users')
            ->select('id, name, email, role, is_active')->orderBy('id')->get()->getResultArray());
    }

    public function create()
    {
        return $this->save(0);
    }

    public function update($id)
    {
        return $this->save((int) $id);
    }

    private function save(int $id)
    {
        $in = $this->request->getJSON(true) ?? [];
        $table = db_connect()->table('users');
        if ($id && ! $table->where('id', $id)->countAllResults()) {
            return $this->response->setStatusCode(404)->setJSON(['message' => 'User not found.']);
        }
        $d = [
            'name' => trim((string) ($in['name'] ?? '')),
            'email' => strtolower(trim((string) ($in['email'] ?? ''))),
            'role' => $in['role'] ?? '',
            'is_active' => empty($in['is_active'] ?? 1) ? 0 : 1,
        ];
        $password = (string) ($in['password'] ?? '');
        $e = [];
        if ($d['name'] === '') $e['name'] = 'Name is required.';
        if (! filter_var($d['email'], FILTER_VALIDATE_EMAIL)) $e['email'] = 'Enter a valid email.';
        elseif ($table->where('email', $d['email'])->where('id !=', $id)->countAllResults()) $e['email'] = 'Email already in use.';
        if (! in_array($d['role'], ['admin', 'user'], true)) $e['role'] = 'Select a role.';
        if ((! $id || $password !== '') && strlen($password) < 8) $e['password'] = 'Use at least 8 characters.';
        if ($id === (int) Auth::$user['id'] && ($d['role'] !== 'admin' || ! $d['is_active'])) {
            $e['role'] = 'You cannot demote or deactivate yourself.';
        }
        if ($e) return $this->response->setStatusCode(422)->setJSON(['errors' => $e]);

        if ($password !== '') $d['password'] = password_hash($password, PASSWORD_DEFAULT);
        $id ? $table->where('id', $id)->update($d) : $table->insert($d);
        return $this->response->setStatusCode($id ? 200 : 201)->setJSON(['message' => 'User saved.']);
    }
}
