#!/bin/bash
# =============================================================================
# ABDM M1 Stage-2 Compliance Test Runner
# Tests GeoMedico ABHA APIs against the NHA M1 test case checklist
#
# Usage:
#   bash abdm-m1-tests.sh [base_url] [jwt_token]
#
# Examples:
#   bash abdm-m1-tests.sh https://geomedico.com <your-jwt>
#   bash abdm-m1-tests.sh http://localhost:8080 <your-jwt>
#
# NHA Sandbox test Aadhaar: Use the one provided in ABDM developer portal
# after registering at https://sandbox.abdm.gov.in
# =============================================================================

BASE_URL="${1:-https://geomedico.com}"
JWT="${2:-}"
LOG_FILE="abdm-m1-test-results.log"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PASS=0
FAIL=0
SKIP=0

log() { echo -e "$1" | tee -a "$LOG_FILE"; }
pass() { log "${GREEN}[PASS]${NC} $1"; ((PASS++)); }
fail() { log "${RED}[FAIL]${NC} $1"; ((FAIL++)); }
skip() { log "${YELLOW}[SKIP]${NC} $1"; ((SKIP++)); }
section() { log "\n${BLUE}══════════════════════════════════════════${NC}"; log "${BLUE}  $1${NC}"; log "${BLUE}══════════════════════════════════════════${NC}"; }

# Initialise log
echo "ABDM M1 Test Run — $(date)" > "$LOG_FILE"
echo "Base URL: $BASE_URL" >> "$LOG_FILE"

# =============================================================================
# STEP 0: Get JWT if not provided
# =============================================================================
section "SETUP: Authenticate"

