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
    },
    {
        id: "2",
        slug: "professional-cleaning-tbilisi-guide",
        date: "2026-03-10",
        readingTime: "4 min",
        author: {
            name: "Mushebi.ge Team",
            avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=256&auto=format&fit=crop",
            role: {
                ka: "სერვისის ექსპერტები",
                ru: "Эксперты сервиса",
                en: "Service Experts"
            }
        },
        thumbnail: "/professional-cleaning.png",
        title: {
            ka: "როგორ ავირჩიოთ საუკეთესო დამლაგებელი თბილისში: სრული გზამკვლევი",
            ru: "Как выбрать лучшую службу клининга в Тбилиси: полный гид",
            en: "How to Choose the Best Cleaning Service in Tbilisi: Full Guide"
        },
        excerpt: {
            ka: "გენერალური დასუფთავება თუ ყოველდღიური მოვლა? გაიგეთ, რა უნდა ჰკითხოთ დამლაგებელს სამუშაოს დაწყებამდე და როგორ დაზოგოთ დრო.",
            ru: "Генеральная уборка или регулярная? Узнайте, что спросить у клинера перед началом работы и как сэкономить время, не теряя в качестве.",
            en: "Deep cleaning or regular maintenance? Find out what to ask a cleaner before they start and how to save time without losing quality."
        },
        content: {
            ka: [
                "თბილისში დასუფთავების სერვისზე მოთხოვნა დღითიდღე იზრდება, რაც არჩევანს ართულებს.",
                "**1. განსაზღვრეთ პრიორიტეტები:** გჭირდებათ სტანდარტული დალაგება თუ გენერალური დასუფთავება რემონტის შემდეგ? ფასები და საჭირო აღჭურვილობა მკვეთრად განსხვავდება.",
                "**2. შეამოწმეთ აღჭურვილობა:** პროფესიონალ დამლაგებელს თან უნდა ჰქონდეს ხარისხიანი ქიმიური საშუალებები და საჭირო ინვენტარი.",
                "**3. უსაფრთხოება და ნდობა:** Mushebi.ge-ზე ყველა სპეციალისტი გადის შემოწმებას. ჩვენ ვუფრთხილდებით თქვენს სახლს და ნივთებს.",
                "**4. დააზუსტეთ დეტალები:** წინასწარ შეთანხმდით ისეთ დეტალებზე, როგორიცაა ფანჯრების წმენდა ან მაცივრის შიგნიდან გასუფთავება.",
                "**5. Mushebi.ge-ს უპირატესობა:** ჩვენ გთავაზობთ სწრაფ მოძიებას და ფიქსირებულ ფასებს. აღარ არის საჭირო საათობით ძებნა სოციალურ ქსელებში."
            ],
            ru: [
                "Спрос на услуги клининга в Тбилиси растет, и выбор надежного мастера становится настоящим квестом.",
                "**1. Определите тип уборки:** Вам нужна поддерживающая уборка или генеральная после аренды/ремонта? Это разные навыки и разное оборудование.",
                "**2. Слайды и инвентарь:** Уточните, приносит ли мастер свои чистящие средства. Профессионалы **Mushebi.ge** всегда приходят полностью укомплектованными.",
                "**3. Безопасность:** Мы проверяем каждого исполнителя. Ваше спокойствие и сохранность имущества — наш приоритет №1.",
                "**4. Время и доступ:** Договоритесь, нужно ли ваше присутствие. Многие наши клиенты доверяют нам уборку, пока они находятся в офисе.",
                "**5. Почему Mushebi.ge?** Мы агрегируем лучших частных мастеров города, обеспечивая быстрый выезд и человечный подход к каждой квартире."
            ],
            en: [
                "The demand for cleaning services in Tbilisi is growing, and choosing a reliable specialist can be a real quest.",
                "**1. Define the cleaning type:** Do you need maintenance cleaning or deep cleaning after renovation? These require different skills and tools.",
                "**2. Equipment and supplies:** Clarify if the cleaner brings their own products. **Mushebi.ge** professionals always arrive fully equipped.",
                "**3. Security and trust:** We verify every specialist. Your peace of mind and the safety of your property is our top priority.",
                "**4. Details matter:** Agree in advance on tasks like window cleaning or inside the fridge/oven cleaning.",
                "**5. The Mushebi.ge Advantage:** We bring together the city's best private cleaners, ensuring fast arrival and a personal touch for every home."
            ]
        }
    },
    {
        id: "3",
        slug: "piano-safe-moving-tbilisi-guide",
        date: "2026-03-10",
        readingTime: "6 min",
        author: {
            name: "Mushebi.ge Team",
            avatar: "https://images.unsplash.com/photo-1549490349-8643362247b5?w=100&h=100&fit=crop",
            role: {
                ka: "ლოჯისტიკის ექსპერტი",
                ru: "Эксперт по логистике",
                en: "Logistics Expert"
            }
        },
        thumbnail: "https://images.unsplash.com/photo-1552422535-c45813c61732?w=800&q=80",
        title: {
            ka: "როგორ გადავიტანოთ პიანინო ან სეიფი თბილისში: სრული გზამკვლევი",
            ru: "Как перевезти пианино или сейф в Тбилиси: Полный гид",
            en: "How to Move a Piano or Safe in Tbilisi: Complete Guide"
        },
        excerpt: {
            ka: "მძიმე საგნების ტრანსპორტირება დიდ რისკებთან არის დაკავშირებული. გაიგეთ, როგორ დაიცვათ თქვენი ინსტრუმენტი და თავიდან აიცილოთ დაზიანებები.",
            ru: "Перевозка тяжелых предметов — это искусство. Узнайте, как правильно подготовить пианино или сейф к переезду и не повредить пол и стены.",
            en: "Moving heavy items involves high risks. Learn how to protect your instrument and avoid damages during transportation in Tbilisi."
        },
        content: {
            ka: [
                "**1. წონის შეფასება:** პიანინო საშუალოდ 200-დან 400 კილოგრამამდე იწონის. სეიფები კი ხშირად უფრო მძიმეა.",
                "**2. სპეციალური აღჭურვილობა:** აუცილებელია დამცავი ქამრები, სატვირთო ურიკები და რბილი შესაფუთი მასალა.",
                "**3. პროფესიონალი მუშები:** ასეთი სამუშაო მინიმუმ 4 გამოცდილ ადამიანს საჭიროებს.",
                "**4. Mushebi.ge-ს უპირატესობა:** ჩვენ გვაქვს სპეციალური აღჭურვილობა და დიდი გამოცდილება თბილისის ვიწრო სადარბაზოებში მუშაობის."
            ],
            ru: [
                "**1. Оценка веса и габаритов:** Пианино весит от 200 до 500 кг. Прежде чем начать, нужно точно знать, пройдет ли инструмент в дверной проем и выдержит ли лифт.",
                "**2. Такелажные ремни — это база:** Никогда не пытайтесь нести пианино в руках. Специальные ремни распределяют нагрузку на спину и плечи профи-грузчиков.",
                "**3. Защита поверхностей:** Мы используем плотный картон и стрейч-пленку, чтобы не поцарапать лакированные поверхности и углы стен.",
                "**4. Спуск по лестнице:** В Тбилиси много домов без грузовых лифтов. Спуск пианино по этажам требует синхронности движений и огромной физической силы.",
                "**5. Почему Mushebi.ge?** Наши бригады специализируются именно на тяжелых грузах. У нас есть опыт перевозки антикварных роялей и банковских сейфов весом более 600 кг."
            ],
            en: [
                "**1. Weight Assessment:** A standard piano weighs between 200-500kg. Safes can be even heavier. Know your limits before you start.",
                "**2. Rigging Straps are Essential:** Never try to carry a piano by hand. Professional rigging straps distribute the weight across the movers' shoulders.",
                "**3. Protecting the Instrument:** We use thick padding and industrial-grade stretch wrap to protect the finish and the delicate internal mechanics.",
                "**4. Navigating Tbilisi Stairs:** Many old buildings in Tbilisi lack large elevators. Moving heavy items down stairs requires perfect synchronization and experience.",
                "**5. The Mushebi.ge Difference:** We provide specialized teams equipped with professional tools specifically for pianos and high-security safes."
            ]
        }
    },
    {
        id: "4",
        slug: "construction-lifting-tbilisi-guide",
        date: "2026-03-10",
        readingTime: "5 min",
        author: {
            name: "Mushebi.ge Team",
            avatar: "https://images.unsplash.com/photo-1549490349-8643362247b5?w=100&h=100&fit=crop",
            role: {
                ka: "სერვისის ექსპერტი",
                ru: "Эксперт по логистике",
                en: "Logistics Expert"
            }
        },
        thumbnail: "/construction-lifting.png",
        title: {
            ka: "სამშენებლო მასალის აწევა სართულებზე: ჟირაფი, ამწე თუ მუშები?",
            ru: "Подъем стройматериалов на этажи: Лифт-жираф, кран или грузчики?",
            en: "Lifting Construction Materials to Floors: Giraffe Lift, Crane, or Movers?"
        },
        excerpt: {
            ka: "როგორ ავიტანოთ სამშენებლო მასალები ყველაზე იაფად და სწრაფად? გაიგეთ ყველაფერი 'ჟირაფის' და პროფესიონალი მუშების შესახებ.",
            ru: "Как поднять стройматериалы дешево и быстро? Узнайте все о лифтах-жирафах и профессиональных бригадах грузчиков в Тбилиси.",
            en: "How to lift building supplies efficiently in Tbilisi? Learn everything about Giraffe lifts and professional manual labor teams."
        },
        content: {
            ka: [
                "**1. რა არის 'ჟირაფი'?** ეს არის სპეციალური სამშენებლო ამწე, რომელიც მაგრდება ფანჯარაზე ან აივანზე და საშუალებას იძლევა მასალები პირდაპირ ბინაში შევიდეს.",
                "**2. როდის არის საჭირო 'ამწე კალათა'?** თუ მასალები ძალიან მოცულობითია და სადარბაზოში არ ეტევა, ავტო-ამწე კალათა საუკეთესო გამოსავალია.",
                "**3. დამხმარე მუშების როლი:** ფიზიკური ძალა (ე.წ. 'შავი მუშა') აუცილებელია მასალების მანქანიდან ამწემდე მისატანად და ბინაში დასაწყობებლად.",
                "**4. Mushebi.ge-ს სერვისი:** ჩვენ გთავაზობთ როგორც ტექნიკას, ასევე გამოცდილ მუშებს კომპლექსური სამუშაოებისთვის თბილისის ნებისმიერ უბანში."
            ],
            ru: [
                "**1. Лифт-Жираф (ჟირაფი):** Это мобильный строительный подъемник, который устанавливается в оконный проем. Идеально для подъема гипсокартона и профилей без использования лифта.",
                "**2. Автовышка (ამწე კალათა):** Если пролеты лестниц узкие, а лифт не работает, автовышка поднимет паллеты с плиткой или кирпичом прямо на балкон.",
                "**3. Сила чернорабочих (შავი მუშა):** Даже при наличии техники, нужны люди для разгрузки машины и распределения смесей по комнатам.",
                "**4. Комплексный подход:** В **Mushebi.ge** вы можете заказать и технику, и бригаду подсобных рабочих одновременно, экономя время на логистике."
            ],
            en: [
                "**1. The Giraffe Lift (ჟირაფი):** A specialized construction hoist mounted on windows or balconies. Best for lifting drywall and profiles directly to the room.",
                "**2. Lifting Baskets (ამწე კალათა):** For bulky items that don't fit in stairs or elevators, a truck-mounted lifting basket is the safest choice.",
                "**3. Manual Labor (დამხმარე მუშა):** Physical strength is still required to move supplies from the truck to the lift and stack them properly inside.",
                "**4. Mushebi.ge Advantage:** We provide both the equipment and the experienced manual labor teams for any construction logistics in Tbilisi."
            ]
        }
    },
    {
        id: "5",
        slug: "construction-waste-removal-tbilisi",
        date: "2026-03-10",
        readingTime: "4 min",
        author: {
            name: "Mushebi.ge Team",
            avatar: "https://images.unsplash.com/photo-1549490349-8643362247b5?w=100&h=100&fit=crop",
            role: {
                ka: "ეკოლოგიის ექსპერტი",
                ru: "Эксперт по экологии",
                en: "Ecology Expert"
            }
        },
        thumbnail: "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?q=80&w=1200&auto=format&fit=crop",
        title: {
            ka: "სამშენებლო ნაგვის გატანა თბილისში: რა უნდა ვიცოდეთ და როგორ დავზოგოთ",
            ru: "Вывоз строительного мусора в Тбилиси: что нужно знать и как сэкономить",
            en: "Construction Waste Removal in Tbilisi: What You Need to Know"
        },
        excerpt: {
            ka: "რემონტის დასრულების შემდეგ ნაგვის გატანა დიდ პრობლემად იქცევა. გაიგეთ, სად იყრება სამშენებლო ნარჩენები კანონიერად და როგორ შეარჩიოთ მანქანა.",
            ru: "После ремонта горы мусора становятся настоящей проблемой. Узнайте, куда законно вывозить строительные отходы и как подобрать транспорт.",
            en: "After renovation, mountains of waste become a real problem. Learn where to legally dispose of construction debris and how to choose transport."
        },
        content: {
            ka: [
                "თბილისში სამშენებლო ნაგვის ჩვეულებრივ ურნებში ჩაყრა ჯარიმდება. აუცილებელია სპეციალური ორგანიზებული გატანა ნაგავსაყრელზე.",
                "**1. ნარჩენების დახარისხება:** სანამ მანქანას გამოიძახებთ, ჩაყარეთ ნაგავი სპეციალურ გამძლე ტომრებში. ეს დააჩქარებს მუშების მიერ მის ჩატვირთვას.",
                "**2. ტრანსპორტის შერჩევა:** მცირე მოცულობისთვის საკმარისია ფურგონი (Ford Transit), ხოლო დიდი რაოდენობისთვის (ბლოკი, ბეტონი) საჭიროა თვითმცლელი (ზილი, კამაზი).",
                "**3. მუშების დაქირავება (შავი მუშა):** ტომრების მძიმე წონის გამო, სართულებიდან ჩამოტანა დიდ ფიზიკურ ძალას მოითხოვს, განსაკუთრებით ლიფტის არარსებობისას.",
                "**4. რატომ Mushebi.ge?** ჩვენ უზრუნველვყოფთ როგორც გამოცდილ მუშებს ნაგვის ჩამოსატანად, ასევე შესაბამის მანქანას ნაგავსაყრელზე გასატანად ერთიან, ოპტიმალურ ფასად."
            ],
            ru: [
                "Выбрасывать строительный мусор в обычные баки в Тбилиси строго запрещено и карается штрафом. Необходим организованный вывоз на официальные свалки.",
                "**1. Подготовка и упаковка:** Перед вызовом машины упакуйте мусор в плотные строительные мешки. Не перегружайте их — так грузчики быстрее и безопаснее их спустят.",
                "**2. Выбор транспорта:** Для 10-20 мешков подойдет обычный грузовой Форд Транзит. Если у вас тяжелый бой кирпича или бетона, потребуется самосвал (ЗИЛ или КамАЗ).",
                "**3. Услуги грузчиков (შავი მუშა):** Спуск тяжелых мешков, особенно без лифта — невероятно тяжелый труд. Нанимать профессиональных физически крепких рабочих дешевле, чем лечить сорванную спину.",
                "**4. Комплексное решение от Mushebi.ge:** Мы берем всю пыльную работу на себя. Подаем машину нужного объема и команду крепких парней для быстрого спуска и погрузки."
            ],
            en: [
                "Throwing construction debris into regular municipal bins in Tbilisi is strictly prohibited and subject to fines. Organized transport to official landfills is required.",
                "**1. Preparation and packing:** Before calling a truck, pack the waste in heavy-duty construction bags. Ensure they are not over-packed so movers can carry them safely.",
                "**2. Choosing the right truck:** A cargo van (Ford Transit) is enough for 10-20 bags. For heavy concrete or brick rubble, a larger dump truck (ZIL or KamAZ) is necessary.",
                "**3. Hiring movers (შავი მუშა):** Carrying heavy bags down multiple floors, especially without an elevator, requires immense physical strength. It's best left to professionals.",
                "**4. All-in-one with Mushebi.ge:** We provide the right vehicle for your volume and a team of strong movers to haul the bags down and load them quickly, saving you time and effort."
            ]
        }
    }
];
