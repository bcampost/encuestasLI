<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\QuestionController;
use App\Http\Controllers\Api\AreaController;
use App\Http\Controllers\Api\ManagerController;
use App\Http\Controllers\Api\EvaluationController;
use App\Http\Controllers\Api\RockController;
use App\Http\Controllers\Api\TeamHistoryController;

Route::get('/ping', function () {
    return response()->json(['ok' => true, 'message' => 'pong']);
});

/* =========================
   QUESTIONS
========================= */
Route::get('/questions', [QuestionController::class, 'index']);
Route::post('/questions', [QuestionController::class, 'store']);
Route::put('/questions/{question}', [QuestionController::class, 'update']);
Route::delete('/questions/{question}', [QuestionController::class, 'destroy']);

/* =========================
   AREAS
========================= */
Route::get('/areas', [AreaController::class, 'index']);
Route::post('/areas', [AreaController::class, 'store']);
Route::put('/areas/{area}', [AreaController::class, 'update']);
Route::delete('/areas/{area}', [AreaController::class, 'destroy']);

/* =========================
   MANAGERS
========================= */
Route::get('/managers', [ManagerController::class, 'index']);
Route::post('/managers', [ManagerController::class, 'store']);
Route::put('/managers/{manager}', [ManagerController::class, 'update']);
Route::delete('/managers/{manager}', [ManagerController::class, 'destroy']);

/* =========================
   EVALUATIONS
========================= */
Route::get('/evaluations', [EvaluationController::class, 'index']);
Route::post('/evaluations', [EvaluationController::class, 'store']);
Route::delete('/evaluations/{evaluation}', [EvaluationController::class, 'destroy']);

/* =========================
   ROCKS
========================= */
Route::get('/rocks', [RockController::class, 'index']);
Route::post('/rocks', [RockController::class, 'store']);
Route::put('/rocks/{rock}', [RockController::class, 'update']);
Route::delete('/rocks/{rock}', [RockController::class, 'destroy']);

/* =========================
   TEAM HISTORY (EQUIPO)
   ✅ una sola forma y sin duplicados
========================= */

Route::get('team-history/{managerId}', [TeamHistoryController::class, 'showByManager']);
Route::put('team-history/{managerId}', [TeamHistoryController::class, 'upsertByManager']);