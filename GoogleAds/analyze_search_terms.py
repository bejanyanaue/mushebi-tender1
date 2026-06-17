import json, sys
sys.stdout.reconfigure(encoding='utf-8')

data = json.load(open('full_stats.json', encoding='utf-8'))
terms = data['search_terms']

# Агрегируем по поисковому запросу (один запрос может быть в нескольких кампаниях/группах)
agg = {}
for t in terms:
    key = t['search_term']
    if key not in agg:
        agg[key] = {
            'search_term': key,
            'impressions': 0,
            'clicks': 0,
            'cost': 0.0,
            'conversions': 0.0,
            'campaigns': set(),
        }
    agg[key]['impressions'] += t['impressions']
    agg[key]['clicks'] += t['clicks']
    agg[key]['cost'] += t['cost']
    agg[key]['conversions'] += t['conversions']
    agg[key]['campaigns'].add(t['campaign'])

rows = []
for key, v in agg.items():
    clicks = v['clicks']
    impressions = v['impressions']
    conversions = v['conversions']
    cost = v['cost']

    ctr = round(clicks / impressions * 100, 1) if impressions else 0
    conv_rate = round(conversions / clicks * 100, 1) if clicks else 0
    cpa = round(cost / conversions, 2) if conversions else None
    cpc = round(cost / clicks, 2) if clicks else None

    rows.append({
        'search_term': key,
        'impressions': impressions,
        'clicks': clicks,
        'ctr': ctr,
        'cost': round(cost, 2),
        'cpc': cpc,
        'conversions': round(conversions, 1),
        'conv_rate': conv_rate,
        'cpa': cpa,
        'campaigns': ', '.join(sorted(v['campaigns'])),
    })

# Сортируем по конверсиям (убывание), затем по кликам
rows.sort(key=lambda x: (-x['conversions'], -x['clicks']))

# Категоризация
def category(r):
    if r['conversions'] > 0:
        if r['cpa'] and r['cpa'] < 2.0:
            return '🟢 ЛУЧШИЕ (конв, низкий CPA)'
        return '🟡 КОНВЕРТИРУЮТ'
    if r['clicks'] >= 3 and r['conversions'] == 0:
        return '🔴 КЛИКИ БЕЗ КОНВЕРСИЙ'
    if r['impressions'] >= 50 and r['clicks'] == 0:
        return '⚪ ПОКАЗЫ БЕЗ КЛИКОВ'
    return '⚫ МАЛЫЙ ОБЪЁМ'

print("=" * 100)
print(f"{'ПОИСКОВЫЙ ЗАПРОС':<45} {'ПОКАЗЫ':>7} {'КЛИКИ':>6} {'CTR%':>5} {'СТОИМ':>7} {'CPC':>5} {'КОНВ':>5} {'CR%':>5} {'CPA':>6}  КАМПАНИЯ")
print("=" * 100)

prev_cat = None
for r in rows:
    cat = category(r)
    if cat != prev_cat:
        print(f"\n--- {cat} ---")
        prev_cat = cat

    cpa_str = f"${r['cpa']:.2f}" if r['cpa'] else "—"
    cpc_str = f"${r['cpc']:.2f}" if r['cpc'] else "—"
    term = r['search_term'][:44]
    camp = r['campaigns'][:35]

    print(f"{term:<45} {r['impressions']:>7} {r['clicks']:>6} {r['ctr']:>4}% ${r['cost']:>5.2f} {cpc_str:>5} {r['conversions']:>5} {r['conv_rate']:>4}% {cpa_str:>6}  {camp}")

# Итоги
total_imp = sum(r['impressions'] for r in rows)
total_clicks = sum(r['clicks'] for r in rows)
total_cost = sum(r['cost'] for r in rows)
total_conv = sum(r['conversions'] for r in rows)
wasted = sum(r['cost'] for r in rows if r['conversions'] == 0)

print("\n" + "=" * 100)
print(f"ВСЕГО запросов: {len(rows)}")
print(f"ИТОГО: {total_imp} показов | {total_clicks} кликов | ${total_cost:.2f} потрачено | {round(total_conv,1)} конверсий")
print(f"Средний CPA: ${total_cost/total_conv:.2f}" if total_conv else "")
print(f"Потрачено впустую (0 конверсий): ${wasted:.2f} ({round(wasted/total_cost*100,1) if total_cost else 0}% бюджета)")

# Топ возможностей
print("\n--- ТОП ЗАПРОСЫ БЕЗ КЛЮЧЕВЫХ СЛОВ (нужно добавить) ---")
no_kw = [r for r in rows if r['conversions'] > 0 and 'ADDED' not in str(r)]
# Проверяем статус из исходных данных
added = {t['search_term'] for t in terms if t['status'] == 'ADDED'}
not_added = [r for r in rows if r['conversions'] > 0 and r['search_term'] not in added]
for r in not_added[:15]:
    print(f"  ➕ {r['search_term']} — {r['conversions']} конв, CPA ${r['cpa']}")

print("\n--- ЗАПРОСЫ ДЛЯ МИНУС-СЛОВ (тратят бюджет без результата) ---")
waste = [r for r in rows if r['clicks'] >= 3 and r['conversions'] == 0]
waste.sort(key=lambda x: -x['cost'])
for r in waste[:20]:
    print(f"  ❌ {r['search_term']} — {r['clicks']} кликов, ${r['cost']:.2f} потрачено")
