import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def check_assets(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    
    # Check existing Customer Assets (Account level)
    query_customer_assets = """
        SELECT
            asset.id,
            asset.type,
            asset.name,
            customer_asset.field_type
        FROM customer_asset
        WHERE customer_asset.status = 'ENABLED'
    """
    try:
        res = ga_service.search_stream(customer_id=customer_id, query=query_customer_assets)
        print("--- Account Level Assets ---")
        for batch in res:
            for row in batch.results:
                print(f"[{row.customer_asset.field_type.name}] Asset ID: {row.asset.id}, Type: {row.asset.type.name}")
    except Exception as e:
        print(f"Error: {e}")

    # Check existing Campaign Assets
    query_campaign_assets = """
        SELECT
            campaign.name,
            asset.id,
            asset.type,
            campaign_asset.field_type
        FROM campaign_asset
        WHERE campaign_asset.status = 'ENABLED'
    """
    try:
        res = ga_service.search_stream(customer_id=customer_id, query=query_campaign_assets)
        print("\n--- Campaign Level Assets ---")
        for batch in res:
            for row in batch.results:
                print(f"[{row.campaign.name}] [{row.campaign_asset.field_type.name}] Asset ID: {row.asset.id}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    check_assets(client, CUSTOMER_ID)
