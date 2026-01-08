<?php
// backend/app/Http/Controllers/Api/ManagerController.php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Manager;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ManagerController extends Controller
{
    public function index()
    {
        $items = Manager::query()
            ->with(['areas:id,nombre,activa'])
            ->orderByDesc('id')
            ->get(['id', 'nombre', 'email', 'activo']);

        return response()->json(['data' => $items]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre'    => ['required', 'string', 'max:160'],
            'email'     => ['nullable', 'email', 'max:160', 'unique:managers,email'],
            'activo'    => ['sometimes', 'boolean'],
            'area_ids'  => ['required', 'array', 'min:1'],
            'area_ids.*'=> ['integer', 'exists:areas,id'],
        ]);

        $m = Manager::create([
            'nombre' => $data['nombre'],
            'email'  => $data['email'] ?? null,
            'activo' => array_key_exists('activo', $data) ? (bool)$data['activo'] : true,
        ]);

        $m->areas()->sync($data['area_ids']);

        $m->load(['areas:id,nombre,activa']);

        return response()->json(['data' => $m], 201);
    }

    public function show(Manager $manager)
    {
        $manager->load(['areas:id,nombre,activa']);

        return response()->json([
            'data' => $manager->only(['id', 'nombre', 'email', 'activo']) + [
                'areas' => $manager->areas,
            ],
        ]);
    }

    public function update(Request $request, Manager $manager)
    {
        $data = $request->validate([
            'nombre'    => ['required', 'string', 'max:160'],
            'email'     => [
                'nullable',
                'email',
                'max:160',
                Rule::unique('managers', 'email')->ignore($manager->id),
            ],
            'activo'    => ['sometimes', 'boolean'],
            'area_ids'  => ['required', 'array', 'min:1'],
            'area_ids.*'=> ['integer', 'exists:areas,id'],
        ]);

        $manager->update([
            'nombre' => $data['nombre'],
            'email'  => $data['email'] ?? null,
            'activo' => array_key_exists('activo', $data) ? (bool)$data['activo'] : $manager->activo,
        ]);

        $manager->areas()->sync($data['area_ids']);

        $manager->load(['areas:id,nombre,activa']);

        return response()->json(['data' => $manager]);
    }

    public function destroy(Manager $manager)
    {
        $manager->delete();
        return response()->json(['ok' => true]);
    }
}
