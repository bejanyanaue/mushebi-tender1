import sys
import uuid
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def create_dsa_campaign(client, customer_id):
    campaign_budget_service = client.get_service("CampaignBudgetService")
    campaign_service = client.get_service("CampaignService")
    ad_group_service = client.get_service("AdGroupService")
    ad_group_ad_service = client.get_service("AdGroupAdService")
    ad_group_criterion_service = client.get_service("AdGroupCriterionService")

    # 1. Create a Campaign Budget
    budget_op = client.get_type("CampaignBudgetOperation")
    budget = budget_op.create
    budget.name = f"DSA_Budget_{uuid.uuid4().hex[:8]}"
    budget.amount_micros = 5000000  # $5.00 a day test budget
    budget.delivery_method = client.enums.BudgetDeliveryMethodEnum.STANDARD
    
    budget_response = campaign_budget_service.mutate_campaign_budgets(
        customer_id=customer_id, operations=[budget_op]
    )
    budget_rn = budget_response.results[0].resource_name
    print(f"Created Budget: {budget_rn}")

    # 2. Create the DSA Campaign
    camp_op = client.get_type("CampaignOperation")
    campaign = camp_op.create
    campaign.name = f"DSA_Moving_Tbilisi_{uuid.uuid4().hex[:4]}"
    campaign.status = client.enums.CampaignStatusEnum.ENABLED
    campaign.campaign_budget = budget_rn
    campaign.contains_eu_political_advertising = client.enums.EuPoliticalAdvertisingStatusEnum.DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING
    
    # Manual CPC
    campaign.manual_cpc.enhanced_cpc_enabled = False
    
    # Search network only
    campaign.network_settings.target_google_search = True
    campaign.network_settings.target_search_network = False
    campaign.network_settings.target_content_network = False
    campaign.network_settings.target_partner_search_network = False

    # DSA Setting
    campaign.dynamic_search_ads_setting.domain_name = "mushebi.ge"
    campaign.dynamic_search_ads_setting.language_code = "en"
    campaign.dynamic_search_ads_setting.use_supplied_urls_only = False
    
    camp_response = campaign_service.mutate_campaigns(
        customer_id=customer_id, operations=[camp_op]
    )
    campaign_rn = camp_response.results[0].resource_name
    print(f"Created DSA Campaign: {campaign_rn}")

    # 3. Create Ad Group (SEARCH_DYNAMIC_ADS)
    ag_op = client.get_type("AdGroupOperation")
    ag = ag_op.create
    ag.name = "DSA_All_Pages"
    ag.campaign = campaign_rn
    ag.status = client.enums.AdGroupStatusEnum.ENABLED
    ag.type_ = client.enums.AdGroupTypeEnum.SEARCH_STANDARD
    ag.cpc_bid_micros = 50000  # $0.05
    
    ag_response = ad_group_service.mutate_ad_groups(
        customer_id=customer_id, operations=[ag_op]
    )
    ad_group_rn = ag_response.results[0].resource_name
    print(f"Created Ad Group: {ad_group_rn}")

    # 4. Create Webpage Targeting Criterion
    agc_op = client.get_type("AdGroupCriterionOperation")
    agc = agc_op.create
    agc.ad_group = ad_group_rn
    agc.status = client.enums.AdGroupCriterionStatusEnum.ENABLED
    
    webpage_info = agc.webpage
    webpage_info.criterion_name = "All Webpages"
    
    condition = client.get_type("WebpageConditionInfo")
    condition.operand = client.enums.WebpageConditionOperandEnum.URL
    condition.operator = client.enums.WebpageConditionOperatorEnum.CONTAINS
    condition.argument = "mushebi"
    webpage_info.conditions.append(condition)

    agc_response = ad_group_criterion_service.mutate_ad_group_criteria(
        customer_id=customer_id, operations=[agc_op]
    )
    print(f"Created Webpage Criterion: {agc_response.results[0].resource_name}")

    # 5. Create DSA Ad
    ad_op = client.get_type("AdGroupAdOperation")
    ad_group_ad = ad_op.create
    ad_group_ad.ad_group = ad_group_rn
    ad_group_ad.status = client.enums.AdGroupAdStatusEnum.ENABLED
    
    ad = ad_group_ad.ad
    dsa = ad.dynamic_search_ad
    dsa.description1 = "Professional movers in Tbilisi. Fast, clean, and affordable."
    dsa.description2 = "Book online or via WhatsApp 24/7. Safe transport of your furniture."
    
    ad_response = ad_group_ad_service.mutate_ad_group_ads(
        customer_id=customer_id, operations=[ad_op]
    )
    print(f"Created DSA Ad: {ad_response.results[0].resource_name}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    create_dsa_campaign(client, CUSTOMER_ID)
