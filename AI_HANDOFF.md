# 🧠 Cargo Calculator Overhaul: Memory & Handoff

## 📌 Context
The Cargo Calculator was completely refactored to function as a professional logistics tool that mirrors Yandex Cargo's behavior in Tbilisi. The primary business goal is to provide users with a "real-world" price estimate that always covers the actual cost of hiring a Yandex vehicle, ensuring a profit margin for Mushebi.ge.

## 🛠 Technical Implementation
- **Routing Engine:** Integrated **OpenStreetMap (Nominatim)** for geocoding and **OSRM** for real-road distance and duration calculation. No direct flight-lines; it uses actual Tbilisi street data.
- **Pricing Formula:** `Price = (Base + KmRate * Distance + MinRate * Duration) * SafetyFactor + (MoverRate * Movers)`.
- **Safety Buffer:** A **30% Safety Factor (`1.3`)** is applied to the travel cost to account for Yandex's dynamic surge pricing (high demand).
- **Vehicles:** 4 categories (S, M, L, XL) calibrated to Yandex Cargo Tbilisi rates as of March 2026.

## ⚖️ Pricing Calibration (Tbilisi Specific)
- **S:** Base 20₾, 1.40₾/km, 0.20₾/min.
- **M:** Base 35₾, 1.90₾/km, 0.30₾/min.
- **L (Gazelle):** Base 55₾, 2.40₾/km, 0.40₾/min.
- **XL (3-ton):** Base 90₾, 3.50₾/km, 0.60₾/min.
- **Movers:** 25₾ per person.

## 🎨 UI/UX Highlights
- **Live Status:** Displays real-time updates: "Searching addresses..." → "Calculating traffic..." → "Exact calculation." 
- **Summary Panel:** Shows calculated Distance (km) and Duration (min) to justify the price.
- **Psychology:** Changed wording from "From..." to "Estimate: [Price] ₾" with a disclaimer that the final price is fixed by the operator.

## 📞 Operator Handoff (WhatsApp)
The outgoing message contains:
1. **Tariff type**
2. **From/To addresses** (Geocoded)
3. **Movers count**
4. **Distance & Duration**
5. **Estimate Price** (including the safety buffer).
*This allows the operator to instantly cross-reference Yandex Go and confirm the bid.*

## 📂 Key Files
- `src/components/CargoCalculator.tsx`: Core logic and UI.
- `messages/ru.json`, `ka.json`, `en.json`: Localized strings and disclaimers.
- `src/data/districts.ts`: Source for address suggestions.

## 🚀 Future Improvements
- Cache OSRM results to reduce API calls.
- Integrate direct Yandex API if a corporate account is obtained.
- Add "Wait Time" estimation.
