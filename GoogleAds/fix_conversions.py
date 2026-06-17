"""
Отключает 'Просмотр страницы' из метрики конверсий.
Остальные конверсии (click_phone, click_whatsapp, click_viber) не трогает.
"""
import sys
sys.stdout.reconfigure(encoding='utf-8')
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

client = GoogleAdsClient.load_from_storage("google-ads.yaml")
ga_service = client.get_service("GoogleAdsService")
conversion_service = client.get_service("ConversionActionService")

# Найти ID конверсии "Просмотр страницы"
query = """
    SELECT
        conversion_action.id,
        conversion_action.name,
        conversion_action.include_in_conversions_metric
    FROM conversion_action
    WHERE conversion_action.status = 'ENABLED'
"""

target_id = None
response = ga_service.search_stream(customer_id=CUSTOMER_ID, query=query)
for batch in response:
    for row in batch.results:
        print(f"  {row.conversion_action.name} | include={row.conversion_action.include_in_conversions_metric} | id={row.conversion_action.id}")
        if row.conversion_action.name == "Просмотр страницы":
            target_id = row.conversion_action.id

if not target_id:
    print("Конверсия 'Просмотр страницы' не найдена или уже отключена.")
    exit()

print(f"\nОтключаю 'Просмотр страницы' (id={target_id}) из метрики конверсий...")

from google.protobuf import field_mask_pb2

# Обновить
op = client.get_type("ConversionActionOperation")
op.update.resource_name = conversion_service.conversion_action_path(CUSTOMER_ID, target_id)
op.update.include_in_conversions_metric = False
op.update_mask.CopyFrom(field_mask_pb2.FieldMask(paths=["include_in_conversions_metric"]))

response = conversion_service.mutate_conversion_actions(
    customer_id=CUSTOMER_ID,
    operations=[op]
)

print(f"Готово: {response.results[0].resource_name}")
print("'Просмотр страницы' больше не считается конверсией.")
