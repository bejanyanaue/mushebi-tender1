import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def update_bidding(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    campaign_service = client.get_service("CampaignService")
    ad_group_service = client.get_service("AdGroupService")

    # 1. Get Campaign ID
    query = """
        SELECT campaign.id, campaign.resource_name
        FROM campaign
        WHERE campaign.name = 'Mushebi_Moving_EN'
        AND campaign.status = 'ENABLED'
    """
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    campaign_resource_name = None
    for batch in response:
        for row in batch.results:
            campaign_resource_name = row.campaign.resource_name
            break

    if not campaign_resource_name:
        print("Campaign not found.")
        return

    # 2. Update Campaign to Manual CPC
    campaign_operation = client.get_type("CampaignOperation")
    campaign = campaign_operation.update
    campaign.resource_name = campaign_resource_name
    
    # Set to Manual CPC with Enhanced CPC disabled
    campaign.manual_cpc.enhanced_cpc_enabled = False

    campaign_operation.update_mask.paths.append("manual_cpc.enhanced_cpc_enabled")
    
    try:
        response = campaign_service.mutate_campaigns(
            customer_id=customer_id, operations=[campaign_operation]
        )
        print(f"Updated campaign strategy to Manual CPC: {response.results[0].resource_name}")
    except Exception as e:
        print(f"Error updating campaign: {e}")
        return

    # 3. Get Ad Groups
    ag_query = f"""
        SELECT ad_group.id, ad_group.resource_name
        FROM ad_group
        WHERE campaign.resource_name = '{campaign_resource_name}'
    """
    ag_response = ga_service.search_stream(customer_id=customer_id, query=ag_query)
    
    ag_operations = []
    for batch in ag_response:
        for row in batch.results:
            ag_op = client.get_type("AdGroupOperation")
            ag = ag_op.update
            ag.resource_name = row.ad_group.resource_name
            ag.cpc_bid_micros = 150000  # $0.15
            ag_op.update_mask.paths.append("cpc_bid_micros")
            ag_operations.append(ag_op)

    if ag_operations:
        try:
            ag_res = ad_group_service.mutate_ad_groups(
                customer_id=customer_id, operations=ag_operations
            )
            print(f"Updated {len(ag_res.results)} ad groups with $0.15 Default CPC bid.")
        except Exception as e:
            print(f"Error updating ad groups: {e}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    update_bidding(client, CUSTOMER_ID)
