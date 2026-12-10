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

$aptEmpty = (Invoke-RestMethod "$base/apartments?status=EMPTY&size=1" -Headers $H).content[0]
$resMember = (Invoke-RestMethod "$base/residents?status=LIVING&size=50" -Headers $H).content | Where-Object { $_.relationship -ne 'HEAD' } | Select-Object -First 1
$evLatest = (Invoke-RestMethod "$base/residency-events?size=1" -Headers $H).content[0]
Log "aptEmpty=$($aptEmpty.apartmentNumber)($($aptEmpty.id)) resMember=$($resMember.id) ev=$($evLatest.id)"

T 'apartment-status-EMPTY' { $r = (Invoke-RestMethod "$base/apartments?status=EMPTY&size=5" -Headers $H); "total=$($r.totalElements)" }
T 'resident-create-EMPTY-apt' {
  $body = @{fullName='Test Cu Dan';birthDate='1992-03-03';gender='MALE';idCard='001177000003';phone='0988888888';apartmentId=$aptEmpty.id;relationship='HEAD'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/residents" -Method POST -Headers $H -ContentType 'application/json' -Body $body
  "id=$($r.id) name=$($r.fullName) apt=$($r.apartmentNumber)"
}
T 'vehicle-create-EMPTY-apt' { $r = Invoke-RestMethod "$base/apartments/$($aptEmpty.id)/vehicles" -Method POST -Headers $H -ContentType 'application/json' -Body '{"type":"CAR","plate":"29C-77777"}'; "id=$($r.id) plate=$($r.plate)" }
$vehId = $null
try { $vehId = (Invoke-RestMethod "$base/apartments/$($aptEmpty.id)/vehicles" -Headers $H)[-1].id } catch {}
T 'vehicle-delete-correct-path' { if($vehId){ Invoke-RestMethod "$base/vehicles/$vehId" -Method DELETE -Headers $H; "deleted id=$vehId" } else { "skip-no-veh" } }
T 'event-update-full' {
  $ev = Invoke-RestMethod "$base/residency-events/$($evLatest.id)" -Headers $H -ErrorAction SilentlyContinue
  $body = @{type=$evLatest.type;residentId=$evLatest.residentId;eventDate=$evLatest.eventDate;fromDate=$evLatest.fromDate;toDate=$evLatest.toDate;destination=$evLatest.destination;note='cap nhat ghi chu'} | ConvertTo-Json
  $r = Invoke-RestMethod "$base/residency-events/$($evLatest.id)" -Method PUT -Headers $H -ContentType 'application/json' -Body $body
  "note=$($r.note)"
}
# Don dep: xoa resident test vua tao
try {
  $tres = (Invoke-RestMethod "$base/residents?search=Test%20Cu%20Dan&size=1" -Headers $H).content[0]
  if ($tres) { Invoke-RestMethod "$base/residents/$($tres.id)" -Method DELETE -Headers $H | Out-Null; Log "PASS | cleanup-resident | deleted $($tres.id)"; $script:pass++ } else { Log "PASS | cleanup-resident | none"; $script:pass++ }
} catch { Log "FAIL | cleanup-resident | $($_.Exception.Message)"; $script:fail++ }

Log ""
Log "===== TOTAL: $pass PASS / $fail FAIL ====="
Set-Content -Path full-test-results3.txt -Value ($results -join "`n") -Encoding UTF8
