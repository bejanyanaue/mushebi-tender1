import sys
import re
from google.ads.googleads.client import GoogleAdsClient

CUSTOMER_ID = "7520387168"

def improve_ad_strength(client, customer_id):
    ga_service = client.get_service("GoogleAdsService")
    ad_group_ad_service = client.get_service("AdGroupAdService")

    # Fetch existing RSAs in Mushebi_Moving_EN
    query = """
        SELECT
            ad_group.name,
            ad_group_ad.resource_name,
            ad_group_ad.ad.id,
            ad_group_ad.ad.responsive_search_ad.headlines,
            ad_group_ad.ad.responsive_search_ad.descriptions
        FROM ad_group_ad
        WHERE campaign.name = 'Mushebi_Moving_EN'
          AND ad_group_ad.status = 'ENABLED'
          AND ad_group_ad.ad.type = 'RESPONSIVE_SEARCH_AD'
    """
    
    try:
        res = ga_service.search_stream(customer_id=customer_id, query=query)
    except Exception as e:
        print(f"Error fetching ads: {e}")
        return

    operations = []

    # Filler content by language
    fillers = {
        'RU': {
            'headlines': [
                "Быстро и Надежно", "Закажите Онлайн", "Лучшие Грузчики в Тбилиси", 
                "Доступные Цены", "Бережная Перевозка", "Переезд Без Хлопот", 
                "Звоните Нам 24/7", "Опытные Специалисты", "Бесплатная Оценка",
                "Перевозка Личных Вещей"
            ],
            'descriptions': [
                "Качественные услуги по переезду в Тбилиси. Работаем быстро, аккуратно и недорого.",
                "Доверьте свой переезд профессионалам! Гарантируем сохранность всех ваших вещей."
            ]
        },
        'EN': {
            'headlines': [
                "Fast & Reliable", "Book Online Today", "Top Rated Moving Service", 
                "Affordable Prices", "Safe & Secure Transport", "Tbilisi Relocation Experts", 
                "Call Us 24/7", "Experienced Loaders", "Stress-Free Moving", 
                "Get a Free Quote"
            ],
            'descriptions': [
                "We provide high-quality moving services across Tbilisi at the best prices.",
                "Need to move? Our professional team ensures your belongings arrive safely and on time."
            ]
        },
        'GE': {
            'headlines': [
                "Swrafi da Iafi", "Dareket Axla", "Sauketeso Mushebi", 
                "Iafi Pasebi", "Usaprtxo Gadazidva", "Tbilisshi Gadabargeba", 
                "24/7 Momsaxureba", "Gamocdili Gundi", "Aveji Dashla Awyoba", 
                "Dajavshnet Onlain"
            ],
            'descriptions': [
                "Xarisxiani avejis gadazidvis servisi Tbilisshi. Swrafi da iafi momsaxureba.",
                "Miyvanebt tvirts droulad da usaprtxod. Dareket 24/7."
            ]
        }
    }

    for batch in res:
        for row in batch.results:
            ad_group_name = row.ad_group.name
            ad_rn = row.ad_group_ad.resource_name
            ad = row.ad_group_ad.ad
            rsa = ad.responsive_search_ad
            
            # Determine language
            lang = 'EN'
            text_dump = " ".join([h.text for h in rsa.headlines])
            if re.search(r'[А-Яа-я]', text_dump):
                lang = 'RU'
            elif 'avejis' in text_dump.lower() or 'gadazidva' in text_dump.lower() or 'GE' in ad_group_name:
                lang = 'GE'
                
            print(f"Ad in {ad_group_name} detected as {lang}. Current Headlines: {len(rsa.headlines)}, Descriptions: {len(rsa.descriptions)}")
            
            # Build new operation
            op = client.get_type("AdGroupAdOperation")
            op.update.resource_name = ad_rn
            
            # We must recreate the ad text arrays
            new_rsa = op.update.ad.responsive_search_ad
            
            # Copy existing unpinned headlines
            existing_hl_texts = set()
            for h in rsa.headlines:
                new_h = client.get_type("AdTextAsset")
                new_h.text = h.text
                # Remove pinning to improve Ad Strength!
                # We do NOT set pinned_field, so it becomes unpinned
                new_rsa.headlines.append(new_h)
                existing_hl_texts.add(h.text.lower())
                
            # Add fillers until 15
            for fh in fillers[lang]['headlines']:
                if len(new_rsa.headlines) >= 15:
                    break
                if fh.lower() not in existing_hl_texts:
                    new_h = client.get_type("AdTextAsset")
                    new_h.text = fh
                    new_rsa.headlines.append(new_h)
                    existing_hl_texts.add(fh.lower())
                    
            # Copy existing descriptions
            existing_desc_texts = set()
            for d in rsa.descriptions:
                new_d = client.get_type("AdTextAsset")
                new_d.text = d.text
                new_rsa.descriptions.append(new_d)
                existing_desc_texts.add(d.text.lower())
                
            # Add filler descriptions until 4
            for fd in fillers[lang]['descriptions']:
                if len(new_rsa.descriptions) >= 4:
                    break
                if fd.lower() not in existing_desc_texts:
                    new_d = client.get_type("AdTextAsset")
                    new_d.text = fd
                    new_rsa.descriptions.append(new_d)
                    existing_desc_texts.add(fd.lower())
                    
            # We are updating ad.responsive_search_ad.headlines and descriptions
            op.update_mask.paths.append("ad.responsive_search_ad.headlines")
            op.update_mask.paths.append("ad.responsive_search_ad.descriptions")
            operations.append(op)

    if operations:
        try:
            print(f"Sending {len(operations)} operations to improve ad strength...")
            response = ad_group_ad_service.mutate_ad_group_ads(customer_id=customer_id, operations=operations)
            for result in response.results:
                print(f"Updated Ad: {result.resource_name}")
        except Exception as e:
            print(f"Failed to update ads: {e}")
    else:
        print("No ads found to update.")

if __name__ == "__main__":
    client = GoogleAdsClient.load_from_storage("google-ads.yaml")
    improve_ad_strength(client, CUSTOMER_ID)
