$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$dataPath = Join-Path $projectRoot 'data'
New-Item -ItemType Directory -Path $dataPath -Force | Out-Null
$pidFile = Join-Path $dataPath 'bot.pid'
if (Test-Path -LiteralPath $pidFile) {
    $savedPid = [int](Get-Content -LiteralPath $pidFile -Raw)
    $existing = Get-Process -Id $savedPid -ErrorAction SilentlyContinue
    if ($existing -and $existing.ProcessName -eq 'node') {
        Write-Output "Bot process is already running: $savedPid"
        exit 0
    }
}
if (!(Test-Path -LiteralPath (Join-Path $projectRoot '.env'))) {
    throw 'Missing .env. Set BOT_TOKEN before starting.'
}
$nodePath = (Get-Command node.exe).Source
$process = Start-Process -FilePath $nodePath -ArgumentList @('--env-file=.env', 'src/local.js') -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $dataPath 'bot.out.log') -RedirectStandardError (Join-Path $dataPath 'bot.err.log') -PassThru
Set-Content -LiteralPath $pidFile -Value $process.Id
Start-Sleep -Seconds 5
$process.Refresh()
if ($process.HasExited) {
    throw 'Bot exited. Check data/bot.err.log.'
}
Write-Output "Bot started in background. PID: $($process.Id). Logs: $dataPath"
