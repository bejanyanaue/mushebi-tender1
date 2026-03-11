import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src/data/services.ts');
let content = fs.readFileSync(filePath, 'utf8');

const mapping = {
    'moving-service': ['avejis gadatana', 'musha dgiurad', 'avejis gadazidva'],
    'office-moving': ['ofisis gadabargeba', 'avejis gadazidva rusebi'],
    'daily-workers': ['musha dgiurad', 'mushagvesachiroeba', 'damxmare musha'],
    'piano-moving': ['pianinos gadatana', 'roialis gadazidva', 'musha dgiurad'],
    'cargo-taxi': ['satvirto taxi', 'mikroavtobusit gadazidva', 'avejis gadazidva iafad'],
    'fridge-carry': ['macivris atana', 'teqnikis gadatana', 'musha dgiurad'],
    'construction-lifting': ['masalis atseva', 'jirafi', 'samushene amwe', 'amwe kalata', 'shavi musha'],
    'after-repair-cleaning': ['remontis shemdeg dasuptaveba', 'generaluri dasuptaveba', 'damlagebeli'],
    'apartment-cleaning': ['binis dasuptaveba', 'damlagebeli dgiurad', 'santeqnikis gawmenda']
};

for (const [slug, newKeywords] of Object.entries(mapping)) {
    const languages = ['ka', 'ru'];
    
    for (const lang of languages) {
        const regex = new RegExp(`(['"]slug['"]:\\s*['"]${slug}['"][\\s\\S]*?['"]seoKeywords['"]:\\s*{[\\s\\S]*?['"]${lang}['"]:\\s*\\[)([\\s\\S]*?)(\\])`, 'g');
        
        content = content.replace(regex, (match: string, prefix: string, currentList: string, suffix: string) => {
            const lines = currentList.split('\n').map((l: string) => l.trim()).filter(Boolean);
            const existing = lines.map((s: string) => s.replace(/,$/, '').trim().replace(/['"]/g, ''));
            const toAdd = (newKeywords as string[]).filter((k: string) => !existing.includes(k));
            
            if (toAdd.length === 0) return match;
            
            // Rebuild the list properly
            let baseList = currentList.trimEnd();
            if (baseList && !baseList.endsWith(',')) {
                // If it ends with a quote, add a comma
                if (baseList.endsWith('"') || baseList.endsWith("'")) {
                    baseList += ',';
                }
            }
            
            const addedFormatted = toAdd.map(k => `"${k}"`).join(',\n                        ');
            
            return `${prefix}${baseList}\n                        ${addedFormatted}\n                    ${suffix}`;
        });
    }
}

fs.writeFileSync(filePath, content, 'utf8');
console.log(`Script finished fixing comma issues.`);
