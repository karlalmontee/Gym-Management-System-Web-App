<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Branch;
use App\Models\Company;
use App\Models\User;
use App\Services\AuthService;
use App\Services\GoogleDriveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\DB;

class SuperAdminController extends Controller
{
    public function __construct(
        private AuthService $authService
    ) {}

    public function dashboard(Request $request): JsonResponse
    {
        // Log dashboard visit activity
        ActivityLog::log($request->user()->id, 'dashboard_viewed', $request->user()->name . ' viewed the Dashboard', 'BarChart', 'blue');
        
        // Get total companies from the companies table
        $totalCompanies = Company::distinct('name')->count('name');
        $activeCompanies = Company::where('status', 'active')->distinct('name')->count('name');
        
        // Get new companies this month
        $newCompanies = Company::whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->distinct('name')->count('name');

        // Get total revenue from companies table (revenue is stored as string, cast to decimal)
        $totalRevenue = Company::whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->selectRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) as total')
            ->value('total');
        
        // Build last 6 months timeline for chart zero-filling
        $months = collect();
        for ($i = 5; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $months->push([
                'key' => $date->format('Y-m'),
                'label' => $date->format('M Y'),
            ]);
        }

        // Get monthly revenue from companies grouped by creation month (last 6 months)
        $monthlyRevenueRaw = Company::where('created_at', '>=', now()->subMonths(5)->startOfMonth())
            ->whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->selectRaw('DATE_FORMAT(created_at, "%Y-%m") as month_key, SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as revenue')
            ->groupBy('month_key')
            ->get()
            ->keyBy('month_key');

        // Get company growth for the last 6 months
        $companyGrowthRaw = Company::where('created_at', '>=', now()->subMonths(5)->startOfMonth())
            ->selectRaw('DATE_FORMAT(created_at, "%Y-%m") as month_key, COUNT(DISTINCT name) as companies')
            ->groupBy('month_key')
            ->get()
            ->keyBy('month_key');

        // Build zero-filled arrays for charts
        $revenueOverview = $months->map(function ($m) use ($monthlyRevenueRaw) {
            $data = $monthlyRevenueRaw->get($m['key']);
            return [
                'month' => $m['label'],
                'revenue' => $data ? (float) $data->revenue : 0,
            ];
        })->values();

        // Company growth: cumulative count for a proper growth curve
        $runningTotal = Company::where('created_at', '<', now()->subMonths(5)->startOfMonth())->distinct('name')->count('name');
        $companyGrowthFormatted = $months->map(function ($m) use ($companyGrowthRaw, &$runningTotal) {
            $data = $companyGrowthRaw->get($m['key']);
            $newCount = $data ? (int) $data->companies : 0;
            $runningTotal += $newCount;
            return [
                'month' => $m['label'],
                'companies' => $runningTotal,
            ];
        })->values();

        // Get top companies by revenue from companies table
        $topCompanies = Company::select('name')
            ->selectRaw('MIN(id) as id, MIN(location) as location, MIN(status) as status')
            ->selectRaw('SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as total_revenue, SUM(CAST(REPLACE(total_members, \',\', \'\') AS UNSIGNED)) as total_members')
            ->whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->groupBy('name')
            ->orderByRaw('SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) DESC')
            ->limit(10)
            ->get()
            ->map(function ($company) {
                return [
                    'id' => $company->id,
                    'name' => $company->name,
                    'location' => $company->location,
                    'revenue' => (float) $company->total_revenue,
                    'members' => $company->total_members ?? 0,
                    'growth' => '+0%',
                    'status' => $company->status ?? 'active'
                ];
            });

