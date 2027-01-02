# MarrowKit on Windows, a part at a time. .github/workflows/windows.yml runs it; on a Windows machine it is the same:
#   pwsh -File proof/windows.ps1 setup      Blood of workspace.blood, by its SHA-256, and Visual Studio's C tools (a runner only)
#   pwsh -File proof/windows.ps1 libraries | examples | window | titlebar | marrow | update | desk | use | pack | sealed | install
# What a command says is in out/<part>/, a file a command. Every one is run, and then the part fails if any did.
param([Parameter(Mandatory)][string]$Part)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$out = Join-Path $root "out/$Part"
New-Item -ItemType Directory -Force $out | Out-Null
$script:rows = @()

# Runs a command in a folder, keeps what it says, and goes on whatever came of it. One that takes too long is ended.
function Step([string]$Name, [scriptblock]$Do, [string]$In = $root, [int]$Minutes = 10) {
  $log = Join-Path $out ("{0}.log" -f ($Name -replace '[^A-Za-z0-9.-]+', '-'))
  $clock = [Diagnostics.Stopwatch]::StartNew()
  Write-Host "::group::$Name"
  $global:LASTEXITCODE = 0
  Push-Location $root
  $end = Start-ThreadJob { Start-Sleep ($using:Minutes * 60); Get-Process blood*, cohort*, everything*, clang*, lld* -ErrorAction Ignore | Stop-Process -Force; 'ended' }
  try { Set-Location $In; & $Do 2>&1 | ForEach-Object { "$_" } | Tee-Object -FilePath $log | Out-Host; $ok = $LASTEXITCODE -eq 0; $said = "exit $LASTEXITCODE" }
  catch { "$_" | Tee-Object -FilePath $log -Append | Out-Host; $ok = $false; $said = "$_" }
  finally { Pop-Location; if (Receive-Job $end) { $ok = $false; $said = "ended after $Minutes minutes" }; Remove-Job $end -Force }
  Write-Host '::endgroup::'
  $took = '{0:n0} s' -f $clock.Elapsed.TotalSeconds
  $last = (Get-Content $log -ErrorAction Ignore | Where-Object { $_.Trim() } | Select-Object -Last 1)
  Write-Host ("{0} {1} ({2}) {3}" -f $(if ($ok) { 'ok  ' } else { 'FAIL' }), $Name, $took, $last)
  $script:rows += [pscustomobject]@{ Name = $Name; Ok = $ok; Took = $took; Said = $(if ($ok) { $last } else { "$said. $last" }) }
}
# What cannot be, and whose it is to mend.
function Skip([string]$Name, [string]$Why) {
  Write-Host "skip $Name $Why"
  $script:rows += [pscustomobject]@{ Name = $Name; Ok = $null; Took = ''; Said = $Why }
}
function Done {
  $table = @("## $Part", '', '| | | | |', '|---|---|---|---|')
  foreach ($r in $script:rows) {
    $mark = if ($null -eq $r.Ok) { 'skipped' } elseif ($r.Ok) { 'ok' } else { '**failed**' }
    $table += '| {0} | {1} | {2} | {3} |' -f $r.Name, $mark, $r.Took, ("$($r.Said)" -replace '\|', '\|')
  }
  $table | Set-Content (Join-Path $out 'summary.md')
  if ($env:GITHUB_STEP_SUMMARY) { $table | Add-Content $env:GITHUB_STEP_SUMMARY }
  $bad = @($script:rows | Where-Object { $_.Ok -eq $false })
  Write-Host ("{0} ran, {1} failed" -f $script:rows.Count, $bad.Count)
  if ($bad.Count) { exit 1 }
  exit 0
}
$pinned = [regex]::Match((Get-Content -Raw workspace.blood), 'toolchain:\s*"([^"]+)"').Groups[1].Value

