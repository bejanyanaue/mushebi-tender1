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
    },
    {
        id: "6",
        slug: "best-construction-stores-tbilisi-guide",
        date: "2026-03-11",
        readingTime: "7 min",
        author: {
            name: "Mushebi.ge Team",
            avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?q=80&w=256&auto=format&fit=crop",
            role: {
                ka: "სერვისის ექსპერტები",
                ru: "Эксперты сервиса",
                en: "Service Experts"
            }
        },
        thumbnail: "/images/blog/construction-stores.png",
        title: {
            ka: "სამშენებლო მაღაზიები თბილისში: სად ვიყიდოთ მასალები იაფად?",
            ru: "Лучшие строительные магазины Тбилиси: Где покупать материалы?",
            en: "Best Construction Stores in Tbilisi: Where to Buy Supplies?"
        },
        excerpt: {
            ka: "Domino, Gorgia თუ ელიავა? გაიგეთ რომელია საუკეთესო სამშენებლო ჰიპერმარკეტი თბილისში და როგორ მოაწყოთ მასალების მიწოდება ბინამდე.",
            ru: "Domino, Gorgia или Элиава? Узнайте, какой строительный гипермаркет выбрать и как организовать подъем материалов прямо в квартиру.",
            en: "Domino, Gorgia or Eliava? Find out which hypermarket is best and how to organize lifting of materials directly to your apartment."
        },
        content: {
            ka: [
                "**1. Domino (დომინო):** ყველაზე დიდი არჩევანი და კომფორტული გარემო. იდეალურია მათთვის, ვინც ეძებს ყველაფერს ერთ სივრცეში, დაწყებული სანტექნიკიდან, დამთავრებული დეკორით.",
                "**2. Gorgia (გორგია):** ცნობილია დაბალი ფასებით და ხშირი აქციებით. თუ გჭირდებათ ბევრი ცემენტი, ბლოკი ან ფილა, გორგია საუკეთესო არჩევანია.",
                "**3. ელიავას ბაზრობა:** ტრადიციული ადგილი, სადაც შეგიძლიათ ვაჭრობა. აქ ნახავთ სპეციფიკურ დეტალებს, რომლებსაც ჰიპერმარკეტებში ვერ იპოვით.",
                "**4. ტრანსპორტირების პრობლემა:** გახსოვდეთ, რომ მაღაზიის მიწოდება მხოლოდ სადარბაზომდეა. მასალების (გიფსოკარდონი, სტიაჟკა) სართულზე ატანა თქვენი საზრუნავია.",
                "**5. Mushebi.ge-ს დახმარება:** ნუ დაელოდებით, სანამ მასალები ქუჩაში დასველდება. დაგვიკავშირდით და ჩვენი მუშები 30 წუთში იქნებიან ადგილზე ყველაფრის ასატანად."
            ],
            ru: [
                "**1. Domino (Домино):** Огромный выбор и европейский уровень сервиса. Здесь можно найти всё — от лампочек до сантехники мировых брендов.",
                "**2. Gorgia (Горгия):** Сеть с самыми демократичными ценами. Идеально подходит для закупки черновых материалов (смеси, профили) в больших объемах.",
                "**3. Элиава (Рынок):** Место для тех, кто любит торговаться и искать редкие запчасти. Здесь можно найти мастеров и узкоспециализированный инструмент.",
                "**4. Главный нюанс доставки:** Доставка из Domino или Gorgia обычно осуществляется только «до бордюра». Подъем 50 мешков цемента на 8 этаж — это отдельный квест.",
                "**5. Наше решение:** Не мучайте свою спину. Закажите в **Mushebi.ge** услугу «Подъем стройматериалов». Наши парни приедут ровно к моменту прибытия грузовика из магазина."
            ],
            en: [
                "**1. Domino:** The largest selection and premium service. Great for finding everything from plumbing to decor in one walk.",
                "**2. Gorgia:** Known for competitive pricing and bulk discounts. If you need a lot of dry mixes or tiles, this is your go-to store.",
                "**3. Eliava Bazaar:** A traditional market where you can negotiate. Best for finding rare parts and specific local tools.",
                "**4. The Delivery Trap:** Most stores only deliver to your building's entrance. Carrying 100 drywall sheets to the 10th floor is not included.",
                "**5. Mushebi.ge to the Rescue:** Don't let your supplies sit on the sidewalk. Order our 'Lifting Service' and our team will be there exactly when the truck arrives."
            ]
        }
    },
    {
        id: "7",
        slug: "ikea-delivery-tbilisi-guide",
        date: "2026-03-11",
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
        thumbnail: "/images/blog/furniture-delivery.png",
        title: {
            ka: "IKEA თბილისში: როგორ ვიყიდოთ და როგორ მოვიტანოთ სახლში?",
            ru: "IKEA в Тбилиси: Как заказать и доставить мебель без хлопот?",
            en: "IKEA in Tbilisi: How to Buy and Deliver Furniture Easily?"
        },
        excerpt: {
            ka: "მიუხედავად იმისა, რომ ოფიციალური IKEA არ არის, თბილისში ბევრი გზაა საყვარელი ავეჯის მისაღებად. გაიგეთ, როგორ მოაწყოთ ტრანსპორტირება და აწყობა.",
            ru: "Хотя официальной ИКЕА в Грузии нет, есть проверенные способы купить шведскую мебель. Узнайте про посредников, доставку и профессиональную сборку.",
            en: "Even without an official IKEA store, there are many ways to get your favorite furniture in Tbilisi. Learn about resellers, delivery, and assembly."
        },
        content: {
            ka: [
                "**1. სად ვიყიდოთ?** თბილისში რამდენიმე დიდი გადამყიდველია (მაგალითად, 'Furniture from IKEA'), ასევე შეგიძლიათ გამოიყენოთ გამოწერის სერვისები თურქეთიდან.",
                "**2. მიწოდების დრო:** თურქეთიდან ჩამოსვლას ჩვეულებრივ 7-დან 14 დღემდე სჭირდება. მოემზადეთ ნივთების მისაღებად წინასწარ.",
                "**3. ტრანსპორტირება ქალაქში:** როცა თქვენი ყუთები საწყობში ჩამოვა, დაგჭირდებათ სატვირთო ტაქსი მათ სახლში მოსატანად.",
                "**4. აწყობა (Assembling):** IKEA-ს ავეჯი მარტივი გეჩვენებათ, მაგრამ დიდი კარადების აწყობა დროს და ნერვებს მოითხოვს.",
                "**5. Mushebi.ge-ს უპირატესობა:** ჩვენი მუშები არა მხოლოდ მოგიტანენ ყუთებს ოთახამდე, არამედ ააწყობენ ნებისმიერ ავეჯს იმავე დღეს. ერთი გამოძახება - სრული სერვისი."
            ],
            ru: [
                "**1. Где покупать?** В Тбилиси работают крупные шоурумы-посредники и службы доставки из IKEA Турция. Вы выбираете на сайте, они привозят.",
                "**2. Логистика из Турции:** Обычно ожидание занимает от 1 недели. Мебель приходит в разобранном виде в плоских коробках.",
                "**3. Доставка по городу:** Когда мебель прибудет на склад в Тбилиси, вам предложат местную доставку, которая часто стоит неоправданно дорого.",
                "**4. Сборка — это искусство:** Инструкции ИКЕА понятны, но для сборки гардеробов ПАКС или кухонь нужны профессиональные инструменты и опыт.",
                "**5. Mushebi.ge поможет:** Мы предлагаем комплекс: наше грузовое такси заберет мебель со склада, а наши мастера соберут её под ключ. Быстро, аккуратно, в удобное вам время."
            ],
            en: [
                "**1. Where to Buy?** Use local resellers or services that deliver directly from IKEA Turkey. You pick from the catalog, they handle the borders.",
                "**2. Shipping Times:** Expect 7 to 14 days for delivery from Turkey. The furniture arrives in the famous flat-pack boxes.",
                "**3. Local Transport:** Once it hits the warehouse in Tbilisi, you need a reliable truck to bring those heavy boxes to your door.",
                "**4. The Assembly Challenge:** IKEA manuals are great, but assembling a full kitchen or a PAX wardrobe requires power tools and a lot of patience.",
                "**5. Why Mushebi.ge?** We offer a 'Store-to-Room' service. We pick up your furniture from the warehouse, deliver it to your floor, and assemble it on the spot."
            ]
        }
    },
    {
        id: "8",
        slug: "avejis-gadazidva-gidi",
        date: "2026-04-15",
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
        thumbnail: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?q=80&w=1200&auto=format&fit=crop",
        title: {
            ka: "ავეჯის გადაზიდვა თბილისში: სრული გიდი ფასებით 2025",
            ru: "Перевозка мебели в Тбилиси: полный гид с ценами 2025",
            en: "Furniture Moving in Tbilisi: Complete Price Guide 2025"
        },
        excerpt: {
            ka: "ავეჯის გადაზიდვა 30₾-დან — რეალური ფასები, ლაიფჰაქები სართულებზე ჩამოტანისთვის და როგორ ავირჩიოთ სანდო კომპანია.",
            ru: "Перевозка мебели от 30₾ — реальные цены, советы по спуску с этажей без лифта и как выбрать надёжную компанию.",
            en: "Furniture moving from 30 GEL — real prices, tips for carrying down without an elevator and how to choose a reliable company."
        },
        content: {
            ka: [
                "ავეჯის გადაზიდვა თბილისში ყველა შემთხვევაში განსხვავებულ ხარჯს ნიშნავს — ერთ სავარძელს სხვა ღირს, ხოლო სრულ კვარტირას — სხვა. ეს სტატია დაგეხმარება გაიგო რეალური ფასები და ზედმეტი ხარჯების თავიდან აცილებაში.",
                "**ფასების სიახლე 2025 წლისათვის:** ერთი ნივთის (სავარძელი, საწოლი, კარადა) გადაზიდვა ქალაქის ფარგლებში ღირს 30-60₾. სრული ბინის გადაბარგება 1-2-ოთახიანი — 100-250₾, 3-4-ოთახიანი — 250-500₾. ეს ფასები მოიცავს მუშების მუშაობას, ტრანსპორტს და სტანდარტულ ჩამოტანას.",
                "**ლიფტის გარეშე სართულები:** ბევრი კომპანია სართულების ანაზღაურებას ამატებს. Mushebi.ge-ზე კი ეს ფასში შედის — ჩვენი მუშები ჩამოიტანენ ავეჯს ნებისმიერი სართულიდან კიბეებით, დამატებითი გადახდის გარეშე.",
                "**ფასის შეფარდება 30₾-ზე:** ინტერნეტში ხშირად ნახავთ 'ავეჯის გადაზიდვა 30 ლარი'. ეს ფასი ეხება ერთ მცირე ნივთს ახლო მანძილზე — მაგ. სავარძელი ერთ უბანში. სრული კვარტირის გადაბარგება რა თქმა უნდა მეტი ღირს, მაგრამ 30₾ ფასი ნამდვილად არსებობს ერთი ნივთისთვის.",
                "**სანდო კომპანიის არჩევა:** ყურადღება მიაქციეთ სამ ფაქტორს: 1) ფიქსირებული ფასი — ადგილზე ფასის მატება დაუშვებელია; 2) გამოცდილება — მინიმუმ 2 წელი ბაზარზე; 3) WhatsApp-ი ან ონლაინ-ჯავშანი — ეს ნიშნავს, რომ კომპანია ორგანიზებულია. Mushebi.ge-ზე ყველა ეს პირობა შეკრებილია — გამოიძახეთ WhatsApp-ით."
            ],
            ru: [
                "Перевозка мебели в Тбилиси имеет разную стоимость в зависимости от объёма: один диван и полная квартира — это совершенно разные цены. Эта статья поможет вам разобраться в реальных расценках и избежать переплат.",
                "**Актуальные цены 2025 года:** Перевозка одного предмета (кресло, кровать, шкаф) по городу стоит 30-60₾. Полный переезд 1-2-комнатной квартиры — 100-250₾, 3-4-комнатной — 250-500₾. В эти цены уже входит работа грузчиков, транспорт и стандартный спуск с этажей.",
                "**Этажи без лифта:** Многие компании добавляют доплату за этажность. В Mushebi.ge этого нет — наши грузчики спустят мебель с любого этажа по лестнице без каких-либо доплат.",
                "**Психологический якорь «30 лари»:** В интернете вы часто увидите объявления «перевозка мебели 30 лари». Эта цена относится к одному небольшому предмету на небольшое расстояние. Полный переезд, конечно, дороже, но цена 30₾ за один предмет — абсолютная реальность.",
                "**Как выбрать надёжную компанию:** Обращайте внимание на три вещи: 1) Фиксированная цена — на месте ничего не добавляют; 2) Опыт — минимум 2 года на рынке; 3) WhatsApp или онлайн-бронирование — это признак организованности. В Mushebi.ge всё это есть — звоните в WhatsApp."
            ],
            en: [
                "Furniture moving in Tbilisi costs very differently depending on volume: one armchair versus a full apartment are completely different prices. This guide will help you understand real rates and avoid overpaying.",
                "**2025 Price Update:** Moving a single item (sofa, bed, wardrobe) within the city costs 30-60 GEL. A full 1-2 room apartment move costs 100-250 GEL, and 3-4 rooms costs 250-500 GEL. These prices include movers, a truck, and standard stair carry.",
                "**No Elevator? No Problem:** Many companies add surcharges for floors. At Mushebi.ge, stairs are included — our movers carry furniture down from any floor with no extra charge.",
                "**The 30 GEL Price Anchor:** You will often see 'furniture moving 30 lari' online. This price applies to one small item over a short distance. A full apartment move costs more, but 30 GEL for a single item is absolutely real.",
                "**Choosing a Reliable Company:** Watch for three things: 1) Fixed price — nothing added on site; 2) Experience — at least 2 years on the market; 3) WhatsApp or online booking — this signals organization. Mushebi.ge checks all three — book via WhatsApp."
            ]
        }
    },
    {
        id: "9",
        slug: "mushis-vakantsia-tbilisi",
        date: "2026-04-18",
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
        thumbnail: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?q=80&w=1200&auto=format&fit=crop",
        title: {
            ka: "მუშის ვაკანსია თბილისში: სად ეძებოთ დღიური სამუშაო 2025",
            ru: "Вакансия рабочего в Тбилиси: где искать работу с ежедневной оплатой 2025",
            en: "Laborer Jobs in Tbilisi: Where to Find Daily Pay Work in 2025"
        },
        excerpt: {
            ka: "დღიური 50-100₾ ანაზღაურება — მტვირთავი, დამხმარე მუშა, სატვირთო მძღოლი. სად ეძებოთ სამუშაო, რა ვებ-გვერდებია და Mushebi.ge-ს განხილვა.",
            ru: "Ежедневная зарплата 50-100₾ — грузчик, подсобный рабочий, водитель. Где искать работу, какие сайты использовать и обзор Mushebi.ge.",
            en: "Daily pay 50-100 GEL — porter, handyman, driver. Where to look, which sites to use and a review of Mushebi.ge."
        },
        content: {
            ka: [
                "თბილისში დღიური სამუშაოს ბაზარი სწრაფად ვითარდება. მტვირთავი, დამხმარე მუშა ან სატვირთო მძღოლი — ეს პროფესიები მოთხოვნადია ყოველ დღე. სტატიაში განვიხილავთ სად ეძებოთ სამუშაო და რა ვარიანტები გაქვთ.",
                "**SS.ge / Jobs.ss.ge:** ყველაზე პოპულარული საიტი, სადაც შეხვდებით ათასობით განცხადებას. ნაკლი — ბევრი ძველი განცხადება, ხშირად მოჩვენებითი ვაკანსიები. ანაზღაურება: 50-150₾/დღე გამოცდილების მიხედვით.",
                "**Mymarket.ge:** ძირითადად კომერციული ვაკანსიები. ნახავთ მოთხოვნებს სამშენებლო ფირმებიდან, სასტუმრო-რესტორნებიდან, საწყობებიდან. ანაზღაურება: 40-80₾/დღე.",
                "**Mushebi.ge — სწრაფი გზა:** ჩვენ ყოველ დღე გვჭირდება მუშები გადაბარგების, ავეჯის გადაზიდვის და სამშენებლო სამუშაოებისთვის. ჩვენთან სამუშაოს მოძებნა მარტივია — მოგვწერეთ WhatsApp-ზე. ანაზღაურება: 50-100₾/დღე, გადახდა ყოველდღე.",
                "**რჩევები სამუშაოს ძებნისას:** 1) ყოველთვის გაარკვიეთ ფიქსირებულია თუ საათობრივია ანაზღაურება; 2) ნუ შეთანხმდებით 'ანაზღაურება — შეთანხმებით' — ითხოვეთ კონკრეტული ციფრი; 3) Mushebi.ge-ზე ჩვენ ვიხდით ყოველდღე — გაყინვის გარეშე; 4) ფხიზელი ყოფნა და პუნქტუალობა — ეს ჩვენი მთავარი მოთხოვნაა."
            ],
            ru: [
                "Рынок дневного труда в Тбилиси быстро развивается. Грузчик, подсобный рабочий или водитель — эти профессии востребованы каждый день. В статье разберём, где искать работу и какие варианты у вас есть.",
                "**SS.ge / Jobs.ss.ge:** Самый популярный сайт с тысячами объявлений. Минус — много устаревших вакансий и фиктивных предложений. Оплата: 50-150₾/день в зависимости от опыта.",
                "**Mymarket.ge:** В основном коммерческие вакансии. Здесь есть запросы от строительных фирм, гостиниц, ресторанов и складов. Оплата: 40-80₾/день.",
                "**Mushebi.ge — быстрый путь:** Нам каждый день нужны рабочие для переездов, перевозки мебели и строительных работ. Найти работу у нас просто — напишите в WhatsApp. Оплата: 50-100₾/день, расчёт ежедневно.",
                "**Советы при поиске работы:** 1) Всегда уточняйте — фиксированная или почасовая оплата; 2) Не соглашайтесь на 'оплата — договорная' — требуйте конкретную сумму; 3) В Mushebi.ge мы платим каждый день — без задержек; 4) Трезвость и пунктуальность — наше главное требование."
            ],
            en: [
                "The daily labor market in Tbilisi is growing fast. Porter, handyman, or cargo driver — these professions are in demand every day. In this article we cover where to find work and what options you have.",
                "**SS.ge / Jobs.ss.ge:** The most popular site with thousands of listings. Downside — many outdated ads and ghost vacancies. Pay range: 50-150 GEL/day depending on experience.",
                "**Mymarket.ge:** Primarily commercial vacancies. You will find requests from construction firms, hotels, restaurants, and warehouses. Pay: 40-80 GEL/day.",
                "**Mushebi.ge — the fast track:** We need workers every day for moves, furniture transport, and construction tasks. Finding work with us is simple — just message us on WhatsApp. Pay: 50-100 GEL/day, paid daily.",
                "**Tips when job hunting:** 1) Always clarify whether pay is fixed or hourly; 2) Never agree to 'pay by negotiation' — ask for a specific number; 3) At Mushebi.ge we pay every day — no delays; 4) Sobriety and punctuality — these are our main requirements."
            ]
        }
    }
];