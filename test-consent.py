import urllib.request as u
import json

# Step 1: login
login_data = json.dumps({"email": "a2025142026@gmail.com", "password": "test1234"}).encode()
try:
    req = u.Request("http://localhost:8080/api/auth/login",
                    data=login_data,
                    headers={"Content-Type": "application/json"},
                    method="POST")
    res = u.urlopen(req)
    body = res.read().decode()
    data = json.loads(body)
    token = data.get("token")
    print("Login OK, token:", token[:40] if token else "NO TOKEN")
except Exception as e:
    print("Login failed:", e)
    token = None

if token:
    # Step 2: POST /api/lab-consent
    consent_data = json.dumps({"patientId": 5, "doctorId": 12, "labIds": [180]}).encode()
    try:
        req2 = u.Request("http://localhost:8080/api/lab-consent",
                         data=consent_data,
                         headers={"Content-Type": "application/json",
                                  "Authorization": "Bearer " + token},
                         method="POST")
        res2 = u.urlopen(req2)
        print("Consent OK:", res2.read().decode()[:200])
    except u.HTTPError as e:
        print("Consent FAILED:", e.code, e.read().decode())
    except Exception as e:
        print("Consent error:", e)
