import sys
sys.stdout.reconfigure(encoding='utf-8')
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"
client = GoogleAdsClient.load_from_storage("google-ads.yaml")
ga_service = client.get_service("GoogleAdsService")

query = """
    SELECT
        segments.conversion_action_name,
        metrics.conversions,
        metrics.all_conversions
    FROM campaign
    WHERE segments.date BETWEEN '2025-05-14' AND '2026-06-03'
      AND campaign.name = 'Mushebi_Moving_EN'
"""

by_action = {}
response = ga_service.search_stream(customer_id=CUSTOMER_ID, query=query)
for batch in response:
    for row in batch.results:
        name = row.segments.conversion_action_name
        if name not in by_action:
            by_action[name] = {"conversions": 0, "all_conversions": 0}
        by_action[name]["conversions"] += row.metrics.conversions
        by_action[name]["all_conversions"] += row.metrics.all_conversions

print("=== КОНВЕРСИИ ПО КАНАЛУ ===")
total_conv = 0
total_all = 0
for name, vals in sorted(by_action.items(), key=lambda x: -x[1]["conversions"]):
    c = round(vals["conversions"], 1)
    a = round(vals["all_conversions"], 1)
    total_conv += c
    total_all += a
    print(f"  {name}: {c} (все вкл. view-through: {a})")
print(f"\nИТОГО конверсий: {round(total_conv,1)}")
print(f"ИТОГО всех: {round(total_all,1)}")
