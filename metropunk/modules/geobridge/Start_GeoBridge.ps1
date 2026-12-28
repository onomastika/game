$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName Microsoft.VisualBasic
$base = $PSScriptRoot
try {
    $link = [Microsoft.VisualBasic.Interaction]::InputBox('Paste a full OSM, Google Maps or Yandex Maps link:', 'GeoBridge', [Windows.Forms.Clipboard]::GetText())
    if ([string]::IsNullOrWhiteSpace($link)) { exit 0 }
    $runtime = Join-Path $base 'runtime'
    $exe = Join-Path $runtime 'python.exe'
    if (!(Test-Path $exe)) {
        $arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') {'arm64'} elseif ([Environment]::Is64BitOperatingSystem) {'amd64'} else {'win32'}
        $stage = Join-Path $base ('runtime-stage-' + [guid]::NewGuid())
        New-Item -ItemType Directory -Path $stage | Out-Null
        try {
            $zip = Join-Path $stage 'python.zip'
            [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
            Write-Host 'Downloading portable Python from python.org (first launch only)...'
            Invoke-WebRequest -UseBasicParsing -Uri "https://www.python.org/ftp/python/3.12.10/python-3.12.10-embed-$arch.zip" -OutFile $zip -TimeoutSec 120
            $unpacked = Join-Path $stage 'unpacked'
            Expand-Archive -LiteralPath $zip -DestinationPath $unpacked
            $candidate = Join-Path $unpacked 'python.exe'
            if (!(Test-Path $candidate)) { throw 'Portable runtime is incomplete' }
            $sig = Get-AuthenticodeSignature -FilePath $candidate
            if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'Python Software Foundation') { throw 'Python executable signature could not be verified' }
            Add-Content -LiteralPath (Join-Path $unpacked 'python312._pth') -Value '..' -Encoding ASCII
            & $candidate -c 'import sys, ssl, xml.etree.ElementTree; assert sys.version_info[:2] == (3,12)'
            if ($LASTEXITCODE -ne 0) { throw 'Portable runtime self-test failed' }
            if (Test-Path $runtime) { throw 'Existing incomplete runtime folder; rename it and retry' }
            Move-Item -LiteralPath $unpacked -Destination $runtime
        } finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
    }
    $runner = Join-Path $base 'runner.py'
    $out = & $exe $runner --link $link
    if ($LASTEXITCODE -eq 2) {
        $dlg = New-Object Windows.Forms.OpenFileDialog
        $dlg.Filter = 'OSM files|*.osm;*.xml;*.txt|All files|*.*'
        if ($dlg.ShowDialog() -ne [Windows.Forms.DialogResult]::OK) { exit 0 }
        $out = & $exe $runner --link $link --local $dlg.FileName
    }
    if ($LASTEXITCODE -ne 0) { throw 'Import failed. See console for details.' }
    $dest = [string]($out | Select-Object -Last 1)
    $html = Join-Path $dest 'MetroPunk.html'
    if (!(Test-Path $html)) { throw 'Output HTML not found' }
    Start-Process -FilePath $html
} catch {
    [Windows.Forms.MessageBox]::Show($_.Exception.Message, 'GeoBridge error') | Out-Null
    exit 1
}
