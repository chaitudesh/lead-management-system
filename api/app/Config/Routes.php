<?php
/** @var \CodeIgniter\Router\RouteCollection $routes */
$routes->post('api/login', 'Api\Auth::login');

$routes->group('api', ['namespace' => 'App\Controllers\Api', 'filter' => 'auth'], static function ($r) {
    $r->post('logout', 'Auth::logout');
    $r->get('statuses', 'Leads::statuses');
    $r->get('dashboard', 'Leads::dashboard');
    $r->get('leads', 'Leads::index');
    $r->post('leads', 'Leads::create');
    $r->get('leads/(:num)', 'Leads::show/$1');
    $r->put('leads/(:num)', 'Leads::update/$1');
    $r->delete('leads/(:num)', 'Leads::delete/$1');
    $r->post('leads/(:num)/updates', 'Leads::addUpdate/$1');
});
$routes->group('api', ['namespace' => 'App\Controllers\Api', 'filter' => 'auth:admin'], static function ($r) {
    $r->get('leads/export', 'Leads::export');
    $r->post('leads/import', 'Leads::import');
    $r->get('users', 'Users::index');
    $r->post('users', 'Users::create');
    $r->put('users/(:num)', 'Users::update/$1');
    $r->get('statuses/manage', 'Leads::manageStatuses');
    $r->post('statuses', 'Leads::createStatus');
    $r->put('statuses/(:num)', 'Leads::updateStatus/$1');
    $r->delete('statuses/(:num)', 'Leads::deleteStatus/$1');
});
