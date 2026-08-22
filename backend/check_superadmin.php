<?php
require __DIR__ . '/vendor/autoload.php';
$app = require_once __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(\Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$user = \App\Models\User::where('email', 'superadmin@gymflow.com')->first();

if ($user) {
    echo "FOUND: id={$user->id}, role={$user->role}, email={$user->email}\n";
    echo "Password hash: " . substr($user->password, 0, 20) . "...\n";
    echo "Password check (Superadmin12345): " . (\Hash::check('Superadmin12345', $user->password) ? 'PASS' : 'FAIL') . "\n";
    echo "Auth::attempt test: ";
    $result = \Auth::attempt(['email' => 'superadmin@gymflow.com', 'password' => 'Superadmin12345']);
    echo ($result ? 'SUCCESS' : 'FAIL') . "\n";
} else {
    echo "User NOT FOUND in database.\n";
    echo "All users:\n";
    $users = \App\Models\User::all(['id', 'email', 'role']);
    foreach ($users as $u) {
        echo "  id={$u->id}, email={$u->email}, role={$u->role}\n";
    }
}
