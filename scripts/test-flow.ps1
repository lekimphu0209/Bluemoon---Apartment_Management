$ErrorActionPreference = 'Continue'
$base = 'http://localhost:9090/api'
$jwt = (Get-Content .jwt -Raw).Trim()
$H = @{ Authorization = "Bearer $jwt" }
$results = New-Object System.Collections.ArrayList
$pass = 0; $fail = 0
function Log($m) { [void]$results.Add($m); Write-Output $m }
function T($name, $script) {
  try { $r = & $script; $script:pass++; Log "PASS | $name | $r" }
  catch { $script:fail++; Log "FAIL | $name | $($_.Exception.Message)" }
}

Log "===== LUONG: DANG NHAP -> TUNG TRANG ====="
T '01-login' { "token-len=$((Get-Content .jwt -Raw).Trim().Length)" }
T '02-auth-me' { $r = Invoke-RestMethod "$base/auth/me" -Headers $H; "user=$($r.name) role=$($r.role)" }
T '03-dashboard' { $r = Invoke-RestMethod "$base/dashboard/summary" -Headers $H; "apts=$($r.apartmentCount) res=$($r.residentCount)" }
T '04-khoan-thu-list' { $r = (Invoke-RestMethod "$base/fee-types?size=10&page=0" -Headers $H); "total=$($r.totalElements) page0=$($r.content.Count)" }
T '05-can-ho-list' { $r = (Invoke-RestMethod "$base/apartments?size=10&page=0" -Headers $H); "total=$($r.totalElements)" }
T '06-nguoi-dan-list' { $r = (Invoke-RestMethod "$base/residents?size=10&page=0" -Headers $H); "total=$($r.totalElements)" }
T '07-thu-phi-list' { $r = (Invoke-RestMethod "$base/fee-records?size=10&page=0" -Headers $H); "total=$($r.totalElements)" }
T '08-thu-phi-filters' { $r = (Invoke-RestMethod "$base/fee-records?size=10&feeTypeId=60&period=2026-10&status=UNPAID" -Headers $H); "filtered=$($r.totalElements)" }
T '09-bien-dong-list' { $r = (Invoke-RestMethod "$base/residency-events?size=10&page=0" -Headers $H); "total=$($r.totalElements)" }
T '10-thong-ke' { $r = Invoke-RestMethod "$base/statistics/fees?fromPeriod=2026-09&toPeriod=2026-11" -Headers $H; "rows=$($r.rows.Count)" }
T '11-tai-khoan' { $r = Invoke-RestMethod "$base/auth/me" -Headers $H; "name=$($r.name)" }

Log "===== LUONG: CHI TIET (click vao 1 dong) ====="
$apt1 = (Invoke-RestMethod "$base/apartments?size=1" -Headers $H).content[0]
$res1 = (Invoke-RestMethod "$base/residents?size=1" -Headers $H).content[0]
$ft1 = (Invoke-RestMethod "$base/fee-types?size=1" -Headers $H).content[0]
$fr1 = (Invoke-RestMethod "$base/fee-records?size=1" -Headers $H).content[0]
T '12-can-ho-detail' { $r = Invoke-RestMethod "$base/apartments/$($apt1.id)" -Headers $H; "num=$($r.apartmentNumber)" }
T '13-can-ho-residents' { $r = Invoke-RestMethod "$base/apartments/$($apt1.id)/residents" -Headers $H; "count=$($r.Count)" }
T '14-can-ho-vehicles' { $r = Invoke-RestMethod "$base/apartments/$($apt1.id)/vehicles" -Headers $H; "count=$($r.Count)" }
T '15-can-ho-feerecords' { $r = Invoke-RestMethod "$base/apartments/$($apt1.id)/fee-records" -Headers $H; "count=$($r.Count)" }
T '16-nguoi-dan-detail' { $r = Invoke-RestMethod "$base/residents/$($res1.id)" -Headers $H; "name=$($r.fullName)" }
T '17-nguoi-dan-events' { $r = Invoke-RestMethod "$base/residents/$($res1.id)/events" -Headers $H; "count=$($r.Count)" }
T '18-khoan-thu-detail' { $r = Invoke-RestMethod "$base/fee-types/$($ft1.id)" -Headers $H; "name=$($r.name)" }
T '19-thu-phi-detail' { $r = Invoke-RestMethod "$base/fee-records/$($fr1.id)" -Headers $H; "apt=$($r.apartmentNumber)" }

Log ""
Log "===== TOTAL: $pass PASS / $fail FAIL ====="
Set-Content -Path flow-results.txt -Value ($results -join "`n") -Encoding UTF8