        // If no companies with revenue, show all companies
        if ($topCompanies->isEmpty()) {
            $topCompanies = Company::select('name')
                ->selectRaw('MIN(id) as id, MIN(location) as location, MIN(status) as status')
                ->selectRaw('SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as total_revenue, SUM(CAST(REPLACE(total_members, \',\', \'\') AS UNSIGNED)) as total_members')
                ->groupBy('name')
                ->limit(10)
                ->get()
                ->map(function ($company) {
                    return [
                        'id' => $company->id,
                        'name' => $company->name,
                        'location' => $company->location,
                        'revenue' => (float) ($company->total_revenue ?? 0),
                        'members' => $company->total_members ?? 0,
                        'growth' => '+0%',
                        'status' => $company->status ?? 'active'
                    ];
                });
        }

        // Get recent activity from activity logs (superadmin actions)
        $recentActivity = ActivityLog::with('user')
            ->whereHas('user', function ($query) {
                $query->where('role', 'superadmin');
            })
            ->orderByDesc('created_at')
            ->limit(10)
            ->get()
            ->map(function ($log) {
                return [
                    'id' => $log->id,
                    'message' => $log->description ?? 'Activity recorded',
                    'time' => $log->created_at->format('H:i'),
                    'date' => $log->created_at->format('M d'),
                ];
            });

        // Calculate total members across all companies
        $totalMembers = Company::sum('total_members');

