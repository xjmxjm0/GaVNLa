$ErrorActionPreference="Stop"
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
node tools/build.mjs
if ($LASTEXITCODE) { throw 'Page build failed' }
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /target:winexe /optimize+ /codepage:65001 /r:System.Windows.Forms.dll '/win32icon:tools\GaVNLa.ico' '/out:启动旮VN旯.exe' 'tools\Launcher.cs'
if ($LASTEXITCODE) { throw 'Launcher build failed' }
