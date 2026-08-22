<?php

namespace App\Http\Controllers\Api\V1\Staff;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(
        private ReportService $reportService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $branchId = $request->user()->branch_id;

        return response()->json([
            'success' => true,
            'message' => 'Staff report retrieved successfully.',
            'data' => $this->reportService->getStaffReport($branchId),
        ]);
    }
}
