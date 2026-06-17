import sys
from google.ads.googleads.client import GoogleAdsClient
import json

CUSTOMER_ID = "7520387168"

def fetch_ads_and_extensions(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    
    report = {
        "ads": [],
        "sitelinks": [],
        "callouts": []
    }

    # Fetch Ads
    ad_query = """
        SELECT
            ad_group.name,
            ad_group_ad.ad.id,
            ad_group_ad.ad.responsive_search_ad.headlines,
            ad_group_ad.ad.responsive_search_ad.descriptions,
            ad_group_ad.ad.final_urls,
            ad_group_ad.status
        FROM ad_group_ad
        WHERE ad_group_ad.status = 'ENABLED'
        AND ad_group.status = 'ENABLED'
        AND campaign.status = 'ENABLED'
    """
    
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=ad_query)
        for batch in response:
            for row in batch.results:
                headlines = [h.text for h in row.ad_group_ad.ad.responsive_search_ad.headlines]
                descriptions = [d.text for d in row.ad_group_ad.ad.responsive_search_ad.descriptions]
                urls = list(row.ad_group_ad.ad.final_urls)
                report["ads"].append({
                    "ad_group": row.ad_group.name,
                    "headlines": headlines,
                    "descriptions": descriptions,
                    "urls": urls
                })
    except Exception as e:
        print(f"Error fetching ads: {e}")

    # Fetch Assets (Sitelinks and Callouts)
    asset_query = """
        SELECT
            asset.type,
            asset.sitelink_asset.link_text,
            asset.sitelink_asset.description1,
            asset.sitelink_asset.description2,
            asset.callout_asset.callout_text
        FROM asset
        WHERE asset.type IN ('SITELINK', 'CALLOUT')
    """
    
    try:
        response = ga_service.search_stream(customer_id=customer_id, query=asset_query)
        for batch in response:
            for row in batch.results:
                if row.asset.type.name == 'SITELINK':
                    report["sitelinks"].append({
                        "text": row.asset.sitelink_asset.link_text,
                        "desc1": row.asset.sitelink_asset.description1,
                        "desc2": row.asset.sitelink_asset.description2
                    })
                elif row.asset.type.name == 'CALLOUT':
                    report["callouts"].append(row.asset.callout_asset.callout_text)
    except Exception as e:
        print(f"Error fetching assets: {e}")

    with open("ads_assets.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=4, ensure_ascii=False)
    
    print("Ads and assets saved to ads_assets.json")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    fetch_ads_and_extensions(client, CUSTOMER_ID)
