param([switch]$Preview)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class CodexUsageWindow {
    [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr window, int command);
}
'@
$mutex = New-Object System.Threading.Mutex($false, 'Local\CodexUsageMonitor')
$ownsMutex = $false
try { $ownsMutex = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $ownsMutex = $true }
if (-not $ownsMutex) { $mutex.Dispose(); exit 0 }
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$stateDir = Join-Path $root '.mcp-output\codex-usage'
$snapshotPath = Join-Path $stateDir 'status.json'
$shownPath = Join-Path $stateDir 'desktop-delivered.json'
[System.IO.Directory]::CreateDirectory($stateDir) | Out-Null
$shown = New-Object 'System.Collections.Generic.HashSet[string]'
if (Test-Path -LiteralPath $shownPath) {
    try { @(Get-Content -LiteralPath $shownPath -Raw -Encoding UTF8 | ConvertFrom-Json) | ForEach-Object { [void]$shown.Add([string]$_) } } catch {}
}
$start = New-Object System.Diagnostics.ProcessStartInfo
$start.FileName = (Get-Command node.exe -ErrorAction Stop).Source
$start.Arguments = '"' + (Join-Path $PSScriptRoot 'usage-monitor.cjs') + '" monitor'
$start.WorkingDirectory = $root
$start.UseShellExecute = $false
$start.CreateNoWindow = $true
$start.RedirectStandardInput = $true
$worker = [System.Diagnostics.Process]::Start($start)

