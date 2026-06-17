import sys
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def apply_recommendations(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    customer_asset_service = client.get_service("CustomerAssetService")
    asset_service = client.get_service("AssetService")

    # 1. Find all existing Sitelinks and Callouts
    query = """
        SELECT asset.id, asset.type
        FROM asset
        WHERE asset.type IN ('SITELINK', 'CALLOUT', 'CALL')
    """
    existing_assets = []
    try:
        res = ga_service.search_stream(customer_id=customer_id, query=query)
        for batch in res:
            for row in batch.results:
                existing_assets.append((row.asset.id, row.asset.type.name))
    except Exception as e:
        print(f"Error fetching assets: {e}")

    # 2. Check existing CustomerAsset links to avoid duplicates
    query_linked = """
        SELECT asset.id, customer_asset.field_type
        FROM customer_asset
        WHERE customer_asset.status = 'ENABLED'
    """
    linked_assets = set()
    try:
        res = ga_service.search_stream(customer_id=customer_id, query=query_linked)
        for batch in res:
            for row in batch.results:
                linked_assets.add(row.asset.id)
    except Exception as e:
        print(f"Error fetching linked assets: {e}")

    # 3. Create Structured Snippets
    snippet_ops = []
    
    # RU Snippet
    ru_op = client.get_type("AssetOperation")
    ru_asset = ru_op.create
    ru_asset.type_ = client.enums.AssetTypeEnum.STRUCTURED_SNIPPET
    ru_asset.structured_snippet_asset.header = "Услуги"
    ru_asset.structured_snippet_asset.values.extend(["Квартирный переезд", "Офисный переезд", "Услуги грузчиков", "Сборка мебели"])
    snippet_ops.append(ru_op)
    
    # EN Snippet
    en_op = client.get_type("AssetOperation")
    en_asset = en_op.create
    en_asset.type_ = client.enums.AssetTypeEnum.STRUCTURED_SNIPPET
    en_asset.structured_snippet_asset.header = "Services"
    en_asset.structured_snippet_asset.values.extend(["Apartment Moving", "Office Moving", "Loading Services", "Furniture Assembly"])
    snippet_ops.append(en_op)

    new_snippet_ids = []
    try:
        snippet_response = asset_service.mutate_assets(customer_id=customer_id, operations=snippet_ops)
        for result in snippet_response.results:
            res_name = result.resource_name
            asset_id = res_name.split('/')[-1]
            new_snippet_ids.append((int(asset_id), 'STRUCTURED_SNIPPET'))
            print(f"Created Structured Snippet Asset: {res_name}")
    except Exception as e:
        print(f"Error creating snippets: {e}")

    # 4. Link everything to Customer Level
    all_assets_to_link = existing_assets + new_snippet_ids
    link_ops = []
    
    for asset_id, asset_type in all_assets_to_link:
        if asset_id in linked_assets:
            continue
            
        op = client.get_type("CustomerAssetOperation")
        ca = op.create
        ca.asset = ga_service.asset_path(customer_id, asset_id)
        
        # Map asset type to field type
        if asset_type == 'SITELINK':
            ca.field_type = client.enums.AssetFieldTypeEnum.SITELINK
        elif asset_type == 'CALLOUT':
            ca.field_type = client.enums.AssetFieldTypeEnum.CALLOUT
        elif asset_type == 'CALL':
            ca.field_type = client.enums.AssetFieldTypeEnum.CALL
        elif asset_type == 'STRUCTURED_SNIPPET':
            ca.field_type = client.enums.AssetFieldTypeEnum.STRUCTURED_SNIPPET
        else:
            continue
            
        link_ops.append(op)

    if link_ops:
        try:
            link_response = customer_asset_service.mutate_customer_assets(customer_id=customer_id, operations=link_ops)
            print(f"Successfully linked {len(link_response.results)} assets to the account level.")
        except Exception as e:
            print(f"Error linking assets: {e}")
    else:
        print("All assets are already linked at the account level.")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    apply_recommendations(client, CUSTOMER_ID)
