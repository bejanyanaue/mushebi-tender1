import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def check_dsa_campaign(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    query = """
        SELECT
            campaign.resource_name,
            campaign.name,
            campaign.dynamic_search_ads_setting.domain_name,
            campaign.dynamic_search_ads_setting.language_code
        FROM campaign
        WHERE campaign.name LIKE 'DSA_Moving_Tbilisi_%'
    """
    
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    for batch in response:
        for row in batch.results:
            c = row.campaign
            print(f"Campaign: {c.name}")
            print(f"Resource: {c.resource_name}")
            print(f"DSA Domain: {c.dynamic_search_ads_setting.domain_name}")
            print(f"DSA Lang: {c.dynamic_search_ads_setting.language_code}")
            print("---")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    check_dsa_campaign(client, CUSTOMER_ID)
