"""
Проверка доступа к Google Ads API.
Получает список активных кампаний для указанного клиентского аккаунта.

Установка зависимостей:
    pip install google-ads

Запуск:
    python check_campaigns.py
"""

from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException

# Клиентский аккаунт (не MCC), для которого нужны кампании
CUSTOMER_ID = "7520387168"


def get_active_campaigns(client: GoogleAdsClient, customer_id: str) -> None:
    ga_service = client.get_service("GoogleAdsService")

    query = """
        SELECT
            campaign.id,
            campaign.name,
            campaign.status
        FROM campaign
        WHERE campaign.status = 'ENABLED'
        ORDER BY campaign.id
    """

    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query)

        print(f"Активные кампании для аккаунта {customer_id}:\n")
        found = False

        for batch in response:
            for row in batch.results:
                found = True
                print(f"  ID: {row.campaign.id}  |  Название: {row.campaign.name}")

        if not found:
            print("  Активных кампаний не найдено.")

    except GoogleAdsException as ex:
        print(f"Ошибка Google Ads API:")
        for error in ex.failure.errors:
            print(f"  [{error.error_code}] {error.message}")
        raise


def main() -> None:
    # Загружает конфигурацию из google-ads.yaml в текущей директории
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")

    print("Подключение к Google Ads API... OK\n")
    get_active_campaigns(client, CUSTOMER_ID)


if __name__ == "__main__":
    main()
