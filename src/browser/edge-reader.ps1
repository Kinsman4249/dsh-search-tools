param(
  [Parameter(Mandatory=$true)][string]$Url,
  [Parameter(Mandatory=$true)][string]$OutFile,
  [string]$Mode = "launch",
  [int]$Port = 9333
)

$ErrorActionPreference = "Stop"
$profileDir = Join-Path $env:TEMP "dsh-edge-profile"
$target = $null

function Get-PageTarget {
  $deadline = (Get-Date).AddSeconds(35)
  while ((Get-Date) -lt $deadline) {
    try {
      $targets = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/json" -TimeoutSec 3
      $page = $targets | Where-Object { $_.type -eq "page" -and $_.webSocketDebuggerUrl } | Select-Object -First 1
      if ($null -ne $page) { return $page }
    } catch { }
    Start-Sleep -Milliseconds 500
  }
  throw "Edge debugging target did not appear"
}

if ($Mode -eq "launch") {
  $args = "--user-data-dir=`"$profileDir`" --remote-debugging-port=$Port --no-first-run --no-default-browser-check --disable-features=msEdgeFirstRunExperience `"$Url`""
  Start-Process -FilePath "msedge.exe" -ArgumentList $args
}

$target = Get-PageTarget
$ws = [System.Net.WebSockets.ClientWebSocket]::new()
$ct = [System.Threading.CancellationToken]::None
$ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl, $ct).GetAwaiter().GetResult()

function Send-Cdp([int]$Id, [string]$Method, [hashtable]$Params) {
  $message = @{ id = $Id; method = $Method; params = $Params } | ConvertTo-Json -Depth 8 -Compress
  $bytes = [System.Text.Encoding]::UTF8.GetBytes($message)
  $segment = [ArraySegment[byte]]::new($bytes)
  $ws.SendAsync($segment, [System.Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).GetAwaiter().GetResult()
  $buffer = New-Object byte[] 1048576
  $stream = New-Object System.IO.MemoryStream
  do {
    $result = $ws.ReceiveAsync([ArraySegment[byte]]::new($buffer), $ct).GetAwaiter().GetResult()
    $stream.Write($buffer, 0, $result.Count)
  } while (-not $result.EndOfMessage)
  return [System.Text.Encoding]::UTF8.GetString($stream.ToArray())
}

$expression = "JSON.stringify({title:document.title,url:location.href,text:document.body?document.body.innerText:'',html:document.documentElement?document.documentElement.outerHTML:''})"
$raw = Send-Cdp -Id 1 -Method "Runtime.evaluate" -Params @{ expression = $expression; returnByValue = $true }
$response = $raw | ConvertFrom-Json
$value = $response.result.result.value | ConvertFrom-Json
$value | ConvertTo-Json -Depth 6 | Set-Content -Path $OutFile -Encoding UTF8
$ws.Dispose()
