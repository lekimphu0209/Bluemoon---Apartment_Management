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

# Lay ID that
$res = (Invoke-RestMethod "$base/residents?size=3" -Headers $H).content
$resLiving = $res | Where-Object { $_.status -eq 'LIVING' -and $_.relationship -eq 'HEAD' } | Select-Object -First 1
$resMember = $res | Where-Object { $_.status -eq 'LIVING' -and $_.relationship -ne 'HEAD' } | Select-Object -First 1
$aptOcc = (Invoke-RestMethod "$base/apartments?status=OCCUPIED&size=1" -Headers $H).content[0]
$aptVac = (Invoke-RestMethod "$base/apartments?status=VACANT&size=1" -Headers $H).content[0]
$ftMgmt = (Invoke-RestMethod "$base/fee-types?type=MANAGEMENT&size=1" -Headers $H).content[0]
$frUnpaid = (Invoke-RestMethod "$base/fee-records?status=UNPAID&size=1" -Headers $H).content[0]
$frAny = (Invoke-RestMethod "$base/fee-records?size=1" -Headers $H).content[0]
$evLatest = (Invoke-RestMethod "$base/residency-events?size=1" -Headers $H).content[0]

Log "IDS: resLiving=$($resLiving.id) resMember=$($resMember.id) aptOcc=$($aptOcc.id) aptVac=$($aptVac.id) ftMgmt=$($ftMgmt.id) frUnpaid=$($frUnpaid.id) frAny=$($frAny.id) ev=$($evLatest.id)"

Log "===== UPDATE (full object) ====="
T 'fee-type-update-full' {
  $r = Invoke-RestMethod "$base/fee-types/$($ftMgmt.id)" -Method PUT -Headers $H -ContentType 'application/json' -Body (@{name=$ftMgmt.name;type='MANAGEMENT';calcMethod='PER_AREA';rate=$ftMgmt.rate;mandatory=$true;status='ACTIVE'} | ConvertTo-Json)
  "name=$($r.name) rate=$($r.rate)"
}
T 'apartment-update-full' {
  $r = Invoke-RestMethod "$base/apartments/$($aptOcc.id)" -Method PUT -Headers $H -ContentType 'application/json' -Body (@{apartmentNumber=$aptOcc.apartmentNumber;floor=$aptOcc.floor;area=$aptOcc.area} | ConvertTo-Json)
  "num=$($r.apartmentNumber) area=$($r.area)"
}
T 'resident-update-full' {
  $r = Invoke-RestMethod "$base/residents/$($resMember.id)" -Method PUT -Headers $H -ContentType 'application/json' -Body (@{fullName=$resMember.fullName;idCard=$resMember.idCard;relationship=$resMember.relationship;phone='0901234567'} | ConvertTo-Json)
  "phone=$($r.phone)"
}

Log "===== RESIDENT STATUS FILTER (enum dung) ====="
T 'residents-status-LIVING' { $r = (Invoke-RestMethod "$base/residents?status=LIVING&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'residents-status-TEMP_ABSENCE' { $r = (Invoke-RestMethod "$base/residents?status=TEMP_ABSENCE&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'resident-detail-real' { $r = Invoke-RestMethod "$base/residents/$($resLiving.id)" -Headers $H; "name=$($r.fullName)" }
T 'resident-create-vacant' {
  $body = @{fullName='Test Nguoi Moi';birthDate='1995-05-05';gender='FEMALE';idCard='001188000002';phone='0911111111';apartmentId=$aptVac.id;relationship='HEAD'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/residents" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) name=$($r.fullName)"
}

Log "===== FEE RECORD DETAIL + BULK ====="
T 'fee-record-detail-real' { $r = Invoke-RestMethod "$base/fee-records/$($frAny.id)" -Headers $H; "apt=$($r.apartmentNumber) amount=$($r.amount) status=$($r.status)" }
T 'collect-bulk-real' {
  $ids = @($frUnpaid.id)
  $r = Invoke-RestMethod "$base/fee-records/collect-bulk" -Method POST -Headers $H -ContentType 'application/json' -Body (@{ids=$ids;paidDate='2026-11-29'} | ConvertTo-Json)
  "collected=$($r.collected)"
}
# uncollect lai de khoi mat du lieu
try { Invoke-RestMethod "$base/fee-records/$($frUnpaid.id)/uncollect" -Method POST -Headers $H | Out-Null } catch {}

Log "===== EVENT CREATE/UPDATE/DELETE (resident that) ====="
T 'event-create-real' {
  $body = @{type='TEMP_ABSENCE';residentId=$resMember.id;eventDate='2026-11-21';fromDate='2026-11-21';toDate='2026-11-26'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/residency-events" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) type=$($r.type)"
}
$evNew = $null
try { $evNew = (Invoke-RestMethod "$base/residency-events?size=1&sort=eventDate,desc" -Headers $H).content[0].id } catch {}
T 'event-update-real' { if($evNew){ $r=Invoke-RestMethod "$base/residency-events/$evNew" -Method PUT -Headers $H -ContentType 'application/json' -Body '{"note":"da cap nhat"}'; "note=$($r.note)" } else { "skip" } }
T 'event-delete-real' { if($evNew){ Invoke-RestMethod "$base/residency-events/$evNew" -Method DELETE -Headers $H; "deleted" } else { "skip" } }

Log "===== VEHICLE ====="
T 'vehicle-create-real' { $r = Invoke-RestMethod "$base/apartments/$($aptVac.id)/vehicles" -Method POST -Headers $H -ContentType 'application/json' -Body '{"type":"MOTORBIKE","plate":"29B-88888"}'; "id=$($r.id)" }
$vehReal = $null
try { $vehReal = (Invoke-RestMethod "$base/apartments/$($aptVac.id)/vehicles" -Headers $H)[-1].id } catch {}
T 'vehicle-delete-real' { if($vehReal){ Invoke-RestMethod "$base/apartments/$($aptVac.id)/vehicles/$vehReal" -Method DELETE -Headers $H; "deleted" } else { "skip" } }

Log ""
Log "===== TOTAL: $pass PASS / $fail FAIL ====="
Set-Content -Path full-test-results2.txt -Value ($results -join "`n") -Encoding UTF8
