import sys
from google.ads.googleads.client import GoogleAdsClient
client = GoogleAdsClient.load_from_storage("google-ads.yaml")
print(dir(client.enums.EuPoliticalAdvertisingStatusEnum))
