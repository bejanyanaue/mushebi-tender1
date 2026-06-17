import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"
MAX_BID_LIMIT_MICROS = 400000  # $0.40 max limit

def optimize_bids(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    ad_group_criterion_service = client.get_service("AdGroupCriterionService")

    # Fetch all enabled POSITIVE keywords in the campaign
    query = """
        SELECT
            ad_group_criterion.resource_name,
            ad_group_criterion.keyword.text,
            ad_group_criterion.keyword.match_type,
            ad_group_criterion.position_estimates.first_page_cpc_micros
        FROM keyword_view
        WHERE ad_group_criterion.status = 'ENABLED'
        AND ad_group_criterion.negative = FALSE
        AND campaign.name = 'Mushebi_Moving_EN'
    """
    
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    operations = []
    
    for batch in response:
        for row in batch.results:
            criterion = row.ad_group_criterion
            match_type = criterion.keyword.match_type.name
            keyword_text = criterion.keyword.text
            
            first_page_cpc = criterion.position_estimates.first_page_cpc_micros
            
            if match_type in ['PHRASE', 'EXACT']:
                new_bid = None
                if first_page_cpc > 0:
                    target_bid = first_page_cpc + 10000
                    if target_bid > MAX_BID_LIMIT_MICROS:
                        new_bid = MAX_BID_LIMIT_MICROS
                    else:
                        new_bid = target_bid
                else:
                    new_bid = 250000
                
                op = client.get_type("AdGroupCriterionOperation")
                op.update.resource_name = criterion.resource_name
                op.update.cpc_bid_micros = new_bid
                op.update_mask.paths.append("cpc_bid_micros")
                operations.append(op)
                
            elif match_type == 'BROAD':
                op = client.get_type("AdGroupCriterionOperation")
                op.update.resource_name = criterion.resource_name
                op.update.cpc_bid_micros = 150000
                op.update_mask.paths.append("cpc_bid_micros")
                operations.append(op)

    if operations:
        try:
            res = ad_group_criterion_service.mutate_ad_group_criteria(
                customer_id=customer_id, operations=operations
            )
            print(f"Successfully updated bids for {len(res.results)} positive keywords.")
        except Exception as e:
            print(f"Error updating bids: {e}")
    else:
        print("No keywords found to update.")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    optimize_bids(client, CUSTOMER_ID)
