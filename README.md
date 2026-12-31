# Lead Management System

Needs PHP 8.1+ (intl, mbstring, mysqli), Composer, MySQL 8.

1. `mysql -u root -p < database/schema.sql`
2. `composer create-project codeigniter4/appstarter api`
3. Copy the contents of `backend/app/` into `api/app/` (overwrite Routes.php).
4. In `api/app/Config/Filters.php`, add to `$aliases`: `'auth' => \App\Filters\Auth::class,`
5. Copy `api/env` to `api/.env` and set:

        CI_ENVIRONMENT = development
        database.default.hostname = localhost
        database.default.database = lead_db
        database.default.username = root
        database.default.password = your_password
        database.default.DBDriver = MySQLi

6. `cd api && php spark serve` (http://localhost:8080)

Test logins: admin@example.com / Admin@123, user@example.com / User@123

Send `Authorization: Bearer <token>` (from POST /api/login) on all other requests.

## Frontend

Needs Node 18+. With the API running:

    cd frontend
    npm install
    npm run dev

Open http://localhost:5173. Vite forwards `/api` to port 8080, so no CORS setup is needed in development.

Sample CSV for import:

    name,country_code,phone,status
    Asha Patil,+91,9876543210,New
