import sys
from google.ads.googleads.client import GoogleAdsClient
from google.ads.googleads.errors import GoogleAdsException
import json

CUSTOMER_ID = "7520387168"

def fetch_data(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    
    report = {
        "campaigns": [],
        "ad_groups": [],
        "keywords": [],
        "search_terms": []
    }

    queries = {
        "campaigns": """
            SELECT
                campaign.id,
                campaign.name,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.cost_per_conversion
            FROM campaign
            WHERE segments.date DURING LAST_30_DAYS
            AND campaign.status = 'ENABLED'
        """,
        "ad_groups": """
            SELECT
                ad_group.id,
                ad_group.name,
                campaign.name,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions
            FROM ad_group
            WHERE segments.date DURING LAST_30_DAYS
            AND ad_group.status = 'ENABLED'
            AND campaign.status = 'ENABLED'
        """,
        "keywords": """
            SELECT
                ad_group_criterion.keyword.text,
                ad_group_criterion.keyword.match_type,
                ad_group_criterion.quality_info.quality_score,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions,
                metrics.average_cpc
            FROM keyword_view
            WHERE segments.date DURING LAST_30_DAYS
            AND ad_group_criterion.status = 'ENABLED'
            ORDER BY metrics.cost_micros DESC
            LIMIT 50
        """,
        "search_terms": """
            SELECT
                search_term_view.search_term,
                metrics.impressions,
                metrics.clicks,
                metrics.cost_micros,
                metrics.conversions
            FROM search_term_view
            WHERE segments.date DURING LAST_30_DAYS
            ORDER BY metrics.cost_micros DESC
            LIMIT 50
        """
    }

    def run_query(query_key, mapper):
        try:
            response = ga_service.search_stream(customer_id=customer_id, query=queries[query_key])
            for batch in response:
                for row in batch.results:
                    report[query_key].append(mapper(row))
        except GoogleAdsException as ex:
            print(f"Error in {query_key}:")
            for error in ex.failure.errors:
                print(f"  [{error.error_code}] {error.message}")

    run_query("campaigns", lambda r: {
        "name": r.campaign.name,
        "impressions": r.metrics.impressions,
        "clicks": r.metrics.clicks,
        "cost": r.metrics.cost_micros / 1e6,
        "conversions": r.metrics.conversions,
        "cost_per_conversion": r.metrics.cost_per_conversion / 1e6 if getattr(r.metrics, 'cost_per_conversion', 0) else 0
    })

    run_query("ad_groups", lambda r: {
        "name": r.ad_group.name,
        "campaign": r.campaign.name,
        "impressions": r.metrics.impressions,
        "clicks": r.metrics.clicks,
        "cost": r.metrics.cost_micros / 1e6,
        "conversions": r.metrics.conversions
    })

    run_query("keywords", lambda r: {
        "text": r.ad_group_criterion.keyword.text,
        "match_type": str(r.ad_group_criterion.keyword.match_type.name),
        "quality_score": getattr(r.ad_group_criterion.quality_info, 'quality_score', 0),
        "impressions": r.metrics.impressions,
        "clicks": r.metrics.clicks,
        "cost": r.metrics.cost_micros / 1e6,
        "conversions": r.metrics.conversions,
        "avg_cpc": r.metrics.average_cpc / 1e6 if getattr(r.metrics, 'average_cpc', 0) else 0
    })

    run_query("search_terms", lambda r: {
        "text": r.search_term_view.search_term,
        "impressions": r.metrics.impressions,
        "clicks": r.metrics.clicks,
        "cost": r.metrics.cost_micros / 1e6,
        "conversions": r.metrics.conversions
    })

    with open("ads_report.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=4, ensure_ascii=False)
    
    print("Report saved to ads_report.json")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    fetch_data(client, CUSTOMER_ID)
