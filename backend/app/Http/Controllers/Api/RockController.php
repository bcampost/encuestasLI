<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Rock;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RockController extends Controller
{
    public function index(Request $request)
    {
        $q = Rock::query()->orderByDesc('id');

        if ($request->filled('manager_id')) {
            $q->where('manager_id', (int)$request->manager_id);
        }

        if ($request->has('es_q_anterior')) {
            $q->where('es_q_anterior', filter_var($request->es_q_anterior, FILTER_VALIDATE_BOOLEAN));
        }

        return response()->json(['data' => $q->get()]);
    }

    public function store(Request $request)
    {
        $data = $this->validatePayload($request, true);
        $rock = Rock::create($data);
        return response()->json(['data' => $rock], 201);
    }

    public function update(Request $request, Rock $rock)
    {
        $data = $this->validatePayload($request, false);
        $rock->update($data);
        return response()->json(['data' => $rock->fresh()]);
    }

    public function destroy(Rock $rock)
    {
        $rock->delete();
        return response()->json(['ok' => true]);
    }

    private function validatePayload(Request $request, bool $isCreate): array
    {
        // Normaliza status si viene con etiquetas
        $status = $request->input('status');
        if (is_string($status)) {
            $s = mb_strtolower(trim($status));
            if ($s === 'cumplió' || $s === 'cumplio') $request->merge(['status' => 'cumplio']);
            if ($s === 'no cumplió' || $s === 'no cumplio' || $s === 'nocumplio' || $s === 'no_cumplio') {
                $request->merge(['status' => 'no_cumplio']);
            }
        }

        $rules = [
            'nombre' => ['required', 'string', 'max:255'],
            'anio' => ['required', 'integer', 'min:2000', 'max:2100'],
            'quarter' => ['required', Rule::in(['Q1','Q2','Q3','Q4'])],
            'status' => ['required', Rule::in(['cumplio','no_cumplio'])],
            'es_q_anterior' => ['required', 'boolean'],
        ];

        if ($isCreate) {
            $rules['manager_id'] = ['required', 'integer', 'exists:managers,id'];
        } else {
            // en update lo permitimos pero no obligatorio
            $rules['manager_id'] = ['sometimes', 'integer', 'exists:managers,id'];
        }

        return $request->validate($rules);
    }
}
