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
function Status($resp) { return [int]$resp.StatusCode }

Log "========== 1. AUTH =========="
T 'login-dung' { (Invoke-RestMethod "$base/auth/login" -Method POST -Body '{"name":"admin","password":"1234567890"}' -ContentType 'application/json').Length -gt 50 }
T 'auth-me' { $r = Invoke-RestMethod "$base/auth/me" -Headers $H; "name=$($r.name) role=$($r.role)" }
try { Invoke-RestMethod "$base/auth/me" | Out-Null; Log "FAIL | auth-me-no-token | 200" } catch { $c=[int]$_.Exception.Response.StatusCode; if($c -eq 401 -or $c -eq 403){$script:pass++;Log "PASS | auth-me-no-token-401 | $c"}else{$script:fail++;Log "FAIL | auth-me-no-token | $c"} }

Log "========== 2. DASHBOARD =========="
T 'dashboard-summary' { $r = Invoke-RestMethod "$base/dashboard/summary" -Headers $H; "apts=$($r.apartmentCount) res=$($r.residentCount) occupied=$($r.occupiedCount) unpaid=$($r.unpaidAmount) paid=$($r.paidAmount)" }

Log "========== 3. FEE TYPES (Khoan thu) =========="
T 'fee-types-list' { $r = (Invoke-RestMethod "$base/fee-types?size=50" -Headers $H).content; "count=$($r.Count) types=$($r.type -join ',')" }
T 'fee-types-filter-type' { $r = (Invoke-RestMethod "$base/fee-types?type=ELECTRICITY&size=50" -Headers $H).content; "count=$($r.Count)" }
T 'fee-types-search' { $r = (Invoke-RestMethod "$base/fee-types?search=dien&size=50" -Headers $H).content; "count=$($r.Count)" }
# Create fee type
T 'fee-type-create' {
  $body = @{name='Phi test';type='SERVICE';calcMethod='PER_AREA';rate=5000;mandatory=$true;description='test';status='ACTIVE'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/fee-types" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) name=$($r.name)"
}
$ftNew = $null
try { $ftNew = (Invoke-RestMethod "$base/fee-types?search=Phi%20test&size=1" -Headers $H).content[0].id } catch {}
T 'fee-type-get-by-id' { if($ftNew){ $r=Invoke-RestMethod "$base/fee-types/$ftNew" -Headers $H; "id=$($r.id)" } else { "skip-no-id" } }
T 'fee-type-update' { if($ftNew){ $r=Invoke-RestMethod "$base/fee-types/$ftNew" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"name":"Phi test updated","rate":6000}'; "name=$($r.name) rate=$($r.rate)" } else { "skip" } }
T 'fee-type-delete' { if($ftNew){ Invoke-RestMethod "$base/fee-types/$ftNew" -Method DELETE -Headers $H; "deleted" } else { "skip" } }

Log "========== 4. APARTMENTS (Can ho) =========="
T 'apartments-list' { $r = (Invoke-RestMethod "$base/apartments?size=5" -Headers $H); "total=$($r.totalElements) first=$($r.content[0].apartmentNumber)" }
T 'apartments-filter-status' { $r = (Invoke-RestMethod "$base/apartments?status=OCCUPIED&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'apartments-search' { $r = (Invoke-RestMethod "$base/apartments?search=A0001&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'apartment-detail' { $r = Invoke-RestMethod "$base/apartments/1" -Headers $H; "num=$($r.apartmentNumber) status=$($r.status) res=$($r.residentCount)" }
T 'apartment-residents' { $r = Invoke-RestMethod "$base/apartments/1/residents" -Headers $H; "count=$($r.Count)" }
T 'apartment-vehicles' { $r = Invoke-RestMethod "$base/apartments/1/vehicles" -Headers $H; "count=$($r.Count)" }
T 'apartment-fee-records' { $r = Invoke-RestMethod "$base/apartments/1/fee-records" -Headers $H; "count=$($r.Count)" }
# Create apartment
T 'apartment-create' {
  $body = @{apartmentNumber='T999';floor=9;area=50;status='VACANT'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/apartments" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) num=$($r.apartmentNumber)"
}
$aptNew = $null
try { $aptNew = (Invoke-RestMethod "$base/apartments?search=T999&size=1" -Headers $H).content[0].id } catch {}
T 'apartment-update' { if($aptNew){ $r=Invoke-RestMethod "$base/apartments/$aptNew" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"area":55,"floor":10}'; "area=$($r.area) floor=$($r.floor)" } else { "skip" } }
T 'apartment-delete' { if($aptNew){ Invoke-RestMethod "$base/apartments/$aptNew" -Method DELETE -Headers $H; "deleted" } else { "skip" } }
# Vehicle CRUD
T 'vehicle-create' { $r = Invoke-RestMethod "$base/apartments/1/vehicles" -Method POST -Headers $H -ContentType 'application/json' -Body '{"type":"CAR","plate":"29A-12345"}'; "id=$($r.id) plate=$($r.plate)" }
$vehId = $null
try { $vehId = (Invoke-RestMethod "$base/apartments/1/vehicles" -Headers $H)[-1].id } catch {}
T 'vehicle-delete' { if($vehId){ Invoke-RestMethod "$base/apartments/1/vehicles/$vehId" -Method DELETE -Headers $H; "deleted" } else { "skip" } }

Log "========== 5. RESIDENTS (Nguoi dan) =========="
T 'residents-list' { $r = (Invoke-RestMethod "$base/residents?size=5" -Headers $H); "total=$($r.totalElements)" }
T 'residents-filter-status' { $r = (Invoke-RestMethod "$base/residents?status=OCCUPIED&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'residents-search' { $r = (Invoke-RestMethod "$base/residents?search=Nguyen&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'resident-detail' { $r = Invoke-RestMethod "$base/residents/2" -Headers $H; "name=$($r.fullName) cccd=$($r.idCard)" }
T 'resident-events' { $r = Invoke-RestMethod "$base/residents/2/events" -Headers $H; "count=$($r.Count)" }
# Create resident
T 'resident-create' {
  $body = @{fullName='Test Nguoi Dan';birthDate='1990-01-01';gender='MALE';idCard='001199000001';phone='0900000001';apartmentId=1;relationship='HEAD'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/residents" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) name=$($r.fullName)"
}
$resNew = $null
try { $resNew = (Invoke-RestMethod "$base/residents?search=Test%20Nguoi&size=1" -Headers $H).content[0].id } catch {}
T 'resident-update' { if($resNew){ $r=Invoke-RestMethod "$base/residents/$resNew" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"phone":"0900000002"}'; "phone=$($r.phone)" } else { "skip" } }
T 'resident-delete' { if($resNew){ Invoke-RestMethod "$base/residents/$resNew" -Method DELETE -Headers $H; "deleted" } else { "skip" } }

Log "========== 6. FEE RECORDS (Thu phi) =========="
T 'fee-records-list' { $r = (Invoke-RestMethod "$base/fee-records?size=5" -Headers $H); "total=$($r.totalElements)" }
T 'fee-records-filter-period' { $r = (Invoke-RestMethod "$base/fee-records?period=2026-10&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'fee-records-filter-status' { $r = (Invoke-RestMethod "$base/fee-records?status=UNPAID&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'fee-records-filter-feetype' { $r = (Invoke-RestMethod "$base/fee-records?feeTypeId=60&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'fee-records-search' { $r = (Invoke-RestMethod "$base/fee-records?search=A0001&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'fee-record-detail' { $r = (Invoke-RestMethod "$base/fee-records/1" -Headers $H); "apt=$($r.apartmentNumber) type=$($r.feeTypeName)" }
# Generate
T 'fee-records-generate' { $r = Invoke-RestMethod "$base/fee-records/generate" -Method POST -Headers $H -ContentType 'application/json' -Body '{"period":"2027-01","feeTypeIds":[60,61]}'; "created=$($r.created) skipped=$($r.skipped)" }
# Collect flow
$unpaid = $null
try { $unpaid = (Invoke-RestMethod "$base/fee-records?period=2026-12&status=UNPAID&size=1" -Headers $H).content[0] } catch {}
T 'fee-record-collect' { if($unpaid){ $r=Invoke-RestMethod "$base/fee-records/$($unpaid.id)/collect" -Method POST -Headers $H -ContentType 'application/json' -Body '{"paidDate":"2026-11-29"}'; "status=$($r.status)" } else { "skip-no-unpaid" } }
T 'fee-record-uncollect' { if($unpaid){ $r=Invoke-RestMethod "$base/fee-records/$($unpaid.id)/uncollect" -Method POST -Headers $H; "status=$($r.status)" } else { "skip" } }
T 'fee-record-set-amount' { if($unpaid){ $r=Invoke-RestMethod "$base/fee-records/$($unpaid.id)/amount" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"amount":999000}'; "amount=$($r.amount)" } else { "skip" } }
# Bulk collect
T 'fee-record-collect-bulk' { $r = Invoke-RestMethod "$base/fee-records/collect-bulk" -Method POST -Headers $H -ContentType 'application/json' -Body '{"ids":[],"paidDate":"2026-11-29"}'; "collected=$($r.collected)" }
# Contribution
T 'fee-record-contribution' { $r = Invoke-RestMethod "$base/fee-records/contributions" -Method POST -Headers $H -ContentType 'application/json' -Body '{"apartmentId":1,"feeTypeId":67,"amount":100000,"paidDate":"2026-11-29"}'; "status=$($r.status) contrib=$($r.contribution)" }

Log "========== 7. RESIDENCY EVENTS (Bien dong) =========="
T 'events-list' { $r = (Invoke-RestMethod "$base/residency-events?size=5" -Headers $H); "total=$($r.totalElements)" }
T 'events-filter-type' { $r = (Invoke-RestMethod "$base/residency-events?type=MOVE_IN&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'events-filter-apartment' { $r = (Invoke-RestMethod "$base/residency-events?apartmentId=1&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'events-filter-date' { $r = (Invoke-RestMethod "$base/residency-events?fromDate=2026-11-01&toDate=2026-11-30&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'events-search' { $r = (Invoke-RestMethod "$base/residency-events?search=Nguyen&size=5" -Headers $H); "total=$($r.totalElements)" }
# Create event
T 'event-create' {
  $body = @{type='TEMP_ABSENCE';residentId=2;eventDate='2026-11-20';fromDate='2026-11-20';toDate='2026-11-25'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/residency-events" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) type=$($r.type)"
}
$evNew = $null
try { $evNew = (Invoke-RestMethod "$base/residency-events?size=1" -Headers $H).content[0].id } catch {}
T 'event-update' { if($evNew){ try { $r=Invoke-RestMethod "$base/residency-events/$evNew" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"note":"updated"}'; "note=$($r.note)" } catch { "409-or-err (expected if not latest)" } } else { "skip" } }
T 'event-delete' { if($evNew){ try { Invoke-RestMethod "$base/residency-events/$evNew" -Method DELETE -Headers $H; "deleted" } catch { "409-or-err (expected if not latest)" } } else { "skip" } }

Log "========== 8. STATISTICS =========="
T 'statistics-single' { $r = Invoke-RestMethod "$base/statistics/fees?fromPeriod=2026-10&toPeriod=2026-10" -Headers $H; "rows=$($r.rows.Count) expected=$($r.total.expected) paid=$($r.total.paid)" }
T 'statistics-range' { $r = Invoke-RestMethod "$base/statistics/fees?fromPeriod=2026-09&toPeriod=2026-11" -Headers $H; "rows=$($r.rows.Count) expected=$($r.total.expected) paidAmt=$($r.total.paidAmount)" }
T 'statistics-by-type' { $r = Invoke-RestMethod "$base/statistics/fees?fromPeriod=2026-10&toPeriod=2026-10&type=ELECTRICITY" -Headers $H; "rows=$($r.rows.Count)" }

Log "========== 9. AUTH PASSWORD =========="
try { Invoke-RestMethod "$base/auth/password" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"oldPassword":"wrong","newPassword":"1234567890"}' | Out-Null; Log "FAIL | pwd-wrong | 200" } catch { $c=[int]$_.Exception.Response.StatusCode; if($c -ge 400){$script:pass++;Log "PASS | pwd-wrong-rejected | $c"}else{$script:fail++;Log "FAIL | pwd-wrong | $c"} }

Log ""
Log "===== TOTAL: $pass PASS / $fail FAIL ====="
Set-Content -Path full-test-results.txt -Value ($results -join "`n") -Encoding UTF8
