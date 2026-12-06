#!/usr/bin/env bash
# End-to-end smoke test for the SafeGuard gateway. Requires PostgreSQL and all
# seven services running; exercises the same payloads the Angular ApiService sends.
set -euo pipefail

BASE=${BASE:-http://localhost:8080}
EMAIL=${EMAIL:-admin@safeguard.io}
PASSWORD=${PASSWORD:-admin123}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
EMAIL_TAG="e2e.$(date +%s)@example.com"

fail=0
step() { printf '\n=== %s\n' "$1"; }
check() { # check <expected> <actual> <label>
  if [[ "$1" == "$2" ]]; then echo "PASS $3 (HTTP $2)"; else echo "FAIL $3 (expected $1, got $2)"; fail=1; fi
}
json() { python -c "import json,sys;d=json.load(open(sys.argv[1]));print(eval(sys.argv[2]))" "$@"; }

step "Login"
code=$(curl -s -o "$TMP/login.json" -w '%{http_code}' -X POST "$BASE/api/auth/login" \
  -H 'Content-Type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
check 200 "$code" "POST /api/auth/login"
TOKEN=$(json "$TMP/login.json" "d['token']")
[[ -n "$TOKEN" ]] || { echo 'No token returned'; exit 1; }
AUTH="Authorization: Bearer $TOKEN"
CT='Content-Type: application/json'

step "Read lists"
for ep in customers policies claims payments dashboard; do
  code=$(curl -s -o "$TMP/$ep.json" -w '%{http_code}' "$BASE/api/$ep" -H "$AUTH")
  check 200 "$code" "GET /api/$ep"
done

step "Customers"
code=$(curl -s -o "$TMP/customer.json" -w '%{http_code}' -X POST "$BASE/api/customers" -H "$AUTH" -H "$CT" \
  -d "{\"firstName\":\"E2E\",\"lastName\":\"Tester\",\"email\":\"$EMAIL_TAG\",\"phone\":\"+1 555 0100\",\"address\":\"1 Test Way\",\"dateOfBirth\":\"1990-01-01\",\"status\":\"Active\"}")
check 201 "$code" "POST /api/customers"
CID=$(json "$TMP/customer.json" "d['id']")
code=$(curl -s -o "$TMP/customer-put.json" -w '%{http_code}' -X PUT "$BASE/api/customers/$CID" -H "$AUTH" -H "$CT" \
  -d "{\"firstName\":\"E2E\",\"lastName\":\"Tester\",\"email\":\"$EMAIL_TAG\",\"phone\":\"+1 555 0199\",\"address\":\"1 Test Way\",\"dateOfBirth\":\"1990-01-01\",\"status\":\"Active\"}")
check 200 "$code" "PUT /api/customers/{id}"

step "Policies"
code=$(curl -s -o "$TMP/policy.json" -w '%{http_code}' -X POST "$BASE/api/policies" -H "$AUTH" -H "$CT" \
  -d "{\"customerId\":\"$CID\",\"type\":\"Auto\",\"coverageAmount\":50000,\"premium\":100.5,\"startDate\":\"2026-12-01\",\"endDate\":\"2027-12-01\",\"status\":\"Pending\",\"description\":\"E2E auto policy.\"}")
check 201 "$code" "POST /api/policies"
PID=$(json "$TMP/policy.json" "d['id']")
code=$(curl -s -o "$TMP/policy-put.json" -w '%{http_code}' -X PUT "$BASE/api/policies/$PID" -H "$AUTH" -H "$CT" \
  -d "{\"customerId\":\"$CID\",\"type\":\"Auto\",\"coverageAmount\":50000,\"premium\":110,\"startDate\":\"2026-12-01\",\"endDate\":\"2027-12-01\",\"status\":\"Pending\",\"description\":\"E2E auto policy updated.\"}")
check 200 "$code" "PUT /api/policies/{id}"
code=$(curl -s -o "$TMP/policy-status.json" -w '%{http_code}' -X PATCH "$BASE/api/policies/$PID/status" -H "$AUTH" -H "$CT" \
  -d '{"status":"Active"}')
check 200 "$code" "PATCH /api/policies/{id}/status"

step "Claims"
code=$(curl -s -o "$TMP/claim.json" -w '%{http_code}' -X POST "$BASE/api/claims" -H "$AUTH" -H "$CT" \
  -d "{\"policyId\":\"$PID\",\"customerId\":\"$CID\",\"amount\":1500,\"description\":\"E2E claim with enough detail.\",\"incidentDate\":\"2026-12-02\"}")
check 201 "$code" "POST /api/claims"
CLID=$(json "$TMP/claim.json" "d['id']")
code=$(curl -s -o "$TMP/claim-status.json" -w '%{http_code}' -X PATCH "$BASE/api/claims/$CLID/status" -H "$AUTH" -H "$CT" \
  -d '{"status":"UnderReview","reviewerNote":"E2E review in progress."}')
check 200 "$code" "PATCH /api/claims/{id}/status"

step "Payments"
code=$(curl -s -o "$TMP/payment.json" -w '%{http_code}' -X POST "$BASE/api/payments" -H "$AUTH" -H "$CT" \
  -d "{\"policyId\":\"$PID\",\"customerId\":\"$CID\",\"amount\":110,\"method\":\"Card\",\"dueDate\":\"2027-01-01\"}")
check 201 "$code" "POST /api/payments"
PAYID=$(json "$TMP/payment.json" "d['id']")
code=$(curl -s -o "$TMP/payment-status.json" -w '%{http_code}' -X PATCH "$BASE/api/payments/$PAYID/status" -H "$AUTH" -H "$CT" \
  -d '{"status":"Paid"}')
check 200 "$code" "PATCH /api/payments/{id}/status"

step "Authorization"
code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/policies")
check 401 "$code" "GET /api/policies without token"

[[ $fail -eq 0 ]] && echo '\nAll end-to-end checks passed.' || { echo '\nSome checks failed.'; exit 1; }