[System.Windows.Forms.Application]::EnableVisualStyles()
$context = New-Object System.Windows.Forms.ApplicationContext
$form = New-Object System.Windows.Forms.Form
$form.Text = 'Лимиты Codex'
$form.ClientSize = New-Object System.Drawing.Size(265, 30)
$form.FormBorderStyle = 'None'
$form.StartPosition = 'Manual'
$form.ShowInTaskbar = $false
$form.TopMost = $true
$form.BackColor = [System.Drawing.Color]::FromArgb(39, 42, 48)
$form.Opacity = 0.94
$text = New-Object System.Windows.Forms.Label
$text.Location = New-Object System.Drawing.Point(10, 5)
$text.Size = New-Object System.Drawing.Size(229, 22)
$text.Font = New-Object System.Drawing.Font('Segoe UI', 10)
$text.ForeColor = [System.Drawing.Color]::FromArgb(200, 205, 214)
$form.Controls.Add($text)
$dismiss = New-Object System.Windows.Forms.Button
$dismiss.Text = '×'
$dismiss.Location = New-Object System.Drawing.Point(240, 2)
$dismiss.Size = New-Object System.Drawing.Size(23, 26)
$dismiss.FlatStyle = 'Flat'
$dismiss.FlatAppearance.BorderSize = 0
$dismiss.ForeColor = [System.Drawing.Color]::FromArgb(155, 163, 176)
$dismiss.Add_Click({ $form.Hide() })
$form.Controls.Add($dismiss)
$tooltip = New-Object System.Windows.Forms.ToolTip
$tray = New-Object System.Windows.Forms.NotifyIcon
$tray.Icon = [System.Drawing.SystemIcons]::Information
$tray.Text = 'Лимиты Codex: загрузка'
$tray.Visible = $true
$menu = New-Object System.Windows.Forms.ContextMenuStrip
$statusItem = $menu.Items.Add('Получаем остаток лимитов...')
$statusItem.Enabled = $false
$showItem = $menu.Items.Add('Показать остаток')
$refreshItem = $menu.Items.Add('Обновить')
$exitItem = $menu.Items.Add('Завершить монитор')
$tray.ContextMenuStrip = $menu
$exitItem.Add_Click({ $context.ExitThread() })
$refreshItem.Add_Click({ if (-not $worker.HasExited) { $worker.StandardInput.WriteLine('refresh') } })
$script:previewPending = [bool]$Preview
$script:hideAt = [DateTimeOffset]::MinValue
$script:lastSnapshot = $null
function Show-UsageText([string]$message) {
    $text.Text = $message
    $workArea = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
    $form.Location = New-Object System.Drawing.Point(($workArea.Right - $form.Width - 16), ($workArea.Bottom - $form.Height - 16))
    $form.Show()
    [CodexUsageWindow]::ShowWindow($form.Handle, 5) | Out-Null
    $script:hideAt = [DateTimeOffset]::UtcNow.AddSeconds(10)
}
$showItem.Add_Click({ $script:previewPending = $true })
$tray.Add_DoubleClick({ $script:previewPending = $true })
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 1000
$timer.Add_Tick({
    try {
        if ($form.Visible -and [DateTimeOffset]::UtcNow -gt $script:hideAt) { $form.Hide() }
        if ($worker.HasExited) { $tray.Text = 'Codex: монитор остановился'; $statusItem.Text = 'Перезапустите монитор'; return }
        if (-not (Test-Path -LiteralPath $snapshotPath)) { return }
        $snapshot = Get-Content -LiteralPath $snapshotPath -Raw -Encoding UTF8 | ConvertFrom-Json
        $updated = if ($snapshot.updatedAt) { [DateTimeOffset]::Parse($snapshot.updatedAt) } else { $null }
        $fresh = $snapshot.connected -eq $true -and $null -ne $updated -and ([DateTimeOffset]::UtcNow - $updated).TotalSeconds -lt 180
        $parts = @($snapshot.windows | ForEach-Object {
            $name = if ($_.id -eq 'fiveHour') { '5 ч' } else { 'Неделя' }
            $expired = $_.resetsAt -and $_.resetsAt -le [DateTimeOffset]::UtcNow.ToUnixTimeSeconds()
            if ($expired) { $name + ': сброс...' } else { $name + ': ' + $_.remaining + '%' }
        })
        $summary = if ($parts.Count) { $parts -join ' · ' } else { 'Нет данных' }
        $display = if ($fresh) { $summary } else { 'Нет свежих данных' }
        $tray.Text = $display.Substring(0, [Math]::Min(63, $display.Length))
        $statusItem.Text = if ($fresh) { 'Осталось ' + $summary } else { 'Нет свежих данных' }
        $details = if ($updated) { 'Обновлено: ' + $updated.ToLocalTime().ToString('HH:mm:ss') } else { 'Ожидаем данные сервиса' }
        foreach ($item in $snapshot.windows) {
            if ($item.resetsAt) { $details += [Environment]::NewLine + $item.label + ', сброс: ' + [DateTimeOffset]::FromUnixTimeSeconds([long]$item.resetsAt).ToLocalTime().ToString('dd.MM HH:mm') }
        }
        $tooltip.SetToolTip($text, $details)
        if ($script:previewPending) { Show-UsageText $display; $script:previewPending = $false }
        if (-not $fresh) { return }
        $pending = @($snapshot.alerts | Where-Object { -not $shown.Contains([string]$_.id) -and $_.resetsAt -gt [DateTimeOffset]::UtcNow.ToUnixTimeSeconds() })
        if ($pending.Count -gt 0) {
            $latest = $pending | Group-Object windowId | ForEach-Object { $_.Group | Select-Object -Last 1 }
            $message = ($latest | ForEach-Object { $name = if ($_.windowId -eq 'fiveHour') { '5 ч' } else { 'Неделя' }; $name + ': ' + $_.remaining + '%' }) -join ' · '
            Show-UsageText $message
            $pending | ForEach-Object { [void]$shown.Add([string]$_.id) }
            $saved = @($shown) | Select-Object -Last 24
            [System.IO.File]::WriteAllText($shownPath, (ConvertTo-Json -InputObject @($saved)), (New-Object System.Text.UTF8Encoding($false)))
        }
    } catch { $tray.Text = 'Codex: данные временно недоступны' }
})
try { $timer.Start(); [System.Windows.Forms.Application]::Run($context) }
finally {
    $timer.Stop(); $timer.Dispose()
    $tray.Visible = $false; $tray.Dispose()
    $tooltip.Dispose(); $menu.Dispose(); $form.Dispose(); $context.Dispose()
    if (-not $worker.HasExited) {
        $worker.StandardInput.WriteLine('stop')
        if (-not $worker.WaitForExit(3000)) { $worker.Kill() }
    }
    $worker.Dispose()
    $mutex.ReleaseMutex(); $mutex.Dispose()
}
