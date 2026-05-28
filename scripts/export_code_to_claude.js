import fs from 'fs';
import path from 'path';

// Diretórios principais que queremos exportar
const directoriesToScan = ['src', 'supabase/functions', 'supabase/migrations'];
// Arquivo final onde todo o código será colocado
const outputFile = path.resolve('SIGESCOLAR_FULL_SOURCE.txt');

let outputContent = '=== CÓDIGO FONTE COMPLETO: SIGESCOLAR V2.0 ===\n\n';

function scanDir(dir) {
    if (!fs.existsSync(dir)) return;
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        
        // Ignorar pastas pesadas e irrelevantes
        if (fullPath.includes('node_modules') || fullPath.includes('dist') || fullPath.includes('.git') || fullPath.includes('build')) continue;
        
        const stat = fs.statSync(fullPath);
        if (stat.isDirectory()) {
            scanDir(fullPath);
        } else {
            // Pegar apenas extensões de código-fonte
            const ext = path.extname(fullPath);
            if (['.tsx', '.ts', '.js', '.jsx', '.sql', '.json'].includes(ext)) {
                // Para evitar entupir o json de package-lock, filtramos ele:
                if (file === 'package-lock.json') continue;

                try {
                    const content = fs.readFileSync(fullPath, 'utf8');
                    const relativePath = path.relative(process.cwd(), fullPath);
                    outputContent += `\n\n=================================================================\n`;
                    outputContent += `ARQUIVO: ${relativePath}\n`;
                    outputContent += `=================================================================\n\n`;
                    outputContent += content;
                } catch (err) {
                    console.error(`Erro ao ler ${fullPath}`);
                }
            }
        }
    }
}

console.log('Gerando exportação de todo o código fonte para o Claude Code...');

for (const dir of directoriesToScan) {
    scanDir(path.resolve(dir));
}

// Adicionar arquivos soltos da raiz do projeto
const rootFiles = ['package.json', 'vite.config.ts', 'tsconfig.json', 'tailwind.config.ts', 'README.md', 'ARCHITECTURE.md'];
for (const rf of rootFiles) {
    const fullPath = path.resolve(rf);
    if (fs.existsSync(fullPath)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        outputContent += `\n\n=================================================================\n`;
        outputContent += `ARQUIVO: ${rf}\n`;
        outputContent += `=================================================================\n\n`;
        outputContent += content;
    }
}

fs.writeFileSync(outputFile, outputContent, 'utf8');
console.log('✅ Pronto! O código completo foi unificado no arquivo:');
console.log(outputFile);
