<?php
namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class Auth implements FilterInterface
{
    public static ?array $user = null;

    public function before(RequestInterface $request, $arguments = null)
    {
        $token = trim(str_replace('Bearer', '', $request->getHeaderLine('Authorization')));
        $user = $token === '' ? null : db_connect()->table('users')
            ->where('api_token', hash('sha256', $token))
            ->where('token_expires_at >', date('Y-m-d H:i:s'))
            ->where('is_active', 1)->get()->getRowArray();

        if (! $user) {
            return service('response')->setStatusCode(401)->setJSON(['message' => 'Please log in.']);
        }
        if (in_array('admin', $arguments ?? [], true) && $user['role'] !== 'admin') {
            return service('response')->setStatusCode(403)->setJSON(['message' => 'Admin access only.']);
        }
        self::$user = $user;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
