import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def check_criteria(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    
    query = """
        SELECT
            campaign_criterion.type,
            campaign_criterion.language.language_constant,
            campaign_criterion.location.geo_target_constant
        FROM campaign_criterion
        WHERE campaign.status = 'ENABLED'
    """
    
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    for batch in response:
        for row in batch.results:
            print(f"Criterion Type: {row.campaign_criterion.type.name}")
            if row.campaign_criterion.type.name == 'LANGUAGE':
                print(f"Language: {row.campaign_criterion.language.language_constant}")
            if row.campaign_criterion.type.name == 'LOCATION':
                print(f"Location: {row.campaign_criterion.location.geo_target_constant}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    check_criteria(client, CUSTOMER_ID)
