export const servicesData = [
    {
        "slug": "transport",
        "name": { "ka": "გადაზიდვები", "en": "Transport & Movers", "ru": "Грузоперевозки" },
        "icon": "Truck",
        "services": [
            { "slug": "moving-service", "name": { "ka": "ბინის გადაბარგება", "en": "Apartment Moving", "ru": "Квартирный переезд" }, "price_range": { "low": 100, "high": 800 } },
            { "slug": "office-moving", "name": { "ka": "ოფისის გადაბარგება", "en": "Office Moving", "ru": "Офисный переезд" }, "price_range": { "low": 150, "high": 1500 } },
            { "slug": "daily-workers", "name": { "ka": "მუშები დღიურად", "en": "Movers (Daily)", "ru": "Грузчики (Часовая)" }, "price_range": { "low": 20, "high": 50 } },
            { "slug": "piano-moving", "name": { "ka": "პიანინოს გადაზიდვა", "en": "Piano Moving", "ru": "Перевозка пианино" }, "price_range": { "low": 80, "high": 200 } },
            { "slug": "cargo-taxi", "name": { "ka": "სატვირთო ტაქსი", "en": "Cargo Taxi", "ru": "Грузовое такси" }, "price_range": { "low": 40, "high": 120 } },
            { "slug": "fridge-carry", "name": { "ka": "მაცივრის ატანა", "en": "Fridge Delivery", "ru": "Подъем холодильника" }, "price_range": { "low": 30, "high": 70 } },
            { "slug": "furniture-assembly", "name": { "ka": "ავეჯის დაშლა/აწყობა", "en": "Furniture Assembly", "ru": "Сборка/Разборка мебели" }, "price_range": { "low": 40, "high": 150 } },
            { "slug": "garbage-removal", "name": { "ka": "სამშენებლო ნაგვის გატანა", "en": "Construction Waste", "ru": "Вывоз строймусора" }, "price_range": { "low": 80, "high": 250 } }
        ]
    },
    {
        "slug": "cleaning",
        "name": { "ka": "დასუფთავება", "en": "Cleaning", "ru": "Уборка" },
        "icon": "Brush",
        "services": [
            { "slug": "after-repair-cleaning", "name": { "ka": "დალაგება რემონტის შემდეგ", "en": "After Repair Cleaning", "ru": "Уборка после ремонта" }, "price_range": { "low": 150, "high": 400 } },
            { "slug": "apartment-cleaning", "name": { "ka": "ბინის დალაგება", "en": "Apartment Cleaning", "ru": "Уборка квартир" }, "price_range": { "low": 50, "high": 150 } },
            { "slug": "office-cleaning", "name": { "ka": "ოფისის დალაგება", "en": "Office Cleaning", "ru": "Уборка офисов" }, "price_range": { "low": 80, "high": 300 } },
            { "slug": "dry-cleaning", "name": { "ka": "ქიმწმენდა", "en": "Dry Cleaning", "ru": "Химчистка" }, "price_range": { "low": 40, "high": 200 } }
        ]
    },
    {
        "slug": "repair",
        "name": { "ka": "ხელოსნები", "en": "Handyman", "ru": "Мастера" },
        "icon": "Hammer",
        "services": [
            { "slug": "plumber", "name": { "ka": "სანტექნიკოსი", "en": "Plumber", "ru": "Сантехник" }, "price_range": { "low": 30, "high": 250 } },
            { "slug": "electrician", "name": { "ka": "ელექტრიკოსი", "en": "Electrician", "ru": "Электрик" }, "price_range": { "low": 30, "high": 300 } },
            { "slug": "air-conditioner", "name": { "ka": "კონდიციონერის ხელოსანი", "en": "AC Repair", "ru": "Мастер по кондиционерам" }, "price_range": { "low": 50, "high": 150 } }
        ]
    }
];

export default servicesData;
