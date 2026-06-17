"""
Меняет counting_type с MANY_PER_CLICK на ONE_PER_CLICK
для click_phone, click_whatsapp, click_viber.
"""
import sys
sys.stdout.reconfigure(encoding='utf-8')
from google.ads.googleads.client import GoogleAdsClient
from google.protobuf import field_mask_pb2

CUSTOMER_ID = "7520387168"
TARGET_NAMES = {"mushebi.ge (web) click_phone", "mushebi.ge (web) click_whatsapp", "mushebi.ge (web) click_viber"}

client = GoogleAdsClient.load_from_storage("google-ads.yaml")
ga_service = client.get_service("GoogleAdsService")
conversion_service = client.get_service("ConversionActionService")

query = """
    SELECT
        conversion_action.id,
        conversion_action.name,
        conversion_action.counting_type
    FROM conversion_action
    WHERE conversion_action.status = 'ENABLED'
"""

targets = []
response = ga_service.search_stream(customer_id=CUSTOMER_ID, query=query)
for batch in response:
    for row in batch.results:
        ca = row.conversion_action
        if ca.name in TARGET_NAMES:
            targets.append({"id": ca.id, "name": ca.name, "counting_type": ca.counting_type.name})
            print(f"Найдено: {ca.name} | сейчас: {ca.counting_type.name}")

if not targets:
    print("Конверсии не найдены.")
    exit()

print()
ops = []
for t in targets:
    op = client.get_type("ConversionActionOperation")
    op.update.resource_name = conversion_service.conversion_action_path(CUSTOMER_ID, t["id"])
    op.update.counting_type = client.enums.ConversionActionCountingTypeEnum.ONE_PER_CLICK
    op.update_mask.CopyFrom(field_mask_pb2.FieldMask(paths=["counting_type"]))
    ops.append(op)

response = conversion_service.mutate_conversion_actions(
    customer_id=CUSTOMER_ID,
    operations=ops
)

for i, result in enumerate(response.results):
    print(f"Обновлено: {targets[i]['name']} → ONE_PER_CLICK")

print("\nГотово. Теперь один клик по рекламе = максимум 1 конверсия.")
