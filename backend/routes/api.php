<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\SuperAdminController;

use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\MemberController as AdminMemberController;
use App\Http\Controllers\Api\V1\Admin\StaffController as AdminStaffController;
use App\Http\Controllers\Api\V1\Admin\BranchController as AdminBranchController;
use App\Http\Controllers\Api\V1\Admin\PlanController as AdminPlanController;
use App\Http\Controllers\Api\V1\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Api\V1\Admin\AttendanceController as AdminAttendanceController;
use App\Http\Controllers\Api\V1\Admin\NotificationController as AdminNotificationController;
use App\Http\Controllers\Api\V1\Admin\PaymentController as AdminPaymentController;
use App\Http\Controllers\Api\V1\Admin\ArchivedController as AdminArchivedController;
use App\Http\Controllers\Api\V1\NotificationController;

use App\Http\Controllers\Api\V1\Staff\DashboardController as StaffDashboardController;
use App\Http\Controllers\Api\V1\Staff\MemberController as StaffMemberController;
use App\Http\Controllers\Api\V1\Staff\StaffController as StaffStaffController;
use App\Http\Controllers\Api\V1\Staff\AttendanceController as StaffAttendanceController;
use App\Http\Controllers\Api\V1\Staff\ReportController as StaffReportController;
use App\Http\Controllers\Api\V1\Staff\PlanController as StaffPlanController;
use App\Http\Controllers\Api\V1\Staff\PaymentController as StaffPaymentController;

use App\Http\Controllers\Api\V1\Member\DashboardController as MemberDashboardController;
use App\Http\Controllers\Api\V1\Member\ProfileController as MemberProfileController;
use App\Http\Controllers\Api\V1\Member\AttendanceController as MemberAttendanceController;
use App\Http\Controllers\Api\V1\Member\MembershipController as MemberMembershipController;
use App\Http\Controllers\Api\V1\Member\PaymentController as MemberPaymentController;