if [ -z "$JWT" ]; then
  log "No JWT provided. Logging in as test patient..."
  read -p "  Patient email: " TEST_EMAIL
  read -s -p "  Password:      " TEST_PASS
  echo ""
  LOGIN_RESP=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASS\"}")
  JWT=$(echo "$LOGIN_RESP" | grep -o '"token":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -z "$JWT" ]; then
    log "${RED}Login failed. Response: $LOGIN_RESP${NC}"
    exit 1
  fi
  log "  ✓ Login successful"
fi

AUTH_HEADER="Authorization: Bearer $JWT"

# =============================================================================
# TC: Prerequisite — ABHA Status Check
# =============================================================================
section "ABHA Status"
STATUS_RESP=$(curl -s -w "\nHTTP:%{http_code}" "$BASE_URL/api/abha/status" -H "$AUTH_HEADER")
STATUS_CODE=$(echo "$STATUS_RESP" | grep "HTTP:" | cut -d: -f2)
STATUS_BODY=$(echo "$STATUS_RESP" | grep -v "HTTP:")

if [ "$STATUS_CODE" = "200" ]; then
  pass "GET /api/abha/status → 200"
  log "  Response: $STATUS_BODY"
else
  fail "GET /api/abha/status → $STATUS_CODE (expected 200)"
fi

# =============================================================================
# CRT_ABHA_101: Create ABHA option exists (API endpoint available)
# =============================================================================
section "CRT_ABHA_101 — Create ABHA option (Aadhaar OTP endpoint reachable)"
PROBE=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/request-otp" \
  -H "$AUTH_HEADER" -H "Content-Type: application/json" -d '{"aadhaar":"000000000000"}')
PROBE_CODE=$(echo "$PROBE" | grep "HTTP:" | cut -d: -f2)

# 400 = endpoint exists but validation failed (correct), 404 = endpoint missing
if [ "$PROBE_CODE" = "400" ]; then
  pass "CRT_ABHA_101 — /api/abha/aadhaar/request-otp endpoint exists (400 on invalid Aadhaar)"
elif [ "$PROBE_CODE" = "404" ]; then
  fail "CRT_ABHA_101 — endpoint not found (404). Rebuild and redeploy user-service."
else
  log "  Probe response: $PROBE_CODE — $(echo "$PROBE" | grep -v 'HTTP:')"
  pass "CRT_ABHA_101 — endpoint reachable (HTTP $PROBE_CODE)"
fi

# =============================================================================
# CRT_ABHA_102: Consent collection — verified via UI (manual step)
# =============================================================================
section "CRT_ABHA_102 — Consent collection (manual UI check)"
skip "CRT_ABHA_102 — Manual: Open PatientProfile → ABHA section → verify consent checkbox shown before Aadhaar input"

# =============================================================================
# CRT_ABHA_103: Aadhaar validation — invalid Aadhaar returns error
# =============================================================================
section "CRT_ABHA_103 — Aadhaar validation (11-digit = error)"
INVALID_AAD=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/request-otp" \
  -H "$AUTH_HEADER" -H "Content-Type: application/json" -d '{"aadhaar":"12345678901"}')
INVALID_CODE=$(echo "$INVALID_AAD" | grep "HTTP:" | cut -d: -f2)
INVALID_BODY=$(echo "$INVALID_AAD" | grep -v "HTTP:")

if [ "$INVALID_CODE" = "400" ]; then
  pass "CRT_ABHA_103 — 11-digit Aadhaar returns 400 with error message"
  log "  Error body: $INVALID_BODY"
else
  fail "CRT_ABHA_103 — expected 400, got $INVALID_CODE"
fi

# CRT_ABHA_103: 13-digit should also fail
INVALID13=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/request-otp" \
  -H "$AUTH_HEADER" -H "Content-Type: application/json" -d '{"aadhaar":"1234567890123"}')
INVALID13_CODE=$(echo "$INVALID13" | grep "HTTP:" | cut -d: -f2)
if [ "$INVALID13_CODE" = "400" ]; then
  pass "CRT_ABHA_103 — 13-digit Aadhaar returns 400"
else
  fail "CRT_ABHA_103 — 13-digit Aadhaar: expected 400, got $INVALID13_CODE"
fi

# =============================================================================
# CRT_ABHA_104/106: Aadhaar OTP (requires real sandbox Aadhaar — interactive)
# =============================================================================
section "CRT_ABHA_104/105/106 — Aadhaar OTP flow (interactive, needs sandbox Aadhaar)"
log "  This test requires a real ABDM sandbox Aadhaar number."
log "  Get one from: https://sandbox.abdm.gov.in → Test Data"
read -p "  Enter sandbox Aadhaar (12 digits, or press Enter to skip): " SANDBOX_AADHAAR

if [ -z "$SANDBOX_AADHAAR" ]; then
  skip "CRT_ABHA_104/105/106 — Skipped (no sandbox Aadhaar provided)"
else
  # CRT_ABHA_104: Send OTP
  OTP_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/request-otp" \
    -H "$AUTH_HEADER" -H "Content-Type: application/json" \
    -d "{\"aadhaar\":\"$SANDBOX_AADHAAR\"}")
  OTP_CODE=$(echo "$OTP_RESP" | grep "HTTP:" | cut -d: -f2)
  OTP_BODY=$(echo "$OTP_RESP" | grep -v "HTTP:")
  TXN_ID=$(echo "$OTP_BODY" | grep -o '"txnId":"[^"]*"' | cut -d'"' -f4)

  if [ "$OTP_CODE" = "200" ] && [ -n "$TXN_ID" ]; then
    pass "CRT_ABHA_104 — Aadhaar OTP sent (txnId: $TXN_ID)"
  else
    fail "CRT_ABHA_104 — OTP send failed: $OTP_CODE $OTP_BODY"
    skip "CRT_ABHA_105/106 — Skipping (depends on CRT_ABHA_104)"
    TXN_ID=""
  fi

  if [ -n "$TXN_ID" ]; then
    # CRT_ABHA_105: Resend OTP
    RESEND_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/resend-otp" \
      -H "$AUTH_HEADER" -H "Content-Type: application/json" \
      -d "{\"aadhaar\":\"$SANDBOX_AADHAAR\",\"txnId\":\"$TXN_ID\"}")
    RESEND_CODE=$(echo "$RESEND_RESP" | grep "HTTP:" | cut -d: -f2)
    NEW_TXN=$(echo "$RESEND_RESP" | grep -v "HTTP:" | grep -o '"txnId":"[^"]*"' | cut -d'"' -f4)

    if [ "$RESEND_CODE" = "200" ] && [ -n "$NEW_TXN" ]; then
      pass "CRT_ABHA_105 — Resend OTP returned new txnId: $NEW_TXN"
      TXN_ID="$NEW_TXN"
    else
      fail "CRT_ABHA_105 — Resend failed: $RESEND_CODE $(echo "$RESEND_RESP" | grep -v 'HTTP:')"
    fi

    # CRT_ABHA_106: Verify OTP (wrong OTP should fail)
    BAD_OTP_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/enrol" \
      -H "$AUTH_HEADER" -H "Content-Type: application/json" \
      -d "{\"txnId\":\"$TXN_ID\",\"otp\":\"000000\"}")
    BAD_OTP_CODE=$(echo "$BAD_OTP_RESP" | grep "HTTP:" | cut -d: -f2)

    if [ "$BAD_OTP_CODE" != "200" ]; then
      pass "CRT_ABHA_106 — Incorrect OTP rejected (HTTP $BAD_OTP_CODE)"
    else
      fail "CRT_ABHA_106 — Incorrect OTP was accepted (expected non-200)"
    fi

    # Ask for real OTP to complete the flow
    read -p "  Enter the OTP received on Aadhaar-linked mobile (or Enter to skip): " REAL_OTP
    if [ -n "$REAL_OTP" ]; then
      ENROL_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/enrol" \
        -H "$AUTH_HEADER" -H "Content-Type: application/json" \
        -d "{\"txnId\":\"$TXN_ID\",\"otp\":\"$REAL_OTP\"}")
      ENROL_CODE=$(echo "$ENROL_RESP" | grep "HTTP:" | cut -d: -f2)
      ENROL_BODY=$(echo "$ENROL_RESP" | grep -v "HTTP:")
      ABHA_NUM=$(echo "$ENROL_BODY" | grep -o '"abhaNumber":"[^"]*"' | cut -d'"' -f4)
      MOBILE_VERIFY=$(echo "$ENROL_BODY" | grep -o '"mobileVerificationRequired":true')

      if [ "$ENROL_CODE" = "200" ] && [ -n "$ABHA_NUM" ]; then
        pass "CRT_ABHA_106/109 — ABHA created/linked: $ABHA_NUM"
        ENROLLED_TXN=$(echo "$ENROL_BODY" | grep -o '"txnId":"[^"]*"' | cut -d'"' -f4)

        # CRT_ABHA_112: ABHA card
        CARD_RESP=$(curl -s -w "\nHTTP:%{http_code}" "$BASE_URL/api/abha/card" -H "$AUTH_HEADER")
        CARD_CODE=$(echo "$CARD_RESP" | grep "HTTP:" | cut -d: -f2)
        if [ "$CARD_CODE" = "200" ]; then
          pass "CRT_ABHA_112 — ABHA card fetched (200)"
        else
          fail "CRT_ABHA_112 — ABHA card: $CARD_CODE (may need re-login if session expired)"
        fi

      elif [ -n "$MOBILE_VERIFY" ]; then
        pass "CRT_ABHA_107/114 — mobileVerificationRequired returned (communication mobile step)"
        MOBILE_TXN=$(echo "$ENROL_BODY" | grep -o '"txnId":"[^"]*"' | cut -d'"' -f4)

        read -p "  Enter communication mobile (10 digits, or Enter to skip): " COMM_MOB
        if [ -n "$COMM_MOB" ]; then
          MOB_OTP_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/check-mobile-otp" \
            -H "$AUTH_HEADER" -H "Content-Type: application/json" \
            -d "{\"txnId\":\"$MOBILE_TXN\",\"mobile\":\"$COMM_MOB\"}")
          MOB_OTP_CODE=$(echo "$MOB_OTP_RESP" | grep "HTTP:" | cut -d: -f2)
          if [ "$MOB_OTP_CODE" = "200" ]; then
            pass "CRT_ABHA_115 — Mobile OTP sent to communication number"
            NEW_MOB_TXN=$(echo "$MOB_OTP_RESP" | grep -v "HTTP:" | grep -o '"txnId":"[^"]*"' | cut -d'"' -f4)

            read -p "  Enter mobile OTP (or Enter to skip): " MOB_OTP_VAL
            if [ -n "$MOB_OTP_VAL" ]; then
              VMOB_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/verify-mobile-otp" \
                -H "$AUTH_HEADER" -H "Content-Type: application/json" \
                -d "{\"txnId\":\"$NEW_MOB_TXN\",\"otp\":\"$MOB_OTP_VAL\"}")
              VMOB_CODE=$(echo "$VMOB_RESP" | grep "HTTP:" | cut -d: -f2)
              VMOB_ABHA=$(echo "$VMOB_RESP" | grep -v "HTTP:" | grep -o '"abhaNumber":"[^"]*"' | cut -d'"' -f4)
              if [ "$VMOB_CODE" = "200" ] && [ -n "$VMOB_ABHA" ]; then
                pass "CRT_ABHA_108 — Mobile OTP verified, ABHA created: $VMOB_ABHA"
              else
                fail "CRT_ABHA_108 — Mobile OTP verify: $VMOB_CODE $(echo "$VMOB_RESP" | grep -v 'HTTP:')"
              fi
            else
              skip "CRT_ABHA_108 — Mobile OTP verify skipped"
            fi
          else
            fail "CRT_ABHA_115 — check-mobile-otp failed: $MOB_OTP_CODE $(echo "$MOB_OTP_RESP" | grep -v 'HTTP:')"
          fi
        else
          skip "CRT_ABHA_115/108 — Mobile verify skipped"
        fi
      else
        fail "CRT_ABHA_106 — Enrol failed: $ENROL_CODE $ENROL_BODY"
      fi
    else
      skip "CRT_ABHA_106 (correct OTP) — Skipped by user"
    fi
  fi
fi

# =============================================================================
# VRFY_ABHA_101: Verify ABHA by mobile OTP (V1)
# =============================================================================
section "VRFY_ABHA_101 — Verify ABHA via mobile OTP (V1)"
read -p "  Enter mobile linked to an existing ABHA (or Enter to skip): " VRFY_MOBILE

if [ -z "$VRFY_MOBILE" ]; then
  skip "VRFY_ABHA_101 — Skipped"
else
  VRFY_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/generate-otp" \
    -H "$AUTH_HEADER" -H "Content-Type: application/json" \
    -d "{\"mobile\":\"$VRFY_MOBILE\"}")
  VRFY_CODE=$(echo "$VRFY_RESP" | grep "HTTP:" | cut -d: -f2)
  VRFY_TXN=$(echo "$VRFY_RESP" | grep -v "HTTP:" | grep -o '"txnId":"[^"]*"' | cut -d'"' -f4)

  if [ "$VRFY_CODE" = "200" ] && [ -n "$VRFY_TXN" ]; then
    pass "VRFY_ABHA_101 — OTP sent for mobile verification (txnId: $VRFY_TXN)"
  else
    fail "VRFY_ABHA_101 — $VRFY_CODE $(echo "$VRFY_RESP" | grep -v 'HTTP:')"
  fi
fi

# =============================================================================
# VRFY: Search existing ABHA by 14-digit number
# =============================================================================
section "VRFY — Search ABHA by 14-digit number"
read -p "  Enter a known 14-digit ABHA number (XX-XXXX-XXXX-XXXX, or Enter to skip): " SRCH_ABHA

if [ -z "$SRCH_ABHA" ]; then
  skip "VRFY Search — Skipped"
else
  SRCH_RESP=$(curl -s -w "\nHTTP:%{http_code}" "$BASE_URL/api/abha/search?id=$SRCH_ABHA" -H "$AUTH_HEADER")
  SRCH_CODE=$(echo "$SRCH_RESP" | grep "HTTP:" | cut -d: -f2)
  SRCH_BODY=$(echo "$SRCH_RESP" | grep -v "HTTP:")

  if [ "$SRCH_CODE" = "200" ]; then
    FOUND=$(echo "$SRCH_BODY" | grep -o '"found":true')
    if [ -n "$FOUND" ]; then
      pass "VRFY Search — ABHA $SRCH_ABHA found in NHA records"
      log "  Profile: $SRCH_BODY"
    else
      pass "VRFY Search — Search endpoint working (ABHA not found = valid response)"
    fi
  else
    fail "VRFY Search — $SRCH_CODE $SRCH_BODY"
  fi
fi

# =============================================================================
# Rate Limit Test (OTP protection)
# =============================================================================
section "Security — OTP Rate Limiting"
for i in {1..6}; do
  RL_RESP=$(curl -s -w "\nHTTP:%{http_code}" -X POST "$BASE_URL/api/abha/aadhaar/request-otp" \
    -H "$AUTH_HEADER" -H "Content-Type: application/json" \
    -d '{"aadhaar":"123456789012"}' 2>/dev/null)
  RL_CODE=$(echo "$RL_RESP" | grep "HTTP:" | cut -d: -f2)
  if [ "$RL_CODE" = "429" ]; then
    pass "Rate limiting — 429 returned after $i requests"
    break
  fi
  if [ "$i" = "6" ]; then
    fail "Rate limiting — never returned 429 after 6 rapid requests"
  fi
done

# =============================================================================
# Summary
# =============================================================================
section "TEST SUMMARY"
log ""
log "  ${GREEN}PASS: $PASS${NC}"
log "  ${RED}FAIL: $FAIL${NC}"
log "  ${YELLOW}SKIP: $SKIP${NC}"
log ""
log "  Full log saved to: $LOG_FILE"
log ""

if [ "$FAIL" -gt 0 ]; then
  log "${RED}  ✗ Some tests failed. Fix failures before submitting to NHA.${NC}"
  exit 1
else
  log "${GREEN}  ✓ All executed tests passed!${NC}"
  exit 0
fi
