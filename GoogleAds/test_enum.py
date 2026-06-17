import sys
from google.ads.googleads.client import GoogleAdsClient
client = GoogleAdsClient.load_from_storage("google-ads.yaml")
print(dir(client.enums.CampaignKeywordMatchTypeEnum)) # wrong
# let's just inspect campaign
op = client.get_type("CampaignOperation")
print(type(op.create.contains_eu_political_advertising))
