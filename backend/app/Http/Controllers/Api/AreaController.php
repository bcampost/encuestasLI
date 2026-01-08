<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Area;
use Illuminate\Http\Request;

class AreaController extends Controller
{
    public function index()
    {
        return response()->json(['data' => Area::orderBy('nombre')->get()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'nombre' => ['required', 'string', 'min:2', 'max:120', 'unique:areas,nombre'],
            'activa' => ['boolean'],
        ]);

        $area = Area::create($data);
        return response()->json(['data' => $area], 201);
    }

    public function update(Request $request, Area $area)
    {
        $data = $request->validate([
            'nombre' => ['required', 'string', 'min:2', 'max:120', 'unique:areas,nombre,' . $area->id],
            'activa' => ['boolean'],
        ]);

        $area->update($data);
        return response()->json(['data' => $area]);
    }

    public function destroy(Area $area)
    {
        $area->delete();
        return response()->json(['ok' => true]);
    }
}
