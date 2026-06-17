import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def check_status(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")

    # 1. Check Campaign Status
    query = """
        SELECT
            campaign.name,
            campaign.status,
            campaign.serving_status,
            campaign.primary_status,
            campaign.primary_status_reasons
        FROM campaign
        WHERE campaign.status = 'ENABLED'
    """
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query)
        print("--- Campaign Status ---")
        for batch in response:
            for row in batch.results:
                reasons = [reason.name for reason in row.campaign.primary_status_reasons]
                print(f"Campaign: {row.campaign.name}")
                print(f"Serving Status: {row.campaign.serving_status.name}")
                print(f"Primary Status: {row.campaign.primary_status.name}")
                if reasons:
                    print(f"Reasons: {', '.join(reasons)}")
                else:
                    print("Reasons: None")
    except Exception as e:
        print(f"Error checking campaigns: {e}")

    # 2. Check Keyword constraints (First page CPC vs current bid)
    query_kw = """
        SELECT
            ad_group_criterion.keyword.text,
            ad_group_criterion.system_serving_status,
            ad_group_criterion.position_estimates.first_page_cpc_micros,
            ad_group.cpc_bid_micros
        FROM keyword_view
        WHERE ad_group_criterion.status = 'ENABLED'
        AND campaign.status = 'ENABLED'
        LIMIT 10
    """
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=query_kw)
        print("\n--- Keyword Bid Estimates (Sample) ---")
        for batch in response:
            for row in batch.results:
                bid = row.ad_group.cpc_bid_micros / 1e6 if row.ad_group.cpc_bid_micros else 0
                est = row.ad_group_criterion.position_estimates.first_page_cpc_micros
                first_page = est / 1e6 if getattr(row.ad_group_criterion.position_estimates, 'first_page_cpc_micros', None) else 'N/A'
                print(f"Keyword: {row.ad_group_criterion.keyword.text}")
                print(f"Current AdGroup Bid: ${bid}")
                print(f"First Page Bid Estimate: ${first_page}")
                print(f"Status: {row.ad_group_criterion.system_serving_status.name}")
                print("-")
    except Exception as e:
        print(f"Error checking keywords: {e}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    check_status(client, CUSTOMER_ID)
