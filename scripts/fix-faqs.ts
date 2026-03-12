import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src/data/services.ts');
let content = fs.readFileSync(filePath, 'utf8');

// Pattern for the repetitive FAQ
// Using a more flexible regex for whitespace
const genericFaqPattern = /"question":\s*\{\s*"ka":\s*"რატომ უნდა ავირჩიოთ .*? ჩვენთან\?",\s*"ru":\s*"Почему стоит выбрать .*? у нас\?",\s*"en":\s*"Why choose our .*? service\?"\s*\},\s*"answer":\s*\{\s*"ka":\s*"ჩვენ გთავაზობთ საუკეთესო ხარისხს, სწრაფ მომსახურებას და კონკურენტულ ფასებს ბაზარზე\.",\s*"ru":\s*"Мы предлагаем высочайшее качество, быстрое обслуживание и самые конкурентные цены на рынке\.",\s*"en":\s*"We offer the highest quality, fast service, and the most competitive prices on the market\."\s*\}/g;

const improvedFaq = `"question": {
                        "ka": "რატომ უნდა ავირჩიოთ {service} {city}-ში ჩვენთან?",
                        "ru": "Почему стоит выбрать {service} в {city} именно у нас?",
                        "en": "Why choose our {service} in {city}?"
                    },
                    "answer": {
                        "ka": "ჩვენი გუნდი უზრუნველყოფს სწრაფ რეაგირებას {city}-ში, ფიქსირებულ ფასებს და პროфессионаალურ მიდგომას ნებისმიერი სირთულის დავალებაზე.",
                        "ru": "Наша команда обеспечивает быстрый выезд в {city}, фиксированные цены и профессиональный подход к задачам любой сложности.",
                        "en": "Our team ensures fast response in {city}, fixed pricing, and a professional approach to tasks of any complexity."
                    }`;

const newContent = content.replace(genericFaqPattern, improvedFaq);
if (newContent !== content) {
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log('✅ Generic FAQs updated with placeholders and better content.');
} else {
    console.log('⚠️ No generic FAQs found to update.');
}
