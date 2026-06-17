import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def check_settings(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    
    query = """
        SELECT
            campaign.name,
            campaign.target_impression_share.cpc_bid_ceiling_micros,
            campaign.target_impression_share.location,
            campaign.target_impression_share.location_fraction_micros
        FROM campaign
        WHERE campaign.status = 'ENABLED'
    """
    
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    for batch in response:
        for row in batch.results:
            cpc_limit = row.campaign.target_impression_share.cpc_bid_ceiling_micros / 1e6 if row.campaign.target_impression_share.cpc_bid_ceiling_micros else 'No Limit'
            print(f"Target Impression Share Settings for {row.campaign.name}:")
            print(f"Max CPC Limit: {cpc_limit}")
            print(f"Target Location: {row.campaign.target_impression_share.location.name}")
            print(f"Target Fraction: {row.campaign.target_impression_share.location_fraction_micros / 1e4}%")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    check_settings(client, CUSTOMER_ID)
