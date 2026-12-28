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

function ConvertTo-ClinicalRtf([string]$text, [string]$html) {
  $bold = [bool[]]::new($text.Length)
  $cursor = 0
  foreach ($match in [regex]::Matches($html, '(?is)<span\b(?=[^>]*(?:data-ohcon-bold="1"|font-weight:\s*(?:bold|[6-9]00)))[^>]*>(.*?)</span>')) {
    $fragment = [regex]::Replace($match.Groups[1].Value, '<[^>]+>', '')
    $fragment = [System.Net.WebUtility]::HtmlDecode($fragment).Replace([char]0xA0, ' ')
    if (-not $fragment) { continue }
    $index = $text.IndexOf($fragment, $cursor, [StringComparison]::Ordinal)
    if ($index -lt 0) { continue }
    for ($offset = 0; $offset -lt $fragment.Length; $offset++) { $bold[$index + $offset] = $true }
    $cursor = $index + $fragment.Length
  }

  $builder = [System.Text.StringBuilder]::new()
  [void]$builder.Append('{\rtf1\ansi\deff0{\fonttbl{\f0 Tahoma;}}{\colortbl;\red122\green58\blue220;}\uc1\f0\fs16\cf1\b0 ')
  $wasBold = $false
  for ($index = 0; $index -lt $text.Length; $index++) {
    $isBold = $bold[$index]
    if ($isBold -ne $wasBold) {
      [void]$builder.Append($(if ($isBold) { '\b ' } else { '\b0 ' }))
      $wasBold = $isBold
    }
    $char = $text[$index]
    $code = [int]$char
    if ($char -eq "`r" -or $char -eq "`n" -or $code -eq 0x2028) {
      if ($char -eq "`r" -and $index + 1 -lt $text.Length -and $text[$index + 1] -eq "`n") { $index++ }
      [void]$builder.Append('\line ')
    } elseif ($char -eq '\' -or $char -eq '{' -or $char -eq '}') {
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
  $clinical = ConvertTo-ClinicalRtf 'Normal bold & clear end' '<div data-ohcon-clinical-copy="1"><span>Normal </span><span data-ohcon-bold="1">bold &amp; clear</span><span> end</span></div>'
  if ($clinical -notmatch 'Tahoma' -or $clinical -notmatch '\\red122\\green58\\blue220' -or
      $clinical -notmatch '\\fs16\\cf1\\b0' -or $clinical -notmatch '\\b bold & clear\\b0') {
    throw 'Clinical Notes RTF conversion self-test failed.'
  }
  $card = ConvertTo-ClinicalRtf 'Loratadine (Haylor) 1mg/1ml XX mls given PO at' '<span style="font-weight: 700;"><span style="font-family: Tahoma;">Loratadine (Haylor) 1mg/1ml</span></span><span> XX mls given PO at</span>'
  if ($card -notmatch '\\b Loratadine \(Haylor\) 1mg/1ml\\b0  XX mls given PO at') {
    throw 'Clinical Notes card bold self-test failed.'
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
      if ($html.Contains('data-ohcon-clinical-copy="1"')) {
        $rich = ConvertTo-ClinicalRtf $plain $html
      } else {
        $encodedRtf = [regex]::Match($html, 'data-ohcon-rtf="([A-Za-z0-9+/=]+)"')
        if ($encodedRtf.Success) {
          $rich = [System.Text.Encoding]::ASCII.GetString([Convert]::FromBase64String($encodedRtf.Groups[1].Value))
        } else {
          $rich = ConvertTo-MedtechRtf $plain ($html.Contains('data-ohcon-summary-format="soap"'))
        }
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
