import json, sys
sys.stdout.reconfigure(encoding='utf-8')
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

client = GoogleAdsClient.load_from_storage("google-ads.yaml")
ga_service = client.get_service("GoogleAdsService")

query = """
    SELECT
        conversion_action.name,
        conversion_action.status,
        conversion_action.type,
        conversion_action.counting_type,
        conversion_action.include_in_conversions_metric,
        conversion_action.value_settings.default_value,
        conversion_action.click_through_lookback_window_days
    FROM conversion_action
    WHERE conversion_action.status != 'REMOVED'
"""

response = ga_service.search_stream(customer_id=CUSTOMER_ID, query=query)
conversions = []
for batch in response:
    for row in batch.results:
        ca = row.conversion_action
        conversions.append({
            "name": ca.name,
            "status": ca.status.name,
            "type": ca.type_.name,
            "counting_type": ca.counting_type.name,
            "include_in_conversions": ca.include_in_conversions_metric,
            "lookback_days": ca.click_through_lookback_window_days,
        })

with open("conversions_config.json", "w", encoding="utf-8") as f:
    json.dump(conversions, f, indent=2, ensure_ascii=False)

for c in conversions:
    print(f"[{c['status']}] {c['name']}")
    print(f"  Тип: {c['type']}")
    print(f"  Подсчёт: {c['counting_type']}")
    print(f"  Включена в метрику: {c['include_in_conversions']}")
    print(f"  Окно атрибуции: {c['lookback_days']} дней")
    print()
