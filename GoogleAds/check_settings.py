import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def check_campaign_settings(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    
    query = """
        SELECT
            campaign.id,
            campaign.name,
            campaign.campaign_budget,
            campaign_budget.amount_micros,
            campaign.bidding_strategy_type,
            campaign.network_settings.target_google_search,
            campaign.network_settings.target_search_network,
            campaign.network_settings.target_content_network,
            campaign.network_settings.target_partner_search_network
        FROM campaign
        WHERE campaign.status = 'ENABLED'
    """
    
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    for batch in response:
        for row in batch.results:
            budget = row.campaign_budget.amount_micros / 1e6 if row.campaign_budget else 0
            print(f"Campaign: {row.campaign.name}")
            print(f"Budget: {budget}")
            print(f"Bidding: {row.campaign.bidding_strategy_type.name}")
            print(f"Networks: Google Search={row.campaign.network_settings.target_google_search}, Search Partners={row.campaign.network_settings.target_search_network}")
            
if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    check_campaign_settings(client, CUSTOMER_ID)