Route::prefix('v1')->group(function () {

    // Auth Routes (public)
    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/google', [AuthController::class, 'googleLogin']);
        Route::post('/social', [AuthController::class, 'socialLogin']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    // Public branches list (for registration dropdown)
    Route::get('/branches', function () {
        $branches = \App\Models\Branch::select('id', 'name', 'location')->where('status', 'active')->orWhereNull('status')->get();
        return response()->json(['success' => true, 'data' => $branches]);
    });

    // Public active member count (for login pages)
    Route::get('/active-member-count', function () {
        $count = \App\Models\User::where('role', 'member')->whereNull('deleted_at')->count();
        return response()->json(['success' => true, 'data' => ['count' => $count]]);
    });

    // Protected Routes
    Route::middleware(['auth:sanctum'])->group(function () {

        // Auth (authenticated)
        Route::prefix('auth')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/user', [AuthController::class, 'user']);
            Route::put('/profile', [AuthController::class, 'updateProfile']);
            Route::put('/password', [AuthController::class, 'changePassword']);
            Route::post('/profile-image', [AuthController::class, 'uploadProfileImage']);
            Route::delete('/profile-image', [AuthController::class, 'removeProfileImage']);
            Route::post('/validate-google-email', [AuthController::class, 'validateGoogleEmail']);
        });

        // Admin Routes
        Route::prefix('admin')->middleware('role:admin')->group(function () {
            Route::get('/dashboard', [AdminDashboardController::class, 'index']);

            Route::get('/members', [AdminMemberController::class, 'index']);
            Route::post('/members', [AdminMemberController::class, 'store']);
            Route::get('/members/{member}', [AdminMemberController::class, 'show']);
            Route::put('/members/{member}', [AdminMemberController::class, 'update']);
            Route::delete('/members/{member}', [AdminMemberController::class, 'destroy']);

            Route::get('/staff', [AdminStaffController::class, 'index']);
            Route::post('/staff', [AdminStaffController::class, 'store']);
            Route::put('/staff/{staff}', [AdminStaffController::class, 'update']);
            Route::delete('/staff/{staff}', [AdminStaffController::class, 'destroy']);

            Route::get('/branches', [AdminBranchController::class, 'index']);
            Route::post('/branches', [AdminBranchController::class, 'store']);
            Route::get('/branches/{branch}/dashboard', [AdminBranchController::class, 'dashboard']);
            Route::put('/branches/{branch}', [AdminBranchController::class, 'update']);
            Route::delete('/branches/{branch}', [AdminBranchController::class, 'destroy']);

            Route::get('/plans', [AdminPlanController::class, 'index']);
            Route::post('/plans', [AdminPlanController::class, 'store']);
            Route::put('/plans/{plan}', [AdminPlanController::class, 'update']);
            Route::delete('/plans/{plan}', [AdminPlanController::class, 'destroy']);

            Route::get('/attendance', [AdminAttendanceController::class, 'index']);

            // Payment verification routes
            Route::get('/payments', [AdminPaymentController::class, 'index']);
            Route::get('/payments/{payment}', [AdminPaymentController::class, 'show']);
            Route::put('/payments/{payment}/approve', [AdminPaymentController::class, 'approve']);
            Route::put('/payments/{payment}/reject', [AdminPaymentController::class, 'reject']);
            Route::delete('/payments/{payment}', [AdminPaymentController::class, 'destroy']);

            Route::get('/reports', [AdminReportController::class, 'index']);
            Route::get('/notifications', [AdminNotificationController::class, 'index']);

            // Archived users routes
            Route::get('/archived', [AdminArchivedController::class, 'index']);
            Route::get('/archived/stats', [AdminArchivedController::class, 'stats']);
            Route::put('/archived/{id}/restore', [AdminArchivedController::class, 'restore']);
            Route::delete('/archived/{id}/force-delete', [AdminArchivedController::class, 'forceDelete']);

            Route::get('/activity-log', function (\Illuminate\Http\Request $request) {
                $logs = \App\Models\ActivityLog::where('user_id', $request->user()->id)
                    ->latest()
                    ->limit(20)
                    ->get();
                return response()->json(['success' => true, 'data' => $logs]);
            });
        });

        // SuperAdmin Routes (superadmin only)
        Route::prefix('superadmin')->middleware('role:superadmin')->group(function () {
            Route::get('/dashboard', [SuperAdminController::class, 'dashboard']);
            Route::get('/revenue', [SuperAdminController::class, 'revenue']);
            Route::get('/notifications', [SuperAdminController::class, 'notifications']);
            Route::get('/reports', [SuperAdminController::class, 'reports']);

            // Companies (branches)
            Route::get('/companies', [SuperAdminController::class, 'companies']);
            Route::post('/companies', [SuperAdminController::class, 'storeCompany']);
            Route::put('/companies/{company}', [SuperAdminController::class, 'updateCompany']);
            Route::delete('/companies/{company}', [SuperAdminController::class, 'destroyCompany']);

            // Plans
            Route::get('/plans', [SuperAdminController::class, 'plans']);
            Route::post('/plans', [SuperAdminController::class, 'storePlan']);
            Route::put('/plans/{plan}', [SuperAdminController::class, 'updatePlan']);
            Route::delete('/plans/{plan}', [SuperAdminController::class, 'destroyPlan']);

            // Super Admin CRUD
            Route::get('/admins', [SuperAdminController::class, 'index']);
            Route::post('/admins', [SuperAdminController::class, 'store']);
            Route::put('/admins/{superadmin}', [SuperAdminController::class, 'update']);
            Route::delete('/admins/{superadmin}', [SuperAdminController::class, 'destroy']);
        });

        // Admin password verification (for staff performing sensitive actions)
        Route::post('/auth/verify-admin-password', [AuthController::class, 'verifyAdminPassword']);

        // Staff Routes (staff and manager both access these)
        Route::prefix('staff')->middleware('role:staff,manager')->group(function () {
            Route::get('/dashboard', [StaffDashboardController::class, 'index']);

            Route::get('/members', [StaffMemberController::class, 'index']);
            Route::post('/members', [StaffMemberController::class, 'store']);
            Route::get('/members/{member}', [StaffMemberController::class, 'show']);
            Route::put('/members/{member}', [StaffMemberController::class, 'update']);
            Route::delete('/members/{member}', [StaffMemberController::class, 'destroy']);

            Route::get('/staff', [StaffStaffController::class, 'index']);
            Route::post('/staff', [StaffStaffController::class, 'store']);
            Route::put('/staff/{staff}', [StaffStaffController::class, 'update']);
            Route::delete('/staff/{staff}', [StaffStaffController::class, 'destroy']);

            Route::get('/attendance', [StaffAttendanceController::class, 'index']);
            Route::post('/attendance', [StaffAttendanceController::class, 'store']);
            Route::put('/attendance/{attendance}/checkout', [StaffAttendanceController::class, 'checkout']);
            Route::get('/plans', [StaffPlanController::class, 'index']);
            Route::post('/plans', [StaffPlanController::class, 'store']);
            Route::put('/plans/{plan}', [StaffPlanController::class, 'update']);
            Route::delete('/plans/{plan}', [StaffPlanController::class, 'destroy']);
            Route::get('/plans/pending', [StaffPlanController::class, 'pending']);
            Route::put('/plans/{plan}/approve', [StaffPlanController::class, 'approve']);
            Route::put('/plans/{plan}/reject', [StaffPlanController::class, 'reject']);
            Route::get('/reports', [StaffReportController::class, 'index']);
            Route::get('/notifications', [NotificationController::class, 'index']);

            // Payment verification routes (staff & manager)
            Route::get('/payments', [StaffPaymentController::class, 'index']);
            Route::get('/payments/{payment}', [StaffPaymentController::class, 'show']);
            Route::put('/payments/{payment}/approve', [StaffPaymentController::class, 'approve']);
            Route::put('/payments/{payment}/reject', [StaffPaymentController::class, 'reject']);
        });

        // Member Routes
        Route::prefix('member')->middleware('role:member')->group(function () {
            Route::get('/dashboard', [MemberDashboardController::class, 'index']);
            Route::get('/profile', [MemberProfileController::class, 'show']);
            Route::put('/profile', [MemberProfileController::class, 'update']);
            Route::get('/attendance', [MemberAttendanceController::class, 'index']);
            Route::post('/attendance/checkin', [MemberAttendanceController::class, 'checkin']);
            Route::post('/attendance/checkout', [MemberAttendanceController::class, 'checkout']);
            Route::get('/membership', [MemberMembershipController::class, 'index']);

            // Payment routes
            Route::get('/payments', [MemberPaymentController::class, 'index']);
            Route::post('/payments', [MemberPaymentController::class, 'store']);
            Route::post('/payments/{payment}/upload-receipt', [MemberPaymentController::class, 'uploadReceipt']);
            Route::put('/payments/{payment}/cancel', [MemberPaymentController::class, 'cancel']);
            Route::get('/plans/available', [MemberPaymentController::class, 'availablePlans']);
            Route::get('/branch-payees', [MemberPaymentController::class, 'getBranchPayees']);

            Route::get('/notifications', [NotificationController::class, 'index']);
        });
    });
});
