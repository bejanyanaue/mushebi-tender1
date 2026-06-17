"""
Получение полной статистики по кампаниям, группам объявлений и ключевым словам
за последние 30 дней.
"""

import json
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def get_stats(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    report = {}

    # Кампании
    campaign_query = """
        SELECT
            campaign.id,
            campaign.name,
            campaign.status,
            campaign.bidding_strategy_type,
            campaign_budget.amount_micros,
            metrics.impressions,
            metrics.clicks,
            metrics.cost_micros,
            metrics.conversions,
            metrics.ctr,
            metrics.average_cpc,
            metrics.cost_per_conversion
        FROM campaign
        WHERE campaign.status != 'REMOVED'
        ORDER BY metrics.cost_micros DESC
    """
    campaigns = []
    response = ga_service.search_stream(customer_id=customer_id, query=campaign_query)
    for batch in response:
        for row in batch.results:
            campaigns.append({
                "id": row.campaign.id,
                "name": row.campaign.name,
                "status": row.campaign.status.name,
                "bidding": row.campaign.bidding_strategy_type.name,
                "daily_budget": row.campaign_budget.amount_micros / 1_000_000,
                "impressions": row.metrics.impressions,
                "clicks": row.metrics.clicks,
                "cost": round(row.metrics.cost_micros / 1_000_000, 2),
                "conversions": row.metrics.conversions,
                "ctr": round(row.metrics.ctr * 100, 2),
                "avg_cpc": round(row.metrics.average_cpc / 1_000_000, 3),
                "cost_per_conversion": round(row.metrics.cost_per_conversion / 1_000_000, 3) if row.metrics.conversions > 0 else None,
            })
    report["campaigns"] = campaigns

    # Группы объявлений
    adgroup_query = """
        SELECT
            campaign.name,
            ad_group.id,
            ad_group.name,
            ad_group.status,
            metrics.impressions,
            metrics.clicks,
            metrics.cost_micros,
            metrics.conversions,
            metrics.ctr
        FROM ad_group
        WHERE ad_group.status != 'REMOVED'
        ORDER BY metrics.cost_micros DESC
    """
    ad_groups = []
    response = ga_service.search_stream(customer_id=customer_id, query=adgroup_query)
    for batch in response:
        for row in batch.results:
            ad_groups.append({
                "campaign": row.campaign.name,
                "id": row.ad_group.id,
                "name": row.ad_group.name,
                "status": row.ad_group.status.name,
                "impressions": row.metrics.impressions,
                "clicks": row.metrics.clicks,
                "cost": round(row.metrics.cost_micros / 1_000_000, 2),
                "conversions": row.metrics.conversions,
                "ctr": round(row.metrics.ctr * 100, 2),
            })
    report["ad_groups"] = ad_groups

    # Ключевые слова
    keyword_query = """
        SELECT
            campaign.name,
            ad_group.name,
            ad_group_criterion.keyword.text,
            ad_group_criterion.keyword.match_type,
            ad_group_criterion.status,
            metrics.impressions,
            metrics.clicks,
            metrics.cost_micros,
            metrics.conversions,
            metrics.average_cpc,
            metrics.ctr
        FROM keyword_view
        WHERE ad_group_criterion.status != 'REMOVED'
        ORDER BY metrics.cost_micros DESC
        LIMIT 500
    """
    keywords = []
    response = ga_service.search_stream(customer_id=customer_id, query=keyword_query)
    for batch in response:
        for row in batch.results:
            keywords.append({
                "campaign": row.campaign.name,
                "ad_group": row.ad_group.name,
                "keyword": row.ad_group_criterion.keyword.text,
                "match_type": row.ad_group_criterion.keyword.match_type.name,
                "status": row.ad_group_criterion.status.name,
                "impressions": row.metrics.impressions,
                "clicks": row.metrics.clicks,
                "cost": round(row.metrics.cost_micros / 1_000_000, 2),
                "conversions": row.metrics.conversions,
                "avg_cpc": round(row.metrics.average_cpc / 1_000_000, 3),
                "ctr": round(row.metrics.ctr * 100, 2),
            })
    report["keywords"] = keywords

    # Поисковые запросы (search terms)
    search_query = """
        SELECT
            campaign.name,
            ad_group.name,
            search_term_view.search_term,
            search_term_view.status,
            metrics.impressions,
            metrics.clicks,
            metrics.cost_micros,
            metrics.conversions
        FROM search_term_view
        ORDER BY metrics.cost_micros DESC
        LIMIT 500
    """
    search_terms = []
    response = ga_service.search_stream(customer_id=customer_id, query=search_query)
    for batch in response:
        for row in batch.results:
            search_terms.append({
                "campaign": row.campaign.name,
                "ad_group": row.ad_group.name,
                "search_term": row.search_term_view.search_term,
                "status": row.search_term_view.status.name,
                "impressions": row.metrics.impressions,
                "clicks": row.metrics.clicks,
                "cost": round(row.metrics.cost_micros / 1_000_000, 2),
                "conversions": row.metrics.conversions,
            })
    report["search_terms"] = search_terms

    with open("full_stats.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)

    print(f"Done. Campaigns: {len(campaigns)}, Ad groups: {len(ad_groups)}, Keywords: {len(keywords)}, Search terms: {len(search_terms)}")
    print("Saved to full_stats.json")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    get_stats(client, CUSTOMER_ID)
