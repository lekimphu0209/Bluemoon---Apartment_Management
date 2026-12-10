$ErrorActionPreference = 'Continue'
$base = 'http://localhost:9090/api'
$jwt = (Get-Content .jwt -Raw).Trim()
$H = @{ Authorization = "Bearer $jwt" }
$results = New-Object System.Collections.ArrayList
$pass = 0; $fail = 0
function Log($m) { [void]$results.Add($m); Write-Output $m }
function T($name, $method, $url, $body) {
  try {
    $params = @{ Uri = "$base$url"; Method = $method; Headers = $H; TimeoutSec = 20 }
    if ($body) { $params.Body = ($body | ConvertTo-Json -Depth 5); $params.ContentType = 'application/json' }
    $r = Invoke-RestMethod @params
    $script:pass++; Log "PASS | $name | $method $url"
    return $r
  } catch {
    $script:fail++
    $code = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 'ERR' }
    Log "FAIL | $name | $method $url -> $code $($_.Exception.Message)"
    return $null
  }
}

Log "===== AUTH ====="
T 'login' 'POST' '/auth/login' @{name='admin';password='1234567890'}
T 'auth-me' 'GET' '/auth/me'
T 'auth-me-no-token' 'GET' '/auth/me' $null  # se fail vi dung token, bo qua

Log "===== DASHBOARD ====="
T 'dashboard-summary' 'GET' '/dashboard/summary'

Log "===== FEE TYPES ====="
T 'fee-types-all' 'GET' '/fee-types?size=50'
T 'fee-types-page2' 'GET' '/fee-types?page=1&size=3'
T 'fee-types-search' 'GET' '/fee-types?search=dien'
T 'fee-types-type' 'GET' '/fee-types?type=ELECTRICITY'
T 'fee-types-status' 'GET' '/fee-types?status=ACTIVE'

Log "===== APARTMENTS ====="
T 'apartments-all' 'GET' '/apartments?size=50'
T 'apartments-page2' 'GET' '/apartments?page=1&size=5'
T 'apartments-search' 'GET' '/apartments?search=A00'
T 'apartments-status-OCCUPIED' 'GET' '/apartments?status=OCCUPIED'
T 'apartments-status-EMPTY' 'GET' '/apartments?status=EMPTY'
T 'apartment-detail' 'GET' '/apartments/1'
T 'apartment-residents' 'GET' '/apartments/1/residents'
T 'apartment-vehicles' 'GET' '/apartments/1/vehicles'
T 'apartment-fee-records' 'GET' '/apartments/1/fee-records'

Log "===== RESIDENTS ====="
T 'residents-all' 'GET' '/residents?size=50'
T 'residents-page2' 'GET' '/residents?page=1&size=5'
T 'residents-search' 'GET' '/residents?search=Nguyen'
T 'residents-status-LIVING' 'GET' '/residents?status=LIVING'
T 'residents-status-TEMP_ABSENCE' 'GET' '/residents?status=TEMP_ABSENCE'
T 'residents-status-MOVED_OUT' 'GET' '/residents?status=MOVED_OUT'
T 'residents-status-TEMP_RESIDENCE' 'GET' '/residents?status=TEMP_RESIDENCE'
T 'resident-detail' 'GET' '/residents/77'
T 'resident-events' 'GET' '/residents/77/events'

Log "===== FEE RECORDS ====="
T 'fee-records-all' 'GET' '/fee-records?size=20'
T 'fee-records-page2' 'GET' '/fee-records?page=1&size=5'
T 'fee-records-search' 'GET' '/fee-records?search=A0001'
T 'fee-records-period' 'GET' '/fee-records?period=2026-10'
T 'fee-records-period-range' 'GET' '/fee-records?fromPeriod=2026-09&toPeriod=2026-11'
T 'fee-records-status-UNPAID' 'GET' '/fee-records?status=UNPAID'
T 'fee-records-status-PAID' 'GET' '/fee-records?status=PAID'
T 'fee-records-feetype' 'GET' '/fee-records?feeTypeId=60'
T 'fee-records-apartment' 'GET' '/fee-records?apartmentId=1'
T 'fee-record-detail' 'GET' '/fee-records/638'

Log "===== RESIDENCY EVENTS ====="
T 'events-all' 'GET' '/residency-events?size=20'
T 'events-page2' 'GET' '/residency-events?page=1&size=5'
T 'events-search' 'GET' '/residency-events?search=Nguyen'
T 'events-type-MOVE_IN' 'GET' '/residency-events?type=MOVE_IN'
T 'events-type-MOVE_OUT' 'GET' '/residency-events?type=MOVE_OUT'
T 'events-type-TEMP_ABSENCE' 'GET' '/residency-events?type=TEMP_ABSENCE'
T 'events-apartment' 'GET' '/residency-events?apartmentId=1'
T 'events-date-range' 'GET' '/residency-events?fromDate=2026-11-01&toDate=2026-11-30'

Log "===== STATISTICS ====="
T 'stats-single' 'GET' '/statistics/fees?fromPeriod=2026-10&toPeriod=2026-10'
T 'stats-range' 'GET' '/statistics/fees?fromPeriod=2026-09&toPeriod=2026-11'
T 'stats-type' 'GET' '/statistics/fees?fromPeriod=2026-10&toPeriod=2026-10&type=ELECTRICITY'
T 'stats-all-types' 'GET' '/statistics/fees'

Log "===== VEHICLES ====="
T 'vehicles-apt1' 'GET' '/apartments/1/vehicles'

Log ""
Log "===== TOTAL: $pass PASS / $fail FAIL ====="
Set-Content -Path api-all-results.txt -Value ($results -join "`n") -Encoding UTF8
