import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def setup_multilingual_dsa(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    ad_group_service = client.get_service("AdGroupService")
    ad_group_criterion_service = client.get_service("AdGroupCriterionService")
    ad_group_ad_service = client.get_service("AdGroupAdService")

    # 1. Find Campaign DSA_Moving_Tbilisi_d0b1
    camp_query = "SELECT campaign.resource_name FROM campaign WHERE campaign.name = 'DSA_Moving_Tbilisi_d0b1'"
    camp_res = ga_service.search_stream(customer_id=customer_id, query=camp_query)
    campaign_rn = None
    for batch in camp_res:
        for row in batch.results:
            campaign_rn = row.campaign.resource_name
            break

    if not campaign_rn:
        print("Campaign not found.")
        return

    # 2. Find Ad Group 'dinam'
    ag_query = f"SELECT ad_group.resource_name FROM ad_group WHERE campaign.resource_name = '{campaign_rn}' AND ad_group.name = 'dinam'"
    ag_res = ga_service.search_stream(customer_id=customer_id, query=ag_query)
    dinam_rn = None
    for batch in ag_res:
        for row in batch.results:
            dinam_rn = row.ad_group.resource_name
            break

    # We will define 3 Ad Groups to ensure they exist.
    configs = [
        {
            "name": "DSA_RU",
            "url_contains": "/ru",
            "desc1": "Квартирные и офисные переезды в Тбилиси под ключ. Подача машины от 30 минут.",
            "desc2": "Аккуратные грузчики и чистые фургоны. Прозрачные цены от 20 ₾/час. Звоните 24/7!"
        },
        {
            "name": "DSA_EN",
            "url_contains": "/en",
            "desc1": "Professional moving company in Tbilisi. Apartment, office relocation & cargo taxi.",
            "desc2": "Experienced team, safe transport, and affordable prices. Book online 24/7!"
        },
        {
            "name": "DSA_GE",
            "url_contains": "avejis_gadazidva",
            "desc1": "Avejis gadazidva Tbilisshi 20 laridan. Binis gadasaxleba da tvirtis gadatana.",
            "desc2": "Mushebi gamodzaxebit 24/7. Swrafi da iafi momsaxureba. Dareket axlave!"
        }
    ]

    # Rename 'dinam' to 'DSA_RU' if it exists
    created_groups = {}
    if dinam_rn:
        op = client.get_type("AdGroupOperation")
        op.update.resource_name = dinam_rn
        op.update.name = "DSA_RU"
        op.update_mask.paths.append("name")
        res = ad_group_service.mutate_ad_groups(customer_id=customer_id, operations=[op])
        created_groups["DSA_RU"] = res.results[0].resource_name
        print(f"Renamed 'dinam' to 'DSA_RU'.")

    # Create missing groups
    for cfg in configs:
        if cfg["name"] not in created_groups:
            op = client.get_type("AdGroupOperation")
            op.create.campaign = campaign_rn
            op.create.name = cfg["name"]
            op.create.status = client.enums.AdGroupStatusEnum.ENABLED
            op.create.type_ = client.enums.AdGroupTypeEnum.SEARCH_DYNAMIC_ADS
            op.create.cpc_bid_micros = 30000  # $0.03
            
            try:
                res = ad_group_service.mutate_ad_groups(customer_id=customer_id, operations=[op])
                created_groups[cfg["name"]] = res.results[0].resource_name
                print(f"Created Ad Group '{cfg['name']}'.")
            except Exception as e:
                print(f"Failed to create Ad Group '{cfg['name']}': {e}")
                continue

    # Now create Webpage Criteria and Ads for all successfully created groups
    for cfg in configs:
        if cfg["name"] not in created_groups:
            continue
            
        ag_rn = created_groups[cfg["name"]]
        
        # Add Webpage Criterion
        agc_op = client.get_type("AdGroupCriterionOperation")
        agc = agc_op.create
        agc.ad_group = ag_rn
        agc.status = client.enums.AdGroupCriterionStatusEnum.ENABLED
        
        webpage_info = agc.webpage
        webpage_info.criterion_name = f"URL Contains {cfg['url_contains']}"
        
        condition = client.get_type("WebpageConditionInfo")
        condition.operand = client.enums.WebpageConditionOperandEnum.URL
        condition.operator = client.enums.WebpageConditionOperatorEnum.CONTAINS
        condition.argument = cfg["url_contains"]
        webpage_info.conditions.append(condition)

        try:
            res = ad_group_criterion_service.mutate_ad_group_criteria(customer_id=customer_id, operations=[agc_op])
            print(f"Added Webpage Criterion to '{cfg['name']}'.")
        except Exception as e:
            print(f"Failed to add criterion to '{cfg['name']}': {e}")

        # Add Ad
        ad_op = client.get_type("AdGroupAdOperation")
        ad_group_ad = ad_op.create
        ad_group_ad.ad_group = ag_rn
        ad_group_ad.status = client.enums.AdGroupAdStatusEnum.ENABLED
        
        dsa = ad_group_ad.ad.dynamic_search_ad
        dsa.description1 = cfg["desc1"]
        dsa.description2 = cfg["desc2"]
        
        try:
            res = ad_group_ad_service.mutate_ad_group_ads(customer_id=customer_id, operations=[ad_op])
            print(f"Added Dynamic Ad to '{cfg['name']}'.")
        except Exception as e:
            print(f"Failed to add ad to '{cfg['name']}': {e}")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    setup_multilingual_dsa(client, CUSTOMER_ID)
