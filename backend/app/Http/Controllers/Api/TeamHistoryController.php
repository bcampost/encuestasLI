<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Manager;
use App\Models\TeamHistory;
use Illuminate\Http\Request;

class TeamHistoryController extends Controller
{
    /**
     * GET /api/team-history/{managerId}
     * Regresa la info de equipo + events (para tabla)
     */
    public function showByManager($managerId)
    {
        $manager = Manager::findOrFail($managerId);

        // Como manager_id es UNIQUE, solo existe 1 fila (o ninguna)
        $row = TeamHistory::where('manager_id', $manager->id)->first();

        // Fallback: si no hay fila en team_histories, usar la "foto" del manager
        $lastHire = $row?->last_hire_date ?? $manager->team_last_hire_at ?? null;
        $lastExit = $row?->last_exit_date ?? $manager->team_last_termination_at ?? null;

        $events = [];
        if ($lastHire) {
            $events[] = ['label' => 'Última alta', 'date' => (string) $lastHire];
        }
        if ($lastExit) {
            $events[] = ['label' => 'Última baja', 'date' => (string) $lastExit];
        }

        return response()->json([
            'data' => [
                'manager_id'     => $manager->id,
                'last_hire_date' => $lastHire ? (string) $lastHire : null,
                'last_exit_date' => $lastExit ? (string) $lastExit : null,
                'events'         => $events,
            ],
        ]);
    }

    /**
     * PUT /api/team-history/{managerId}
     * Guarda última alta/baja (UPsert) y genera events
     */
    public function upsertByManager(Request $request, $managerId)
    {
        $manager = Manager::findOrFail($managerId);

        $data = $request->validate([
            'last_hire_date' => ['nullable', 'date'],
            'last_exit_date' => ['nullable', 'date'],
        ]);

        // 1) Guardar en Manager (columnas correctas)
        $manager->team_last_hire_at = $data['last_hire_date'] ?? null;
        $manager->team_last_termination_at = $data['last_exit_date'] ?? null;
        $manager->save();

        // 2) UPsert en team_histories (porque manager_id es UNIQUE)
        $row = TeamHistory::updateOrCreate(
            ['manager_id' => $manager->id],
            [
                'last_hire_date' => $manager->team_last_hire_at,
                'last_exit_date' => $manager->team_last_termination_at,
            ]
        );

        $events = [];
        if ($row->last_hire_date) {
            $events[] = ['label' => 'Última alta', 'date' => (string) $row->last_hire_date];
        }
        if ($row->last_exit_date) {
            $events[] = ['label' => 'Última baja', 'date' => (string) $row->last_exit_date];
        }

        return response()->json([
            'data' => [
                'manager_id'     => $manager->id,
                'last_hire_date' => $row->last_hire_date ? (string) $row->last_hire_date : null,
                'last_exit_date' => $row->last_exit_date ? (string) $row->last_exit_date : null,
                'events'         => $events,
            ],
        ]);
    }
}
