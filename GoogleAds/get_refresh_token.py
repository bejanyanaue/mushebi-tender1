"""
Получение refresh_token для Google Ads API.
"""

import requests
import urllib.parse

CLIENT_ID = "769442375471-1kc6lqbp0hn3mgud5fcsj2g36mndg5f5.apps.googleusercontent.com"
CLIENT_SECRET = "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"
REDIRECT_URI = "urn:ietf:wg:oauth:2.0:oob"
SCOPE = "https://www.googleapis.com/auth/adwords"

params = {
    "client_id": CLIENT_ID,
    "redirect_uri": REDIRECT_URI,
    "response_type": "code",
    "scope": SCOPE,
    "access_type": "offline",
    "prompt": "consent",
}

auth_url = "https://accounts.google.com/o/oauth2/auth?" + urllib.parse.urlencode(params)
print("\n=== Открой эту ссылку в браузере ===\n")
print(auth_url)
print("\nПосле авторизации Google покажет код — скопируй его и вставь сюда:")

code = input("\nКод: ").strip()

resp = requests.post("https://oauth2.googleapis.com/token", data={
    "code": code,
    "client_id": CLIENT_ID,
    "client_secret": CLIENT_SECRET,
    "redirect_uri": REDIRECT_URI,
    "grant_type": "authorization_code",
})

data = resp.json()

if "refresh_token" in data:
    print("\n=== Скопируй refresh_token в google-ads.yaml ===\n")
    print(f"refresh_token: {data['refresh_token']}\n")
else:
    print(f"\nОшибка: {data}\n")
