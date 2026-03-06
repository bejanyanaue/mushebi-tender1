export type BlogPost = {
    id: string;
    slug: string;
    date: string;
    readingTime: string;
    author: {
        name: string;
        avatar: string;
        role: {
            ka: string;
            ru: string;
            en: string;
        };
    };
    thumbnail: string;
    title: {
        ka: string;
        ru: string;
        en: string;
    };
    excerpt: {
        ka: string;
        ru: string;
        en: string;
    };
    content: {
        ka: string[];
        ru: string[];
        en: string[];
    };
};

export const blogData: BlogPost[] = [
    {
        id: "1",
        slug: "moving-tips-tbilisi",
        date: "2026-03-06",
        readingTime: "5 min",
        author: {
            name: "Mushebi.ge Team",
            avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=256&auto=format&fit=crop",
            role: {
                ka: "სერვისის ექსპერტები",
                ru: "Эксперты сервиса",
                en: "Service Experts"
            }
        },
        thumbnail: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=1200&auto=format&fit=crop",
        title: {
            ka: "ტოპ 5 რჩევა თბილისში უსაფრთხო და სწრაფი გადაბარგებისთვის",
            ru: "Топ-5 советов для быстрого и безопасного переезда в Тбилиси",
            en: "Top 5 Tips for a Fast and Safe Move in Tbilisi"
        },
        excerpt: {
            ka: "როგორ მოვემზადოთ გადაბარგებისთვის სტრესის გარეშე? გაიგეთ, რა შეცდომებს უშვებენ ყველაზე ხშირად და როგორ აირიდოთ ისინი თავიდან.",
            ru: "Как подготовиться к переезду без стресса? Узнайте о самых частых ошибках и о том, как их избежать, доверив дело профессионалам.",
            en: "How to prepare for a stress-free move? Find out the most common mistakes and how to avoid them by hiring professionals."
        },
        content: {
            ka: [
                "თბილისში გადაბარგება ხშირად დიდ სტრესთან არის დაკავშირებული, თუმცა სწორი დაგეგმვით ეს პროცესი მარტივი და კომფორტული ხდება.",
                "**1. დაიწყეთ ჩალაგება დროულად:** ნუ გადადებთ ნივთების ჩალაგებას ბოლო დღისთვის. დაიწყეთ იმ ნივთებით, რომლებსაც ყოველდღიურად არ იყენებთ.",
                "**2. გამოიყენეთ სწორი შესაფუთი მასალები:** მყიფე ნივთებისთვის გამოიყენეთ ბუშტუკებიანი შესაფუთი (Bubble wrap). მუყაოს ყუთები უნდა იყოს მყარი და კარგად დაწებებული.",
                "**3. დააწერეთ ყუთებს შიგთავსი:** დეტალურად მიუთითეთ რა დევს თითოეულ ყუთში და რომელ ოთახს ეკუთვნის. ეს გაგიადვილებთ ახალ სახლში ნივთების დაბინავებას.",
                "**4. არ გადატვირთოთ ყუთები:** მძიმე ნივთები (მაგალითად, წიგნები) ჩაალაგეთ პატარა ყუთებში, რათა თავიდან აიცილოთ მათი გახევა ტრანსპორტირებისას.",
                "**5. ანდეთ საქმე პროფესიონალებს:** მეგობრების დახმარება კარგია, მაგრამ Mushebi.ge-ს გამოცდილი მუშები უზრუნველყოფენ თქვენი უძვირფასესი ნივთების 100% უსაფრთხოებას. დაიქირავეთ სატვირთო მანქანა და მუშები ერთ სივრცეში."
            ],
            ru: [
                "Переезд в Тбилиси часто связан с сильным стрессом, но при правильном планировании этот процесс может стать простым и комфортным.",
                "**1. Начинайте упаковку заранее:** Не откладывайте сборы на последний день. Начните с вещей, которые вы не используете каждый день (сезонная одежда, книги).",
                "**2. Используйте правильные материалы:** Для хрупких вещей обязательна пузырчатая пленка. Картонные коробки должны быть плотными и хорошо проклеенными скотчем снизу.",
                "**3. Маркируйте коробки:** Детально подписывайте, что внутри и для какой комнаты предназначена коробка. Это сэкономит вам часы при распаковке.",
                "**4. Не перегружайте коробки:** Тяжелые предметы (например, книги) пакуйте в маленькие коробки, чтобы они не развалились при переноске.",
                "**5. Доверьте дело профессионалам:** Помощь друзей — это здорово, но опытные грузчики **Mushebi.ge** обеспечат 100% сохранность ваших ценностей. Закажите грузовик и грузчиков в одном месте без переплат."
            ],
            en: [
                "Moving in Tbilisi is often associated with high stress, but with proper planning, the process can be simple and comfortable.",
                "**1. Start packing early:** Don't leave packing to the last day. Start with items you don't use daily (seasonal clothes, books).",
                "**2. Use proper materials:** Bubble wrap is essential for fragile items. Cardboard boxes must be sturdy and well-taped at the bottom.",
                "**3. Label the boxes:** Detail what is inside and which room the box belongs to. This will save you hours during unpacking.",
                "**4. Don't overload boxes:** Pack heavy items (like books) in small boxes so they don't break apart during transit.",
                "**5. Trust the professionals:** Friends' help is great, but **Mushebi.ge**'s experienced movers ensure 100% safety of your valuables. Order a truck and movers in one place without overpaying."
            ]
        }
    }
];
