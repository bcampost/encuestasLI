<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Evaluation;
use App\Models\EvaluationAnswer;
use App\Models\Question;
use Illuminate\Http\Request;

class EvaluationController extends Controller
{
    public function index(Request $request)
    {
        $q = Evaluation::query()
            ->with([
                'manager:id,nombre,email',
                'answers.question:id,titulo,tipo,activa,report_type,kpi_key,eos_key'
            ])
            ->orderByDesc('id');

        if ($request->filled('manager_id')) {
            $q->where('manager_id', (int)$request->manager_id);
        }

        return response()->json(['data' => $q->get()]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'manager_id' => ['required', 'integer', 'exists:managers,id'],
            'evaluator_name' => ['nullable', 'string', 'max:160'],
            'evaluator_email' => ['nullable', 'email', 'max:160'],

            'answers' => ['required', 'array', 'min:1'],
            'answers.*.question_id' => ['required', 'integer', 'exists:questions,id'],
            'answers.*.rating' => ['nullable', 'integer', 'min:1', 'max:10'],
            'answers.*.text' => ['nullable', 'string'],
        ]);

        $questionIds = collect($data['answers'])->pluck('question_id')->unique()->values()->all();

        $questions = Question::query()
            ->whereIn('id', $questionIds)
            ->get(['id', 'tipo', 'activa']);

        $byId = $questions->keyBy('id');

        foreach ($data['answers'] as $a) {
            $q = $byId->get($a['question_id']);
            if (!$q) return response()->json(['message' => 'Pregunta no encontrada.'], 422);
            if (!$q->activa) return response()->json(['message' => 'Hay preguntas inactivas en la evaluación.'], 422);

            if ($q->tipo === 'rating_1_10') {
                if (!isset($a['rating']) || $a['rating'] === null) {
                    return response()->json(['message' => 'Faltan calificaciones (1–10).'], 422);
                }
            }

            if ($q->tipo === 'open_text') {
                $text = trim((string)($a['text'] ?? ''));
                if ($text === '') {
                    return response()->json(['message' => 'Faltan respuestas abiertas.'], 422);
                }
            }
        }

        $eval = Evaluation::create([
            'manager_id' => $data['manager_id'],
            'evaluator_name' => $data['evaluator_name'] ?? null,
            'evaluator_email' => $data['evaluator_email'] ?? null,
            'status' => 'submitted',
            'submitted_at' => now(),
        ]);

        foreach ($data['answers'] as $a) {
            EvaluationAnswer::create([
                'evaluation_id' => $eval->id,
                'question_id' => $a['question_id'],
                'rating' => $a['rating'] ?? null,
                'text' => $a['text'] ?? null,
            ]);
        }

        return response()->json([
            'data' => $eval->load([
                'manager:id,nombre,email',
                'answers.question:id,titulo,tipo,activa,report_type,kpi_key,eos_key',
            ])
        ], 201);
    }

    public function destroy(Evaluation $evaluation)
    {
        $evaluation->delete();
        return response()->json(['ok' => true]);
    }
}