        return response()->json([
            'success' => true,
            'data' => [
                'total_companies' => $totalCompanies,
                'active_companies' => $activeCompanies,
                'new_companies' => $newCompanies,
                'total_revenue' => (float) $totalRevenue,
                'total_members' => (int) $totalMembers,
                'company_growth' => $companyGrowthFormatted,
                'revenue_overview' => $revenueOverview,
                'top_companies' => $topCompanies,
                'recent_activity' => $recentActivity,
            ],
        ]);
    }

    /**
     * Revenue page data
     */
    public function revenue(Request $request): JsonResponse
    {
        // Log revenue page visit
        ActivityLog::log($request->user()->id, 'revenue_viewed', $request->user()->name . ' viewed the Revenue section', 'DollarSign', 'green');
        
        // Total revenue from all companies
        $totalRevenue = Company::whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->selectRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) as total')
            ->value('total');

        // Monthly revenue (companies created this month)
        $monthlyRevenue = Company::whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->selectRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) as total')
            ->value('total');

        // Previous month revenue for growth calculation
        $previousMonthRevenue = Company::whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->whereMonth('created_at', now()->subMonth()->month)
            ->whereYear('created_at', now()->subMonth()->year)
            ->selectRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) as total')
            ->value('total');

        $revenueGrowth = $previousMonthRevenue > 0
            ? round((($monthlyRevenue - $previousMonthRevenue) / $previousMonthRevenue) * 100, 1)
            : ($monthlyRevenue > 0 ? 100 : 0);

        // Average revenue per company
        $activeCompanies = Company::where('status', 'active')->distinct('name')->count('name');
        $avgPerCompany = $activeCompanies > 0 ? round((float) $totalRevenue / $activeCompanies, 2) : 0;

        // Revenue by company (for bar chart)
        $revenueByCompany = Company::select('name')
            ->selectRaw('SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as total_revenue')
            ->whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->groupBy('name')
            ->orderByRaw('SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) DESC')
            ->limit(10)
            ->get()
            ->map(function ($company) {
                return [
                    'name' => $company->name,
                    'revenue' => (float) $company->total_revenue,
                ];
            });

        // Monthly trend (revenue grouped by month for the last 12 months)
        $monthlyTrend = Company::where('created_at', '>=', now()->subMonths(11)->startOfMonth())
            ->whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->selectRaw('DATE_FORMAT(created_at, "%b %Y") as month, SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as revenue')
            ->groupBy('month')
            ->orderByRaw('MIN(created_at)')
            ->get()
            ->map(function ($item) {
                return [
                    'month' => $item->month,
                    'revenue' => (float) $item->revenue,
                ];
            });

        return response()->json([
            'success' => true,
            'data' => [
                'total_revenue' => (float) $totalRevenue,
                'monthly_revenue' => (float) $monthlyRevenue,
                'revenue_growth' => $revenueGrowth,
                'avg_per_company' => $avgPerCompany,
                'revenue_by_company' => $revenueByCompany,
                'monthly_trend' => $monthlyTrend,
                'recent_transactions' => [],
            ],
        ]);
    }

    /**
     * Notifications for superadmin
     */
    public function notifications(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        
        // All super admins receive notifications from OTHER super admins
        try {
            $activities = ActivityLog::with('user')
                ->whereHas('user', function ($query) {
                    $query->where('role', 'superadmin');
                })
                ->where('user_id', '!=', $currentUser->id) // Exclude own activities
                ->orderByDesc('created_at')
                ->limit(20)
                ->get()
                ->map(function ($log, $index) {
                    $isRecent = $log->created_at->diffInHours(now()) < 24;
                    $userName = $log->user->name ?? 'Unknown User';
                    $action = $log->action ?? '';
                    
                    // Build detailed title with user name
                    $titleMap = [
                        'superadmin_login' => $userName . ' logged in',
                        'superadmin_created' => $userName . ' created a new Super Admin',
                        'superadmin_updated' => $userName . ' updated a Super Admin',
                        'superadmin_deleted' => $userName . ' deleted a Super Admin',
                        'dashboard_viewed' => $userName . ' viewed the Dashboard',
                        'revenue_viewed' => $userName . ' viewed Revenue',
                        'revenue_filtered' => $userName . ' filtered Revenue data',
                        'reports_viewed' => $userName . ' viewed Reports',
                        'superadmins_viewed' => $userName . ' viewed Super Admin list',
                        'profile_update' => $userName . ' updated their profile',
                        'password_change' => $userName . ' changed their password',
                        'profile_image' => $userName . ' updated their profile image',
                        'company_created' => $userName . ' added a new company',
                        'company_updated' => $userName . ' updated a company',
                        'company_deleted' => $userName . ' deleted a company',
                    ];
                    
                    $title = $titleMap[$action] ?? $userName . ' - ' . ucfirst(str_replace('_', ' ', $action));
                    
                    // Determine type for icon mapping
                    $type = 'alert';
                    if (str_contains($action, 'created')) $type = 'member';
                    elseif (str_contains($action, 'login')) $type = 'member';
                    elseif (str_contains($action, 'payment')) $type = 'payment';
                    elseif (str_contains($action, 'company')) $type = 'company';
                    
                    // Determine color
                    $color = $log->color ?? 'blue';
                    if (str_contains($action, 'created')) $color = 'green';
                    elseif (str_contains($action, 'login')) $color = 'blue';
                    elseif (str_contains($action, 'deleted')) $color = 'red';
                    
                    return [
                        'id' => $log->id,
                        'title' => $title,
                        'message' => $log->description ?? ($userName . ' performed an activity'),
                        'time' => $log->created_at->diffForHumans(),
                        'type' => $type,
                        'color' => $color,
                        'isNew' => $isRecent,
                        'category' => $isRecent ? 'new' : 'earlier',
                    ];
                });
        } catch (\Exception $e) {
            \Log::warning('Notifications query failed: ' . $e->getMessage());
            $activities = collect([]);
        }

        return response()->json([
            'success' => true,
            'data' => $activities,
        ]);
    }

    /**
     * Reports overview
     */
    public function reports(Request $request): JsonResponse
    {
        // Log reports page visit
        ActivityLog::log($request->user()->id, 'reports_viewed', $request->user()->name . ' viewed the Reports section', 'FileText', 'orange');

        // Total companies
        $totalCompanies = Company::distinct('name')->count('name');
        $activeCompanies = Company::where('status', 'active')->distinct('name')->count('name');

        // Revenue stats
        $totalRevenue = (float) Company::whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->selectRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) as total')
            ->value('total');

        $monthlyRevenue = (float) Company::whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->selectRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) as total')
            ->value('total');

        // Total members
        $totalMembers = (int) Company::sum('total_members');

        // Build last 6 months timeline
        $months = collect();
        for ($i = 5; $i >= 0; $i--) {
            $date = now()->subMonths($i);
            $months->push([
                'key' => $date->format('Y-m'),
                'label' => $date->format('M Y'),
            ]);
        }

        // Monthly revenue grouped by company creation month
        $monthlyRevenueRaw = Company::where('created_at', '>=', now()->subMonths(5)->startOfMonth())
            ->whereNotNull('revenue')
            ->where('revenue', '!=', '')
            ->selectRaw('DATE_FORMAT(created_at, "%Y-%m") as month_key, SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as revenue')
            ->groupBy('month_key')
            ->get()
            ->keyBy('month_key');

        // Performance chart data (revenue by month)
        $chartData = $months->map(function ($m) use ($monthlyRevenueRaw) {
            $data = $monthlyRevenueRaw->get($m['key']);
            return [
                'month' => $m['label'],
                'revenue' => $data ? (float) $data->revenue : 0,
            ];
        })->values();

        // Top performing companies
        $topCompanies = Company::select('name')
            ->selectRaw('MIN(id) as id, MIN(location) as location, MIN(status) as status')
            ->selectRaw('SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))) as total_revenue, SUM(CAST(REPLACE(total_members, \',\', \'\') AS UNSIGNED)) as total_members')
            ->groupBy('name')
            ->orderByRaw('COALESCE(SUM(CAST(REPLACE(revenue, \',\', \'\') AS DECIMAL(15,2))), 0) DESC')
            ->limit(10)
            ->get()
            ->map(function ($company) {
                return [
                    'id' => $company->id,
                    'name' => $company->name,
                    'location' => $company->location ?? 'N/A',
                    'revenue' => (float) ($company->total_revenue ?? 0),
                    'members' => $company->total_members ?? 0,
                    'growth' => '+0%',
                    'status' => $company->status ?? 'active',
                ];
            });

        return response()->json([
            'success' => true,
            'data' => [
                'total_companies' => $totalCompanies,
                'active_companies' => $activeCompanies,
                'total_revenue' => $totalRevenue,
                'monthly_revenue' => $monthlyRevenue,
                'total_members' => $totalMembers,
                'chart_data' => $chartData,
                'top_companies' => $topCompanies,
            ],
        ]);
    }

    /**
     * List all companies
     */
    public function companies(Request $request): JsonResponse
    {
        // Log companies page visit
        ActivityLog::log($request->user()->id, 'companies_viewed', $request->user()->name . ' viewed the Companies section', 'Building2', 'blue');
        
        $companies = Company::with('creator')
            ->when($request->search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%")
                      ->orWhere('location', 'like', "%{$search}%");
            })
            ->latest()
            ->get()
            ->map(function ($company) {
                return [
                    'id' => $company->id,
                    'name' => $company->name,
                    'location' => $company->location,
                    'phone' => $company->phone,
                    'email' => $company->email,
                    'revenue' => $company->revenue,
                    'total_members' => $company->total_members,
                    'website' => $company->website,
                    'status' => $company->status ?? 'active',
                    'created_by' => $company->creator->name ?? null,
                    'created_at' => $company->created_at->format('Y-m-d'),
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $companies,
        ]);
    }

    public function storeCompany(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'revenue' => ['nullable', 'string', 'max:255'],
            'total_members' => ['nullable', 'integer', 'min:0'],
            'website' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'in:active,inactive'],
        ]);

        $validated['created_by'] = $request->user()->id;

        $company = Company::create($validated);

        ActivityLog::log($request->user()->id, 'company_created', $request->user()->name . ' added a new company: ' . $validated['name'], 'Building2', 'green');

        return response()->json([
            'success' => true,
            'message' => 'Company created successfully.',
            'data' => $company,
        ], 201);
    }

    public function updateCompany(Request $request, Company $company): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'string', 'email', 'max:255'],
            'revenue' => ['nullable', 'string', 'max:255'],
            'total_members' => ['nullable', 'integer', 'min:0'],
            'website' => ['nullable', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'in:active,inactive'],
        ]);

        $company->update($validated);

        ActivityLog::log($request->user()->id, 'company_updated', $request->user()->name . ' updated company: ' . $company->name, 'PenLine', 'blue');

        return response()->json([
            'success' => true,
            'message' => 'Company updated successfully.',
            'data' => $company->fresh(),
        ]);
    }

    public function destroyCompany(Request $request, Company $company): JsonResponse
    {
        ActivityLog::log($request->user()->id, 'company_deleted', $request->user()->name . ' deleted company: ' . $company->name, 'Trash2', 'red');

        $company->delete();

        return response()->json(['success' => true, 'message' => 'Company deleted successfully.']);
    }

    /**
     * List all plans
     */
    public function plans(Request $request): JsonResponse
    {
        // Log plans page visit
        ActivityLog::log($request->user()->id, 'plans_viewed', $request->user()->name . ' viewed the Plans section', 'Clipboard', 'purple');
        
        // Log search/filter activities if any
        if ($request->search || $request->branch_id) {
            $searchTerm = $request->search ?? '';
            $branchFilter = $request->branch_id ? ' branch: ' . $request->branch_id : '';
            ActivityLog::log($request->user()->id, 'plans_searched', $request->user()->name . ' searched plans: ' . $searchTerm . $branchFilter, 'Search', 'purple');
        }
        
        $plans = Plan::with('branch')
            ->when($request->branch_id, function ($query, $branchId) {
                $query->where('branch_id', $branchId);
            })
            ->when($request->search, function ($query, $search) {
                $query->where('name', 'like', "%{$search}%")
                      ->orWhere('description', 'like', "%{$search}%");
            })
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'data' => $plans,
        ]);
    }

    public function storePlan(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'duration_in_days' => ['required', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'features' => ['nullable', 'array'],
            'plan_type' => ['nullable', 'string'],
            'branch_id' => ['nullable', 'exists:branches,id'],
        ]);

        $validated['created_by'] = $request->user()->id;
        $validated['approval_status'] = 'approved';
        $plan = Plan::create($validated);

        ActivityLog::log($request->user()->id, 'plan_created', $request->user()->name . ' created plan: ' . $validated['name'], 'Clipboard', 'green');

        return response()->json([
            'success' => true,
            'message' => 'Plan created successfully.',
            'data' => $plan,
        ], 201);
    }

    public function updatePlan(Request $request, Plan $plan): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'price' => ['sometimes', 'numeric', 'min:0'],
            'duration_in_days' => ['sometimes', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'features' => ['nullable', 'array'],
            'plan_type' => ['nullable', 'string'],
            'branch_id' => ['nullable', 'exists:branches,id'],
        ]);

        $plan->update($validated);

        ActivityLog::log($request->user()->id, 'plan_updated', $request->user()->name . ' updated plan: ' . $plan->name, 'PenLine', 'blue');

        return response()->json([
            'success' => true,
            'message' => 'Plan updated successfully.',
            'data' => $plan->fresh(),
        ]);
    }

    public function destroyPlan(Plan $plan): JsonResponse
    {
        ActivityLog::log(request()->user()->id, 'plan_deleted', request()->user()->name . ' deleted plan: ' . $plan->name, 'Trash2', 'red');
        
        $plan->delete();

        return response()->json(['success' => true, 'message' => 'Plan deleted successfully.']);
    }

    public function index(Request $request): JsonResponse
    {
        $currentUser = $request->user();
        
        // Log superadmin list page visit
        ActivityLog::log($request->user()->id, 'superadmins_viewed', $request->user()->name . ' viewed the Super Admin accounts list', 'Users', 'blue');
        
        // Log search/filter activities
        if ($request->search) {
            ActivityLog::log($request->user()->id, 'superadmins_searched', $request->user()->name . ' searched superadmin accounts: ' . $request->search, 'Search', 'purple');
        }
        
        // Main superadmin can see themselves in the table, but other superadmins cannot see the main account
        $isMainSuperAdmin = $currentUser->email === 'superadmin@gymflow.com';
        
        $superadmins = User::where('role', 'superadmin')
            ->when(!$isMainSuperAdmin, function ($query) {
                $query->where('email', '!=', 'superadmin@gymflow.com');
            })
            ->when($request->search, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                      ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate($request->per_page ?? 15);


        return response()->json([
            'success' => true,
            'message' => 'Super admins retrieved successfully.',
            'data' => $superadmins,
        ]);
    }

    public function store(Request $request, GoogleDriveService $driveService): JsonResponse
    {
        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['phone', 'address']);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->whereNull('deleted_at')],
            'password' => ['required', 'string', 'min:8'],
            'phone' => ['nullable', 'string', 'max:20'],
            'address' => ['nullable', 'string', 'max:255'],
            'photo' => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $fileName = 'superadmin_' . time() . '.' . $file->getClientOriginalExtension();
            
            try {
                $result = $driveService->uploadFile($file, $fileName);
                $validated['avatar_url'] = $result['url'];
            } catch (\Exception $e) {
                \Log::warning('Google Drive upload failed for superadmin, falling back to local storage', [
                    'error' => $e->getMessage(),
                ]);
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $validated['avatar_url'] = url('storage/' . $path);
            }
        }
        unset($validated['photo']);

        $superadmin = $this->authService->createSuperAdmin($validated);

        
        ActivityLog::log($request->user()->id, 'superadmin_created', $request->user()->name . ' created a new Super Admin account: ' . $validated['name'], 'UserPlus', 'green');

        return response()->json([
            'success' => true,
            'message' => 'Super admin account created successfully.',
            'data' => $superadmin,
        ], 201);
    }

    public function update(Request $request, User $superadmin, GoogleDriveService $driveService): JsonResponse
    {
        if ($superadmin->role !== 'superadmin') {
            return response()->json(['success' => false, 'message' => 'User is not a super admin.'], 422);
        }

        // Convert empty strings to null (FormData sends empty values as '')
        $this->nullifyEmptyFields($request, ['phone', 'address']);

        $validated = $request->validate([
            'name'      => ['sometimes', 'string', 'max:255'],
            'email'     => ['sometimes', 'string', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->ignore($superadmin->id)->whereNull('deleted_at')],
            'phone'     => ['nullable', 'string', 'max:20'],
            'address'   => ['nullable', 'string', 'max:255'],
            'photo'     => ['nullable', 'image', 'mimes:jpeg,png,gif', 'max:2048'],
        ]);

        if ($request->hasFile('photo')) {
            $file = $request->file('photo');
            $fileName = 'superadmin_' . $superadmin->id . '_' . time() . '.' . $file->getClientOriginalExtension();
            
            try {
                $result = $driveService->uploadFile($file, $fileName);
                $validated['avatar_url'] = $result['url'];
            } catch (\Exception $e) {
                \Log::warning('Google Drive upload failed for superadmin, falling back to local storage', [
                    'error' => $e->getMessage(),
                ]);
                $path = $file->storeAs('profile-images', $fileName, 'public');
                $validated['avatar_url'] = url('storage/' . $path);
            }
        }
        unset($validated['photo']);

        $superadmin->update($validated);

        ActivityLog::log($request->user()->id, 'superadmin_updated', $request->user()->name . ' updated Super Admin: ' . $superadmin->name, 'PenLine', 'blue');

        return response()->json([
            'success' => true,
            'message' => 'Super admin updated successfully.',
            'data'    => $superadmin->fresh(),
        ]);
    }

    public function destroy(User $superadmin): JsonResponse
    {
        if ($superadmin->role !== 'superadmin') {
            return response()->json(['success' => false, 'message' => 'User is not a super admin.'], 422);
        }

        ActivityLog::log(request()->user()->id, 'superadmin_deleted', request()->user()->name . ' deleted Super Admin: ' . $superadmin->name, 'Trash2', 'red');

        $superadmin->delete();

        return response()->json(['success' => true, 'message' => 'Super admin deleted successfully.']);
    }
}
