$ErrorActionPreference = 'Continue'
$base = 'http://localhost:9090/api'
$jwt = (Get-Content .jwt -Raw).Trim()
$H = @{ Authorization = "Bearer $jwt" }
$out = New-Object System.Collections.ArrayList
function Log($m) { [void]$out.Add($m); Write-Output $m }
function T($name, $script) {
  try { $r = & $script; Log "PASS | $name | $r" } catch { Log "FAIL | $name | $($_.Exception.Message)" }
}

# --- Lay danh sach fee records UNPAID ky 2026-12 ---
$recs = (Invoke-RestMethod "$base/fee-records?period=2026-12&status=UNPAID&size=300" -Headers $H).content
Log "UNPAID 2026-12: $($recs.Count) records"

$elec = $recs | Where-Object { $_.feeTypeType -eq 'ELECTRICITY' -and $_.amount -eq $null } | Select-Object -First 1
$water = $recs | Where-Object { $_.feeTypeType -eq 'WATER' -and $_.amount -eq $null } | Select-Object -First 1
$park = $recs | Where-Object { $_.feeTypeType -eq 'PARKING_MOTORBIKE' -and $_.amount -gt 0 } | Select-Object -First 1
$svc = $recs | Where-Object { $_.feeTypeType -eq 'SERVICE' } | Select-Object -First 1

Log "ELEC: id=$($elec.id) apt=$($elec.apartmentNumber) amount=null"
Log "WATER: id=$($water.id) apt=$($water.apartmentNumber) amount=null"
Log "PARKING(bike>0): id=$($park.id) apt=$($park.apartmentNumber) amount=$($park.amount)"
Log "SERVICE: id=$($svc.id) apt=$($svc.apartmentNumber) amount=$($svc.amount)"

# --- F-TP-09: nhap so tien cho dien/nuoc (MANUAL) ---
T 'set-amount-elec' {
  $r = Invoke-RestMethod "$base/fee-records/$($elec.id)/amount" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"amount":685000,"note":"Chi so 456"}'
  "amount=$($r.amount) status=$($r.status)"
}
T 'set-amount-water' {
  $r = Invoke-RestMethod "$base/fee-records/$($water.id)/amount" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"amount":125000}'
  "amount=$($r.amount)"
}
# set amount cho record DA THU -> phai loi 409
$paidRec = (Invoke-RestMethod "$base/fee-records?period=2026-10&status=PAID&size=1" -Headers $H).content[0]
try {
  Invoke-RestMethod "$base/fee-records/$($paidRec.id)/amount" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"amount":1000}' | Out-Null
  Log "FAIL | set-amount-paid | 200 (should be 409)"
} catch {
  $c = [int]$_.Exception.Response.StatusCode
  Log "PASS | set-amount-paid-409 | $c"
}

# --- Thu phi 1 record ---
T 'collect-elec' {
  $r = Invoke-RestMethod "$base/fee-records/$($elec.id)/collect" -Method POST -Headers $H -ContentType 'application/json' -Body '{"paidDate":"2026-11-29","note":"Thu tien mat"}'
  "status=$($r.status) paidDate=$($r.paidDate) by=$($r.collectedByName)"
}
# collect lai -> 409
try {
  Invoke-RestMethod "$base/fee-records/$($elec.id)/collect" -Method POST -Headers $H -ContentType 'application/json' -Body '{"paidDate":"2026-11-29"}' | Out-Null
  Log "FAIL | collect-again | 200"
} catch { Log "PASS | collect-again-409 | $([int]$_.Exception.Response.StatusCode)" }

# --- Uncollect ---
T 'uncollect-elec' {
  $r = Invoke-RestMethod "$base/fee-records/$($elec.id)/uncollect" -Method POST -Headers $H
  "status=$($r.status)"
}

# --- Dong gop ---
T 'contribution' {
  $r = Invoke-RestMethod "$base/fee-records/contributions" -Method POST -Headers $H -ContentType 'application/json' -Body '{"apartmentId":1,"feeTypeId":67,"amount":750000,"paidDate":"2026-11-29","note":"Quy tu thien T11"}'
  "status=$($r.status) contrib=$($r.contribution) amount=$($r.amount)"
}

# --- Vehicle: them xe -> parking record ky sau se tinh theo xe ---
T 'vehicle-add' {
  $r = Invoke-RestMethod "$base/apartments/1/vehicles" -Method POST -Headers $H -ContentType 'application/json' -Body '{"type":"MOTORBIKE","plate":"29A9-99999"}'
  "id=$($r.id) plate=$($r.plate)"
}
$vehId = $null
try { $vehId = (Invoke-RestMethod "$base/apartments/1/vehicles" -Headers $H)[-1].id } catch {}

# --- Residency event: tao MOVE_IN cho 1 nguoi, roi TEMP_ABSENCE ---
$residents = (Invoke-RestMethod "$base/residents?size=5" -Headers $H).content
$r0 = $residents[0]
T 'event-temp-absence' {
  $r = Invoke-RestMethod "$base/residency-events" -Method POST -Headers $H -ContentType 'application/json' -Body (@{type='TEMP_ABSENCE';residentId=$r0.id;eventDate='2026-11-15';fromDate='2026-11-15';toDate='2026-11-30'} | ConvertTo-Json)
  "id=$($r.id) type=$($r.type)"
}
T 'resident-status-after' {
  $r = Invoke-RestMethod "$base/residents/$($r0.id)" -Headers $H
  "status=$($r.status)"
}

# --- Statistics 2026-11 ---
T 'statistics-2026-11' {
  $r = Invoke-RestMethod "$base/statistics/fees?fromPeriod=2026-09&toPeriod=2026-11" -Headers $H
  "rows=$($r.rows.Count) expected=$($r.total.expected) paid=$($r.total.paid) unpaid=$($r.total.unpaid) paidAmt=$($r.total.paidAmount)"
}

# --- Dashboard ---
T 'dashboard' {
  $r = Invoke-RestMethod "$base/dashboard/summary" -Headers $H
  "apts=$($r.apartmentCount) res=$($r.residentCount) occupied=$($r.occupiedCount) unpaid=$($r.unpaidAmount) paid=$($r.paidAmount)"
}

# --- Residency events list co filter ngay ---
T 'events-filter-date' {
  $r = Invoke-RestMethod "$base/residency-events?fromDate=2026-11-01&toDate=2026-11-30&size=5" -Headers $H
  "total=$($r.totalElements) latest-flag=$($r.content[0].latest)"
}

Set-Content -Path v2-test-results.txt -Value ($out -join "`n") -Encoding UTF8
"DONE $($out.Count) lines"