function Setup {
  $at = Join-Path $env:RUNNER_TEMP 'blood'
  New-Item -ItemType Directory -Force $at | Out-Null
  $zip = Join-Path $at 'blood.zip'
  Invoke-WebRequest "https://github.com/anomalyco/blood/releases/download/v$pinned/blood-$pinned-windows-x86_64.zip" -OutFile $zip
  $sum = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLowerInvariant()
  if ($sum -ne $env:BLOOD_ZIP_SHA256) { throw "Blood $pinned is $sum, not $env:BLOOD_ZIP_SHA256" }
  Expand-Archive $zip (Join-Path $at 'got')
  $blood = Get-ChildItem (Join-Path $at 'got') -Recurse -Filter blood.exe | Select-Object -First 1
  $blood.DirectoryName | Add-Content $env:GITHUB_PATH
  # Blood links with Visual Studio's libraries, which it finds in the variables of a developer prompt (anomalyco/blood#8610).
  $vs = & "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -products * -property installationPath
  $before = @{}; Get-ChildItem env: | ForEach-Object { $before[$_.Name] = $_.Value }
  cmd /c "`"$vs\VC\Auxiliary\Build\vcvars64.bat`" >nul && set" | ForEach-Object {
    $name, $value = $_ -split '=', 2
    if ($value -and $before[$name] -ne $value -and $name -notin 'PATH', 'PROMPT') { "$name=$value" | Add-Content $env:GITHUB_ENV }
  }
  & $blood.FullName --version
  & clang --version
  Get-Command clang, lld-link | Select-Object Source | Out-Host
}

$libraries = 'router', 'async', 'form', 'hotkeys', 'edit', 'prim', 'testing', 'snap', 'devtools', 'native', 'updater', 'marrow', 'all'

function Libraries {
  Step 'fetch' { blood pkg fetch }
  Step 'check' { blood check }
  foreach ($l in $libraries) { Step "test $l" { blood test $l --timeout=300 } }
  Skip 'snap: a link in the way of a page' 'Blood makes no link on Windows: anomalyco/blood#1471'
}

function Examples {
  Step 'fetch' { blood pkg fetch }
  foreach ($e in 'small', 'windows', 'tasks', 'panes', 'everything') {
    Step "test examples/$e" { blood test "examples/$e" --timeout=300 }
    if (Test-Path "examples/$e/main.blood") { Step "build examples/$e" { blood build "examples/$e" -o (Join-Path $out "$e.exe") } }
  }
}

function Window {
  Step 'fetch' { blood pkg fetch }
  $exe = Join-Path $out 'everything.exe'
  Step 'build' { blood build examples/everything -o $exe }
  Step 'its static page' { & $exe --site (Join-Path $out 'site'); if (-not (Test-Path (Join-Path $out 'site/index.html'))) { throw 'no page' } }
  Step 'drawn with no window' { & $exe --headless-render (Join-Path $out 'headless.png') --frames 30 }
  foreach ($look in 'light', 'dark') { OnScreen $exe $look }
  Step 'what it links' { & (Get-ChildItem "$env:VCToolsInstallDir/bin/Hostx64/x64/dumpbin.exe") /nologo /dependents $exe }
}
# Opens a program with Windows light or dark, looks at the screen, and sees that it still runs.
function OnScreen([string]$exe, [string]$look, [string]$label = $look) {
  Set-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' AppsUseLightTheme ([int]($look -eq 'light')) -Type DWord
  Step "a window on the screen, $label" {
    $p = Start-Process $exe -PassThru -WorkingDirectory (Split-Path $exe)
    Start-Sleep 12
    Shot (Join-Path $out "screen-$label.png")
    $p.Refresh()
    if ($p.HasExited) { throw "it ended by itself, exit $($p.ExitCode)" }
    "window: '$($p.MainWindowTitle)' $($p.MainWindowHandle), $([math]::Round($p.WorkingSet64 / 1MB)) MB"
    $p | Stop-Process -Force
  }
}
# The whole screen, as a person would see it.
function Shot([string]$To) {
  Add-Type -AssemblyName System.Windows.Forms, System.Drawing
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $i = [System.Drawing.Bitmap]::new($b.Width, $b.Height)
  $g = [System.Drawing.Graphics]::FromImage($i)
  $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $i.Save($To, [System.Drawing.Imaging.ImageFormat]::Png)
}

function Marrow {
  $everything = Join-Path $root 'examples/everything'
  Step 'fetch' { blood pkg fetch }
  Step 'doctor' { blood run boot.main -- doctor } $everything
  Step 'config' { blood run boot.main -- config } $everything
  Step 'build' { blood run boot.main -- build --dist "$($out -replace '\\', '/')/dist" } $everything 20
  Packed (Join-Path $out 'dist') 'Everything' 'everything' 'packed'

  # The installed marrow: what makes an app where there is none (marrow/outside.blood), of this very commit.
  $work = Join-Path $env:RUNNER_TEMP 'work'; $boot = Join-Path $work 'boot'
  New-Item -ItemType Directory -Force $boot | Out-Null
  Step 'the kit''s archive' { node release/archive.ts; git diff --exit-code marrow/kit_sum.blood }
  $caps = 'caps: [.Fs, .Process, .Env, .Clock, .Random, .Stdio]'
  @"
Package {
    name: "boot"
    version: "0.1.0"
    entry: "boot.main"
    toolchain: "$pinned"
    deps: [Dep { name: "marrow", source: .Git { url: "https://github.com/$env:GITHUB_REPOSITORY", rev: "$env:GITHUB_SHA", path: "marrow" }, $caps }]
    grants: [Grant { via: ["marrow", "updater"], source: .Git { url: "https://github.com/$env:GITHUB_REPOSITORY", path: "updater" }, $caps }]
}
"@ | Set-Content (Join-Path $boot 'package.blood')
  "namespace boot`n`npub fn main() -> u8 {`n    provide { std.sys.Host } { marrow.outside() }`n}`n" | Set-Content -NoNewline (Join-Path $boot 'main.blood')
  $env:MARROW_KIT = 'file:///' + ((Join-Path $root 'dist/kit') -replace '\\', '/')
  $env:MARROW_FROM = $work
  Step 'boot' { blood pkg lock } $boot
  foreach ($kind in 'starter', 'bare') {
    $app = "my_$kind"; $at = Join-Path $work $app
    $more = if ($kind -eq 'bare') { @('--bare') } else { @() }
    Step "new, $kind" { blood run -- new $app --name "My $kind" --id "com.example.$kind" @more } $boot
    Step "check, $kind" { blood check } $at
    Step "build, $kind" { cmd /c marrow.cmd build } $at 20
    Packed (Join-Path $at 'dist') "My $kind" $app $kind
  }
}
# The zip as a person has it: unpacked elsewhere, opened with nothing of the build around it.
function Packed([string]$dist, [string]$title, [string]$program, [string]$label) {
  $to = Join-Path $env:RUNNER_TEMP "unzipped/$label"
  Step "its zip, $label" {
    $zip = Get-ChildItem $dist -Filter *.zip | Select-Object -First 1
    Expand-Archive $zip.FullName $to -Force
    Copy-Item $zip.FullName $out -Force
    Get-ChildItem $to -Recurse -File | ForEach-Object { '{0,10} {1}' -f $_.Length, $_.FullName.Substring($to.Length) }
  }
  OnScreen "$to/$title/current/$program.exe" 'light' $label
}

. (Join-Path $PSScriptRoot 'windows_bar.ps1')
. (Join-Path $PSScriptRoot 'windows_update.ps1')
. (Join-Path $PSScriptRoot 'windows_pack.ps1')
. (Join-Path $PSScriptRoot 'windows_desk.ps1')
. (Join-Path $PSScriptRoot 'windows_use.ps1')
switch ($Part) {
  'setup' { Setup; exit 0 }
  'libraries' { Libraries }
  'examples' { Examples }
  'window' { Window }
  'marrow' { Marrow }
  'update' { Update }
  'pack' { Pack-Part }
  'sealed' { Sealed-Part }
  'install' { Install-Part }
  'desk' { DeskPart }
  'use' { Use-Part }
  'titlebar' { TitleBar }
  default { throw "no part $Part" }
}
Done
