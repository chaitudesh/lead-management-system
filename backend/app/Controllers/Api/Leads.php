<?php
namespace App\Controllers\Api;

use App\Controllers\BaseController;
use App\Filters\Auth;

class Leads extends BaseController
{
    private function json($data, int $code = 200)
    {
        return $this->response->setStatusCode($code)->setJSON($data);
    }

    /** Ownership rule in one place: Users only see their own leads. */
    private function owned($query)
    {
        if (Auth::$user['role'] !== 'admin') {
            $query->where('l.created_by', Auth::$user['id']);
        }
        return $query;
    }

    private function scoped()
    {
        return $this->owned(db_connect()->table('leads l')
            ->select('l.*, s.name AS status, u.name AS creator')
            ->join('lead_statuses s', 's.id = l.status_id')
            ->join('users u', 'u.id = l.created_by'));
    }

    private function find(int $id): ?array
    {
        return $this->scoped()->where('l.id', $id)->get()->getRowArray();
    }

    private function filtered()
    {
        $q = $this->scoped();
        $search = trim((string) $this->request->getGet('search'));
        if ($search !== '') {
            $q->groupStart()->like('l.name', $search)->orLike('l.phone', $search)->groupEnd();
        }
        if ($status = (int) $this->request->getGet('status_id')) {
            $q->where('l.status_id', $status);
        }
        return $q;
    }

    private function validStatus(int $id): bool
    {
        return db_connect()->table('lead_statuses')->where(['id' => $id, 'is_active' => 1])->countAllResults() > 0;
    }

    /** Shared by create, edit and import. Returns [data, errors]. */
    private function clean(array $in, int $ignoreId = 0): array
    {
        $code = preg_replace('/[\s-]/', '', (string) ($in['country_code'] ?? ''));
        $d = [
            'name' => trim((string) ($in['name'] ?? '')),
            'country_code' => $code === '' ? '' : '+' . ltrim($code, '+'),
            'phone' => preg_replace('/[\s()-]/', '', (string) ($in['phone'] ?? '')),
            'status_id' => (int) ($in['status_id'] ?? 0),
        ];
        $e = [];
        if ($d['name'] === '' || mb_strlen($d['name']) > 100) $e['name'] = 'Name is required (max 100 characters).';
        if (! preg_match('/^\+[1-9]\d{0,3}$/D', $d['country_code'])) $e['country_code'] = 'Enter a valid country code, e.g. +91.';
        if (! preg_match('/^\d{6,15}$/D', $d['phone'])) $e['phone'] = 'Phone must be 6 to 15 digits.';
        if (! $this->validStatus($d['status_id'])) $e['status_id'] = 'Select a valid status.';
        if (! $e && db_connect()->table('leads')->where(['country_code' => $d['country_code'], 'phone' => $d['phone']])
                ->where('id !=', $ignoreId)->countAllResults()) {
            $e['phone'] = 'A lead with this phone number already exists.';
        }
        return [$d, $e];
    }

    public function statuses()
    {
        return $this->json(db_connect()->table('lead_statuses')->where('is_active', 1)->get()->getResultArray());
    }

    public function manageStatuses()
    {
        return $this->json(db_connect()->table('lead_statuses')->orderBy('id')->get()->getResultArray());
    }

    public function createStatus()
    {
        return $this->saveStatus(0);
    }

    public function updateStatus($id)
    {
        return $this->saveStatus((int) $id);
    }

    private function saveStatus(int $id)
    {
        $table = db_connect()->table('lead_statuses');
        if ($id && ! $table->where('id', $id)->countAllResults()) {
            return $this->json(['message' => 'Status not found.'], 404);
        }
        $in = $this->request->getJSON(true) ?? [];
        $d = [
            'name' => trim((string) ($in['name'] ?? '')),
            'is_active' => (int) ($in['is_active'] ?? 1) === 1 ? 1 : 0,
        ];
        if ($d['name'] === '' || mb_strlen($d['name']) > 50) {
            return $this->json(['errors' => ['name' => 'Status name is required (max 50 characters).']], 422);
        }
        if ($table->where('name', $d['name'])->where('id !=', $id)->countAllResults()) {
            return $this->json(['errors' => ['name' => 'A status with this name already exists.']], 422);
        }
        $id ? $table->where('id', $id)->update($d) : $table->insert($d);
        return $this->json(['message' => 'Status saved.'], $id ? 200 : 201);
    }

