# SSH Connection Test Script
# Replace these values with your actual SSH credentials

$SSH_HOST = "your_server_ip_or_hostname"
$SSH_USERNAME = "your_username"
$SSH_KEY_PATH = "path_to_your_private_key"

Write-Host "Testing SSH connection to $SSH_HOST..." -ForegroundColor Yellow

# Test 1: Basic connectivity (ping)
Write-Host "`n=== Test 1: Ping Test ===" -ForegroundColor Cyan
try {
    $pingResult = Test-Connection -ComputerName $SSH_HOST -Count 2 -TimeoutSeconds 5 -ErrorAction Stop
    Write-Host "✅ Ping successful" -ForegroundColor Green
} catch {
    Write-Host "❌ Ping failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Port 22 connectivity
Write-Host "`n=== Test 2: Port 22 Test ===" -ForegroundColor Cyan
try {
    $tcpClient = New-Object System.Net.Sockets.TcpClient
    $tcpClient.ConnectAsync($SSH_HOST, 22).Wait(5000) | Out-Null
    if ($tcpClient.Connected) {
        Write-Host "✅ Port 22 is open" -ForegroundColor Green
        $tcpClient.Close()
    } else {
        Write-Host "❌ Port 22 is closed or filtered" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Port 22 connection failed: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 3: SSH connection (if you have OpenSSH client)
Write-Host "`n=== Test 3: SSH Connection Test ===" -ForegroundColor Cyan
if (Get-Command ssh -ErrorAction SilentlyContinue) {
    try {
        $sshResult = ssh -o ConnectTimeout=10 -o BatchMode=yes -o StrictHostKeyChecking=no "$SSH_USERNAME@$SSH_HOST" -p 22 "echo 'SSH test successful'"
        if ($sshResult -eq "SSH test successful") {
            Write-Host "✅ SSH connection successful" -ForegroundColor Green
        } else {
            Write-Host "❌ SSH connection failed - unexpected response" -ForegroundColor Red
        }
    } catch {
        Write-Host "❌ SSH connection failed: $($_.Exception.Message)" -ForegroundColor Red
    }
} else {
    Write-Host "❌ SSH client not found on this system" -ForegroundColor Red
    Write-Host "Install OpenSSH client or use Git Bash to test" -ForegroundColor Yellow
}

Write-Host "`n=== Summary ===" -ForegroundColor Cyan
Write-Host "If tests fail, check:" -ForegroundColor Yellow
Write-Host "1. Server IP/hostname is correct" -ForegroundColor White
Write-Host "2. Server firewall allows port 22" -ForegroundColor White
Write-Host "3. SSH service is running on server" -ForegroundColor White
Write-Host "4. Network allows outbound connections to port 22" -ForegroundColor White
