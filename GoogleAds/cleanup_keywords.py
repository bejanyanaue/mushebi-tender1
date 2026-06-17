import sys
from google.ads.googleads.client import GoogleAdsClient
from google.api_core import protobuf_helpers

CUSTOMER_ID = "7520387168"

GARBAGE_WORDS = [
    "porn", "job", "vacancy", "работа", "бесплатно", 
    "своими руками", "обучение", "бу", "б/у", "вакансии", "ищу",
    "խანძარსაწინააღმდეგო", "სახანძრო", "khandzarsatsinaagmdego", "sakhandzro", # fire doors
    "aramex", "gold way", "cargo express", "forsa express"
]

def cleanup_keywords(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    ad_group_criterion_service = client.get_service("AdGroupCriterionService")
    campaign_criterion_service = client.get_service("CampaignCriterionService")
    campaign_service = client.get_service("CampaignService")

    # 1. Find all garbage keywords in the account
    query = """
        SELECT
            ad_group_criterion.resource_name,
            ad_group_criterion.keyword.text,
            ad_group_criterion.status
        FROM keyword_view
        WHERE ad_group_criterion.status = 'ENABLED'
    """
    
    response = ga_service.search_stream(customer_id=customer_id, query=query)
    operations = []
    
    for batch in response:
        for row in batch.results:
            kw_text = row.ad_group_criterion.keyword.text.lower()
            is_garbage = False
            for bad_word in GARBAGE_WORDS:
                if bad_word in kw_text:
                    is_garbage = True
                    break
            
            if is_garbage:
                # Create REMOVE operation
                op = client.get_type("AdGroupCriterionOperation")
                op.remove = row.ad_group_criterion.resource_name
                operations.append(op)

    if operations:
        try:
            res = ad_group_criterion_service.mutate_ad_group_criteria(
                customer_id=customer_id, operations=operations
            )
            print(f"Removed {len(res.results)} garbage keywords from ad groups.")
        except Exception as e:
            print(f"Error removing keywords: {e}")
    else:
        print("No garbage keywords found to remove.")

    # 2. Get Campaign Resource Name
    camp_query = "SELECT campaign.resource_name FROM campaign WHERE campaign.name = 'Mushebi_Moving_EN' AND campaign.status = 'ENABLED'"
    camp_response = ga_service.search_stream(customer_id=customer_id, query=camp_query)
    campaign_rn = None
    for batch in camp_response:
        for row in batch.results:
            campaign_rn = row.campaign.resource_name
            break

    if not campaign_rn:
        return

    # 3. Add Campaign Negative Keywords
    neg_operations = []
    for bad_word in GARBAGE_WORDS:
        op = client.get_type("CampaignCriterionOperation")
        criterion = op.create
        criterion.campaign = campaign_rn
        criterion.negative = True
        criterion.keyword.text = bad_word
        criterion.keyword.match_type = client.enums.KeywordMatchTypeEnum.BROAD
        neg_operations.append(op)
        
    try:
        res = campaign_criterion_service.mutate_campaign_criteria(
            customer_id=customer_id, operations=neg_operations
        )
        print(f"Added {len(res.results)} negative keywords to the campaign.")
    except Exception as e:
        print(f"Error adding negative keywords (some might already exist): {e}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    cleanup_keywords(client, CUSTOMER_ID)
