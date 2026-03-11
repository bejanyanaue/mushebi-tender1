import fs from 'fs';

let content = fs.readFileSync('src/data/services.ts', 'utf8');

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
    const regex = new RegExp(`(slug:\\s*['"]${slug}['"][\\s\\S]*?seoKeywords:\\s*{[\\s\\S]*?ka:\\s*\\[)([\\s\\S]*?)(\\])`);
    content = content.replace(regex, (match, p1, p2, p3) => {
        let replacement = p2;
        if (replacement.trim() !== '' && !replacement.trim().endsWith(',')) {
            replacement = replacement.replace(/([^\\s]+)(\\s*)$/, '$1,$2');
        }
        return p1 + replacement + '\n                        ' + newKeywords.map(k => '"' + k + '"').join(',\n                        ') + '\n                    ' + p3;
    });
}

fs.writeFileSync('src/data/services.ts', content);
console.log('Successfully injected transliterated keywords to src/data/services.ts');
