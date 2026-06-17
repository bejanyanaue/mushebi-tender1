import sys, json
sys.stdout.reconfigure(encoding='utf-8')
from google.analytics.data_v1beta import BetaAnalyticsDataClient
from google.analytics.data_v1beta.types import (
    RunReportRequest, Dimension, Metric, DateRange, FilterExpression,
    Filter, FilterExpressionList
)
from google.oauth2.credentials import Credentials

PROPERTY_ID = "536538145"

# Используем тот же refresh_token что и для Google Ads
creds = Credentials(
    token=None,
    refresh_token="1//03STy-gCE281HCgYIARAAGAMSNwF-L9Ir2h4YaMhULDqgOO83pHWJyId7vJdZ-nC-7SVrjS4x6v36Pmrfme7dBmMWzDz886piMLg",
    token_uri="https://oauth2.googleapis.com/token",
    client_id="769442375471-1kc6lqbp0hn3mgud5fcsj2g36mndg5f5.apps.googleusercontent.com",
    client_secret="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",
    scopes=["https://www.googleapis.com/auth/analytics.readonly"]
)

client = BetaAnalyticsDataClient(credentials=creds)

# Сессии с несколькими конверсионными событиями
request = RunReportRequest(
    property=f"properties/{PROPERTY_ID}",
    dimensions=[
        Dimension(name="sessionDefaultChannelGroup"),
        Dimension(name="date"),
    ],
    metrics=[
        Metric(name="sessions"),
        Metric(name="conversions"),
        Metric(name="eventCount"),
    ],
    date_ranges=[DateRange(start_date="2025-05-14", end_date="today")],
)

response = client.run_report(request)

print("=== СЕССИИ И КОНВЕРСИИ ПО КАНАЛУ ===")
for row in response.rows:
    channel = row.dimension_values[0].value
    date = row.dimension_values[1].value
    sessions = row.metric_values[0].value
    conversions = row.metric_values[1].value
    events = row.metric_values[2].value
    if int(conversions) > 0:
        print(f"  {date} [{channel}]: сессий={sessions} конв={conversions} событий={events}")