    public function deleteStatus($id)
    {
        $id = (int) $id;
        $db = db_connect();
        $table = $db->table('lead_statuses');
        if (! $table->where('id', $id)->countAllResults()) {
            return $this->json(['message' => 'Status not found.'], 404);
        }
        $references = $db->table('leads')->where('status_id', $id)->countAllResults()
            + $db->table('lead_updates')->where('status_id', $id)->countAllResults();
        if ($references) {
            return $this->json(['message' => 'This status is in use. Deactivate it instead of deleting it.'], 422);
        }
        $table->where('id', $id)->delete();
        return $this->json(['message' => 'Status deleted.']);
    }

    public function index()
    {
        $page = max(1, (int) $this->request->getGet('page'));
        $per = min(100, max(1, (int) ($this->request->getGet('per_page') ?: 10)));
        $q = $this->filtered();
        $total = $q->countAllResults(false);
        $rows = $q->orderBy('l.id', 'DESC')->limit($per, ($page - 1) * $per)->get()->getResultArray();

        return $this->json(['data' => $rows, 'meta' => [
            'current_page' => $page, 'per_page' => $per,
            'total' => $total, 'total_pages' => (int) ceil($total / $per),
        ]]);
    }

    public function show($id)
    {
        if (! $lead = $this->find((int) $id)) return $this->json(['message' => 'Lead not found.'], 404);
        $lead['history'] = db_connect()->table('lead_updates h')
            ->select('h.*, s.name AS status, u.name AS user')
            ->join('lead_statuses s', 's.id = h.status_id')
            ->join('users u', 'u.id = h.created_by')
            ->where('h.lead_id', (int) $id)->orderBy('h.id', 'DESC')->get()->getResultArray();
        return $this->json($lead);
    }

    public function create()
    {
        [$d, $e] = $this->clean($this->request->getJSON(true) ?? []);
        if ($e) return $this->json(['errors' => $e], 422);
        $db = db_connect();
        $db->table('leads')->insert($d + ['created_by' => Auth::$user['id']]);
        return $this->json(['id' => $db->insertID()], 201);
    }

    public function update($id)
    {
        if (! $this->find((int) $id)) return $this->json(['message' => 'Lead not found.'], 404);
        [$d, $e] = $this->clean($this->request->getJSON(true) ?? [], (int) $id);
        if ($e) return $this->json(['errors' => $e], 422);
        db_connect()->table('leads')->where('id', (int) $id)->update($d);
        return $this->json(['message' => 'Lead updated.']);
    }

    public function delete($id)
    {
        if (! $this->find((int) $id)) return $this->json(['message' => 'Lead not found.'], 404);
        db_connect()->table('leads')->where('id', (int) $id)->delete();
        return $this->json(['message' => 'Lead deleted.']);
    }

    public function addUpdate($id)
    {
        if (! $this->find((int) $id)) return $this->json(['message' => 'Lead not found.'], 404);
        $in = $this->request->getJSON(true) ?? [];
        $status = (int) ($in['status_id'] ?? 0);
        $message = trim((string) ($in['message'] ?? ''));
        $next = (string) ($in['next_date'] ?? '');
        $e = [];
        if (! $this->validStatus($status)) $e['status_id'] = 'Select a valid status.';
        if ($message === '') $e['message'] = 'Message is required.';
        $date = \DateTime::createFromFormat('Y-m-d', $next);
        if ($next !== '' && (! $date || $date->format('Y-m-d') !== $next)) $e['next_date'] = 'Invalid date.';
        if ($e) return $this->json(['errors' => $e], 422);

        $db = db_connect();
        $db->transStart();
        $db->table('lead_updates')->insert([
            'lead_id' => (int) $id, 'status_id' => $status, 'message' => $message,
            'next_date' => $next ?: null, 'created_by' => Auth::$user['id'],
        ]);
        $db->table('leads')->where('id', (int) $id)
            ->set('status_id', $status)->set('updated_at', 'NOW()', false)->update();
        $db->transComplete();
        return $this->json(['message' => 'Update added.'], 201);
    }

