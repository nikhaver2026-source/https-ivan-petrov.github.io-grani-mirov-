$ErrorActionPreference='Stop'
Expand-Archive -LiteralPath windows.zip -DestinationPath game
$state=Get-MpComputerStatus
if(-not $state.AntivirusEnabled){throw 'Antivirus is disabled'}
Write-Host "Defender engine $($state.AMEngineVersion), signatures $($state.AntivirusSignatureVersion)"
$scan=(Get-ChildItem "$env:ProgramData\Microsoft\Windows Defender\Platform\*\MpCmdRun.exe" | Sort-Object LastWriteTime | Select-Object -Last 1).FullName
if(!$scan){$scan="$env:ProgramFiles\Windows Defender\MpCmdRun.exe"}
& $scan -Scan -ScanType 3 -File (Resolve-Path game).Path
if($LASTEXITCODE -ne 0){throw 'Defender scan failed'}
Write-Host "Defender scan passed"
$process=Start-Process -FilePath (Resolve-Path game\Lenta44.exe).Path -WorkingDirectory (Resolve-Path game).Path -PassThru
try{
 for($i=0;$i -lt 35;$i++){
  Start-Sleep -Seconds 1
  if($process.HasExited){throw "Launcher exited: $($process.ExitCode)"}
  $listening=Get-NetTCPConnection -LocalAddress 127.0.0.1 -LocalPort 44731 -State Listen -ErrorAction SilentlyContinue
  if($listening.OwningProcess -eq $process.Id){break}
 }
 if($listening.OwningProcess -ne $process.Id){throw 'No local game server'}
 Start-Sleep -Seconds 6
 if($process.HasExited){throw 'Launcher stopped'}
 Write-Host 'Windows launcher started and owns local speech server'
}finally{if(!$process.HasExited){Stop-Process -Id $process.Id}}
$edge="${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
if(!(Test-Path $edge)){$edge="$env:ProgramFiles\Google\Chrome\Application\chrome.exe"}
$url=([uri](Resolve-Path game\Lenta-44.html).Path).AbsoluteUri
$env:BROWSER_TEST=$edge
$env:GAME_TEST=$url
@'
import os,subprocess,tempfile
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
 args=[os.environ['BROWSER_TEST'],'--headless=new','--disable-gpu','--no-first-run','--virtual-time-budget=12000','--dump-dom','--user-data-dir='+tmp,os.environ['GAME_TEST']]
 r=subprocess.run(args,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=85)
 print('Browser return code',r.returncode,'document length',len(r.stdout))
 assert b'data-loaded="yes"' in r.stdout
 print('Browser loaded game')
'@ | python -
if($LASTEXITCODE -ne 0){throw 'Browser game check failed'}
