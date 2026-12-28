param([switch]$Stop, [switch]$SelfTest)

$ErrorActionPreference = 'Stop'
$pidFile = Join-Path $PSScriptRoot 'medtech-clipboard-helper.pid'

if ($Stop) {
  if (Test-Path -LiteralPath $pidFile) {
    $helperPid = [int](Get-Content -LiteralPath $pidFile -Raw)
    $process = Get-CimInstance Win32_Process -Filter "ProcessId=$helperPid" -ErrorAction SilentlyContinue
    if ($process -and $process.CommandLine -like '*medtech-clipboard-helper.ps1*') {
      Stop-Process -Id $helperPid
    }
    Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
  }
  return
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System.Runtime.InteropServices;
public static class ClipboardSequence {
  [DllImport("user32.dll")]
  public static extern uint GetClipboardSequenceNumber();
}
'@

function ConvertTo-MedtechRtf([string]$text, [bool]$soap = $false) {
  $lines = [regex]::Split($text, "`r`n?|`n|$([char]0x2028)")
  $builder = [System.Text.StringBuilder]::new()
  if ($soap) {
    [void]$builder.Append('{\rtf1\ansi\deff0{\fonttbl{\f0 Tahoma;}}{\colortbl;\red107\green63\blue160;}\uc1\f0\fs16\cf1 ')
  } else {
    [void]$builder.Append('{\rtf1\ansi\deff0{\fonttbl{\f0 Arial;}}\uc1\f0\fs20 ')
  }
  $first = $true
  foreach ($line in $lines) {
    if (-not $first) { [void]$builder.Append('\line ') }
    $first = $false
    $isHeading = $line -match '^[SOAP]\s*[\u2014:-]\s*(Subjective|Objective|Assessment|Plan)\s*$' -or
      $line -match '^[^:\r\n]{1,80}:\s*$'
    if ($line -match '^(TRIAGE LEVEL|START TIME|END TIME|Allergies|Medical history|Current medications):\s*$') {
      $isHeading = $false
    }
    if ($isHeading) { [void]$builder.Append('{\b ') }
    foreach ($char in $line.ToCharArray()) {
      $code = [int]$char
      if ($char -eq '\' -or $char -eq '{' -or $char -eq '}') {
        [void]$builder.Append('\').Append($char)
      } elseif ($char -eq "`t") {
        [void]$builder.Append('\tab ')
      } elseif ($code -gt 127) {
        if ($code -gt 32767) { $code -= 65536 }
        [void]$builder.Append("\u$code`?")
      } else {
        [void]$builder.Append($char)
      }
    }
    if ($isHeading) { [void]$builder.Append('}') }
  }
  [void]$builder.Append('}')
  return $builder.ToString()
}

if ($SelfTest) {
  $sample = "S $([char]0x2014) Subjective$([char]0x2028)Allergies:$([char]0x2028)Normal text$([char]0x2028)Assessment:"
  $result = ConvertTo-MedtechRtf $sample
  if ($result -notmatch '\\fs20 ' -or $result -notmatch '\\b S ' -or $result -match '\{\\b Allergies:\}' -or
      $result -notmatch '\\line Allergies:\\line Normal text\\line ' -or
      $result -notmatch '\{\\b Assessment:\}') {
    throw 'RTF conversion self-test failed.'
  }
  $soapResult = ConvertTo-MedtechRtf $sample $true
  if ($soapResult -notmatch 'Tahoma' -or $soapResult -notmatch '\\fs16\\cf1' -or
      $soapResult -notmatch '\\red107\\green63\\blue160' -or $soapResult -notmatch '\\b S ') {
    throw 'SOAP RTF conversion self-test failed.'
  }
  Write-Output 'RTF conversion self-test passed.'
  return
}

$mutex = [System.Threading.Mutex]::new($false, 'Local\OHCONMedtechClipboardHelper')
if (-not $mutex.WaitOne(0)) { return }
try {
  [IO.File]::WriteAllText($pidFile, [string]$PID)
  $lastSequence = [ClipboardSequence]::GetClipboardSequenceNumber()
  while ($true) {
    [System.Threading.Thread]::Sleep(200)
    $sequence = [ClipboardSequence]::GetClipboardSequenceNumber()
    if ($sequence -eq $lastSequence) { continue }
    try {
      $clipboard = [System.Windows.Forms.Clipboard]::GetDataObject()
      $lastSequence = $sequence
      if (-not $clipboard -or -not $clipboard.GetDataPresent([System.Windows.Forms.DataFormats]::Html)) { continue }
      $html = [string]$clipboard.GetData([System.Windows.Forms.DataFormats]::Html)
      if (-not $html.Contains('data-ohcon-medtech-copy="1"')) { continue }
      $plain = [string]$clipboard.GetData([System.Windows.Forms.DataFormats]::UnicodeText)
      if ([string]::IsNullOrWhiteSpace($plain)) { continue }
      $encodedRtf = [regex]::Match($html, 'data-ohcon-rtf="([A-Za-z0-9+/=]+)"')
      if ($encodedRtf.Success) {
        $rich = [System.Text.Encoding]::ASCII.GetString([Convert]::FromBase64String($encodedRtf.Groups[1].Value))
      } else {
        $rich = ConvertTo-MedtechRtf $plain ($html.Contains('data-ohcon-summary-format="soap"'))
      }
      $replacement = [System.Windows.Forms.DataObject]::new()
      $replacement.SetData([System.Windows.Forms.DataFormats]::Rtf, $rich)
      $replacement.SetData([System.Windows.Forms.DataFormats]::UnicodeText, $plain)
      [System.Windows.Forms.Clipboard]::SetDataObject($replacement, $true)
    } catch [System.Runtime.InteropServices.ExternalException] {
      $lastSequence = 0
    } catch {
      # Clipboard content is never logged or sent elsewhere.
    }
  }
} finally {
  Remove-Item -LiteralPath $pidFile -ErrorAction SilentlyContinue
  $mutex.ReleaseMutex()
  $mutex.Dispose()
}