    public function dashboard()
    {
        $counts = $this->owned(db_connect()->table('leads l')
            ->select('s.name AS status, COUNT(*) AS total', false)
            ->join('lead_statuses s', 's.id = l.status_id')
            ->groupBy('s.id, s.name'))->get()->getResultArray();
        $recent = $this->scoped()->orderBy('l.updated_at', 'DESC')->limit(5)->get()->getResultArray();
        // only the latest history entry of each lead decides its next follow-up
        $upcoming = $this->scoped()->select('h.next_date')
            ->join('lead_updates h', 'h.lead_id = l.id AND h.id = (SELECT MAX(id) FROM lead_updates WHERE lead_id = l.id)', 'inner', false)
            ->where('h.next_date >=', date('Y-m-d'))->orderBy('h.next_date')->limit(5)->get()->getResultArray();

        return $this->json([
            'total' => array_sum(array_column($counts, 'total')),
            'by_status' => $counts, 'recent' => $recent, 'upcoming' => $upcoming,
        ]);
    }

    public function export()
    {
        $out = fopen('php://temp', 'r+');
        fputcsv($out, ['name', 'country_code', 'phone', 'status', 'creator', 'created_at']);
        foreach ($this->filtered()->orderBy('l.id')->get()->getResultArray() as $r) {
            // stop spreadsheet apps from running a name as a formula
            $name = preg_match('/^[=+\-@]/', $r['name']) ? "'" . $r['name'] : $r['name'];
            fputcsv($out, [$name, $r['country_code'], $r['phone'], $r['status'], $r['creator'], $r['created_at']]);
        }
        rewind($out);
        return $this->response->download('leads.csv', stream_get_contents($out));
    }

    public function import()
    {
        $file = $this->request->getFile('file');
        if (! $file || ! $file->isValid() || strtolower($file->getClientExtension()) !== 'csv' || $file->getSize() > 2097152) {
            return $this->json(['message' => 'Upload a CSV file up to 2 MB.'], 422);
        }
        $csv = fopen($file->getTempName(), 'r');
        $head = array_map(static fn ($h) => strtolower(trim((string) $h, " \t\xEF\xBB\xBF")), fgetcsv($csv) ?: []);
        if ($missing = array_diff(['name', 'country_code', 'phone', 'status'], $head)) {
            return $this->json(['message' => 'Missing columns: ' . implode(', ', $missing)], 422);
        }
        $db = db_connect();
        $map = [];
        foreach ($db->table('lead_statuses')->where('is_active', 1)->get()->getResultArray() as $s) {
            $map[strtolower($s['name'])] = $s['id'];
        }
        $ok = 0;
        $errors = [];
        for ($row = 2; ($line = fgetcsv($csv)) !== false; $row++) {
            if ($line === [null]) continue;
            if (count($line) !== count($head)) {
                $errors[] = ['row' => $row, 'errors' => ['Wrong number of columns.']];
                continue;
            }
            $in = array_combine($head, $line);
            $in['status_id'] = $map[strtolower(trim($in['status']))] ?? 0;
            [$d, $e] = $this->clean($in);
            if ($e) {
                $errors[] = ['row' => $row, 'errors' => array_values($e)];
                continue;
            }
            $db->table('leads')->insert($d + ['created_by' => Auth::$user['id']]);
            $ok++;
        }
        return $this->json(['imported' => $ok, 'failed' => count($errors), 'errors' => $errors]);
    }
}
