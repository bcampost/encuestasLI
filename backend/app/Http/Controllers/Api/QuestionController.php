<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class QuestionController extends Controller
{
    private const KPI_KEYS = ['franco', 'lider', 'proactivo', 'efectivo'];

    // ✅ Estas son las filas oficiales del reporte EOS (NO deben cambiar en BD)
    private const EOS_KEYS = [
        'Procesos Definidos / Claros',
        'Roles Definidos en el Equipo',
        'Toma Decisiones Objetivas',
        'Oportunidad de Crecimiento',
        'Reuniones 1 a 1',
        'Juntas de Pulso',
        'Actitud de Servicio',
    ];

    public function index()
    {
        $items = Question::query()
            ->orderByDesc('id')
            ->get([
                'id',
                'titulo',
                'categoria',
                'tipo',
                'activa',
                'report_type',
                'kpi_key',
                'eos_key',
            ]);

        return response()->json(['data' => $items]);
    }

    public function store(Request $request)
    {
        $data = $this->validatePayload($request);

        $q = Question::create($data);
        $q->refresh();

        return response()->json([
            'data' => $this->serialize($q),
        ], 201);
    }

    public function update(Request $request, Question $question)
    {
        $data = $this->validatePayload($request);

        $question->update($data);
        $question->refresh();

        return response()->json([
            'data' => $this->serialize($question),
        ]);
    }

    public function destroy(Question $question)
    {
        $question->delete();
        return response()->json(['ok' => true]);
    }

    private function serialize(Question $q): array
    {
        return [
            'id' => $q->id,
            'titulo' => $q->titulo,
            'categoria' => $q->categoria,
            'tipo' => $q->tipo,
            'activa' => (bool) $q->activa,
            'report_type' => $q->report_type,
            'kpi_key' => $q->kpi_key,
            'eos_key' => $q->eos_key,
        ];
    }

    private function validatePayload(Request $request): array
    {
        $base = $request->validate([
            'titulo' => ['required', 'string', 'max:500'],
            'tipo'   => ['required', Rule::in(['rating_1_10', 'open_text'])],
            'activa' => ['required', 'boolean'],

            // categoría ya NO obligatoria (puede quedar null)
            'categoria' => ['nullable', 'string', 'max:120'],

            // ✅ asignación obligatoria
            'report_type' => ['required', Rule::in(['kpi', 'eos'])],
            'kpi_key'     => ['nullable', 'string', 'max:20'],
            'eos_key'     => ['nullable', 'string', 'max:120'],
        ]);

        $tipo = $base['tipo'];

        // ✅ Si es abierta, siempre va a EOS
        if ($tipo === 'open_text') {
            $base['report_type'] = 'eos';
            $base['kpi_key'] = null;

            $eosRaw = trim((string)($base['eos_key'] ?? ''));
            if ($eosRaw === '') {
                $this->abort422('Para preguntas abiertas debes asignar un EOS.', 'eos_key');
            }

            $base['eos_key'] = $this->resolveEosKeyOrFail($eosRaw);
            return $base;
        }

        // rating_1_10: puede ser KPI o EOS, pero debe ser válido
        if ($base['report_type'] === 'kpi') {
            $kpiKey = trim((string)($base['kpi_key'] ?? ''));
            if ($kpiKey === '' || !in_array($kpiKey, self::KPI_KEYS, true)) {
                $this->abort422('KPI inválido. Selecciona Franco/Líder/Proactivo/Efectivo.', 'kpi_key');
            }
            $base['kpi_key'] = $kpiKey;
            $base['eos_key'] = null;
            return $base;
        }

        if ($base['report_type'] === 'eos') {
            $eosRaw = trim((string)($base['eos_key'] ?? ''));
            if ($eosRaw === '') {
                $this->abort422('Debes seleccionar un EOS.', 'eos_key');
            }
            $base['eos_key'] = $this->resolveEosKeyOrFail($eosRaw);
            $base['kpi_key'] = null;
            return $base;
        }

        $this->abort422('Asignación inválida.', 'report_type');
        return $base;
    }

    private function abort422(string $msg, string $field = 'message'): void
    {
        throw ValidationException::withMessages([
            $field => [$msg],
        ]);
    }

    // =========================
    // ✅ Normalización EOS
    // =========================

    private function norm(string $s): string
    {
        $s = trim(mb_strtolower($s));
        $s = $this->removeAccents($s);
        $s = preg_replace('/\s+/', ' ', $s);
        return $s ?? '';
    }

    private function removeAccents(string $s): string
    {
        // intento con iconv (suele estar en Windows)
        $out = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s);
        return $out !== false ? $out : $s;
    }

    private function resolveEosKeyOrFail(string $raw): string
    {
        $rawN = $this->norm($raw);

        // diccionario normalizado => oficial
        $dict = [];
        foreach (self::EOS_KEYS as $label) {
            $dict[$this->norm($label)] = $label;
        }

        // alias (por si llegan valores cortos o diferentes)
        $alias = [
            'procesos' => 'Procesos Definidos / Claros',
            'proceso definidos / claros' => 'Procesos Definidos / Claros',
            'procesos definidos' => 'Procesos Definidos / Claros',
            'procesos claros' => 'Procesos Definidos / Claros',

            'roles' => 'Roles Definidos en el Equipo',
            'roles definidos' => 'Roles Definidos en el Equipo',

            'toma decisiones' => 'Toma Decisiones Objetivas',
            'decisiones objetivas' => 'Toma Decisiones Objetivas',

            'crecimiento' => 'Oportunidad de Crecimiento',
            'oportunidad crecimiento' => 'Oportunidad de Crecimiento',

            '1 a 1' => 'Reuniones 1 a 1',
            'reuniones 1 a 1' => 'Reuniones 1 a 1',

            'pulso' => 'Juntas de Pulso',
            'juntas pulso' => 'Juntas de Pulso',

            'actitud servicio' => 'Actitud de Servicio',
        ];

        // 1) match exacto
        if (isset($dict[$rawN])) return $dict[$rawN];

        // 2) match alias
        if (isset($alias[$rawN])) return $alias[$rawN];

        // 3) match por contiene
        foreach ($dict as $nk => $official) {
            if ($rawN !== '' && (str_contains($rawN, $nk) || str_contains($nk, $rawN))) {
                return $official;
            }
        }

        $allowed = implode(', ', self::EOS_KEYS);
        $this->abort422("EOS inválido. Debe ser uno de: {$allowed}", 'eos_key');

        return self::EOS_KEYS[0]; // no se usa, solo para cumplir retorno
    }
}
