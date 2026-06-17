"""
Добавляет минус-слова на уровне кампании для Mushebi_Moving_EN и DSA_Moving_Tbilisi_d0b1.
Минус-слова: нерелевантный трафик (вакансии, международный карго, конкуренты-логисты).
"""
import sys
sys.stdout.reconfigure(encoding='utf-8')
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

# Кампании
CAMPAIGNS = {
    "Mushebi_Moving_EN": "23815563960",
    "DSA_Moving_Tbilisi_d0b1": "23863312505",
}

# Минус-слова — нерелевантный трафик
# BROAD match: блокирует любое объявление если слово есть в запросе
NEGATIVE_KEYWORDS = [
    # Вакансии / работа
    "სამუშაო",       # работа (GE)
    "სამუშაოები",    # работы (GE)
    "დღიური",        # дневной (GE) — дневная работа
    "вакансия",
    "работа",
    "vacancy",
    "jobs",
    "job",
    "iş",            # работа (турецкий)
    "vacancies",
    "hiring",
    "employment",
    "dasakmdi",      # dasakmdi.ge — сайт вакансий
    # Международный карго (не наша услуга)
    "cargo",
    "карго",
    "aramex",
    "dhl",
    "fedex",
    "gfs express",
    "elitcargo",
    "silkroad",
    "goldenway",
    "ibex logistics",
    "libogroup",
    "girteka",
    "glb logistics",
    "gosselin",
    "gebrüder weiss",
    "gebruder weiss",
    "transporter",   # международные перевозчики
    # Межународные маршруты (не наша услуга)
    "москва тбилиси",
    "тбилиси москва",
    "из москвы",
    "ереван",
    "china",
    "ჩინეთი",       # Китай (GE)
    "საერთაშორისო", # международный (GE)
    # Нерелевантные запросы
    "near me",
    "porn",
]

client = GoogleAdsClient.load_from_storage("google-ads.yaml")
campaign_criterion_service = client.get_service("CampaignCriterionService")

operations = []

for camp_name, camp_id in CAMPAIGNS.items():
    for kw in NEGATIVE_KEYWORDS:
        op = client.get_type("CampaignCriterionOperation")
        criterion = op.create
        criterion.campaign = f"customers/{CUSTOMER_ID}/campaigns/{camp_id}"
        criterion.negative = True
        criterion.keyword.text = kw
        criterion.keyword.match_type = client.enums.KeywordMatchTypeEnum.BROAD
        operations.append(op)
    print(f"Подготовлено {len(NEGATIVE_KEYWORDS)} минус-слов для {camp_name}")

print(f"\nВсего операций: {len(operations)}")
print("Применяю...")

response = campaign_criterion_service.mutate_campaign_criteria(
    customer_id=CUSTOMER_ID,
    operations=operations,
)

print(f"Успешно добавлено: {len(response.results)} минус-слов")
for camp_name, camp_id in CAMPAIGNS.items():
    print(f"  ✓ {camp_name}")
print("\nГотово. Реклама больше не будет показываться по этим запросам.")
