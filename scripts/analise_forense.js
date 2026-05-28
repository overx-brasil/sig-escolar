import fs from 'fs';
import path from 'path';

// Configurações
const SRC_DIR = path.resolve('./src');
const MAX_LINES_PER_FILE = 400; // Limite de linhas ideal
const REPORT_FILE = path.resolve('./RELATORIO_FORENSE_PERFORMANCE.md');

// Estrutura do Relatório
const report = {
  giganticFiles: [],
  missingMemoization: [],
  heavyImports: [],
  totalFilesScanned: 0,
};

function scanDirectory(dir) {
  const files = fs.readdirSync(dir);

  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      scanDirectory(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.ts')) {
      analyzeFile(fullPath);
    }
  }
}

function analyzeFile(filePath) {
  report.totalFilesScanned++;
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.split('\n');
  const lineCount = lines.length;

  const relativePath = path.relative(process.cwd(), filePath);

  // 1. Arquivos Gigantes
  if (lineCount > MAX_LINES_PER_FILE) {
    report.giganticFiles.push({ file: relativePath, lines: lineCount });
  }

  // 2. Falta de Memoização em arquivos grandes
  // Componentes com muito código e estado, mas sem memoização
  if (filePath.endsWith('.tsx') && lineCount > 150) {
    if (!content.includes('useMemo') && !content.includes('useCallback') && !content.includes('React.memo')) {
      report.missingMemoization.push(relativePath);
    }
  }

  // 3. Importações Pesadas (ex: importando lib inteira em vez de path específico)
  if (content.match(/import\s+{.*}\s+from\s+['"]lucide-react['"]/)) {
    // Apenas aviso geral se houver muitos ícones importados juntos
    const lucideImport = content.match(/import\s+{([^}]+)}\s+from\s+['"]lucide-react['"]/);
    if (lucideImport && lucideImport[1].split(',').length > 10) {
      report.heavyImports.push({
        file: relativePath,
        issue: 'Mais de 10 ícones importados do lucide-react simultaneamente (pode inflar o bundle caso não haja tree-shaking eficiente).'
      });
    }
  }
}

console.log('Iniciando análise forense de performance...');
scanDirectory(SRC_DIR);

// Ordena resultados
report.giganticFiles.sort((a, b) => b.lines - a.lines);

// Gera Markdown
let md = `# 🕵️‍♂️ Relatório Forense de Performance - SIGEscolar V2.0\n\n`;
md += `> **Arquivos verificados:** ${report.totalFilesScanned}\n\n`;

md += `## 🚨 1. Componentes Gigantes (> ${MAX_LINES_PER_FILE} linhas)\n`;
md += `Arquivos muito grandes são difíceis de manter e atrasam o "First Contentful Paint" se não usarem *Code Splitting* (\`React.lazy\`).\n\n`;
md += `| Arquivo | Linhas | Ação Recomendada |\n`;
md += `|---------|--------|------------------|\n`;
report.giganticFiles.forEach(f => {
  md += `| \`${f.file}\` | ${f.lines} | Extrair sub-componentes / Lazy Load |\n`;
});

md += `\n## ⚠️ 2. Possível Falta de Memoização em Componentes Pesados\n`;
md += `Arquivos com mais de 150 linhas sem nenhum \`useMemo\`, \`useCallback\` ou \`React.memo\` podem sofrer de "Re-renderizações excessivas".\n\n`;
report.missingMemoization.forEach(f => {
  md += `- \`${f}\`\n`;
});

md += `\n## 📦 3. Importações Pesadas\n`;
report.heavyImports.forEach(f => {
  md += `- \`${f.file}\`: ${f.issue}\n`;
});

fs.writeFileSync(REPORT_FILE, md, 'utf8');

console.log('✅ Análise concluída!');
console.log(`📄 Relatório gerado em: ${REPORT_FILE}`);
