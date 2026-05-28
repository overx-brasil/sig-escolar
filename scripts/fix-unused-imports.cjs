/**
 * fix-unused-imports.cjs
 * 
 * Reads TypeScript error output and removes unused imports/variables (TS6133).
 * Safe approach: only handles import removals and prefixing locals with _.
 * 
 * Usage: node scripts/fix-unused-imports.cjs typecheck_errors_p1b.txt
 */

const fs = require('fs');
const path = require('path');

const errFile = process.argv[2] || 'typecheck_errors_p1b.txt';
const errors = fs.readFileSync(errFile, 'utf8').split('\n');

// Parse TS6133 errors
const ts6133 = [];
for (const line of errors) {
  const m = line.match(/^(.+?)\((\d+),(\d+)\): error TS6133: '(.+?)' is declared but its value is never read/);
  if (m) {
    ts6133.push({ file: m[1].trim(), line: parseInt(m[2]), col: parseInt(m[3]), name: m[4] });
  }
}

console.log(`Found ${ts6133.length} TS6133 errors across files.`);

// Group by file
const byFile = {};
for (const e of ts6133) {
  if (!byFile[e.file]) byFile[e.file] = [];
  byFile[e.file].push(e);
}

let totalFixed = 0;
let totalFiles = 0;

for (const [relFile, errs] of Object.entries(byFile)) {
  const absFile = path.resolve(relFile);
  if (!fs.existsSync(absFile)) {
    console.warn(`  SKIP (not found): ${relFile}`);
    continue;
  }

  let content = fs.readFileSync(absFile, 'utf8');
  const lines = content.split('\n');
  let modified = false;
  const unusedNames = errs.map(e => e.name);

  // Process each unused name
  for (const name of unusedNames) {
    // Strategy 1: Remove from named import { A, B, C }
    // Match: import { ..., name, ... } from "..."
    const namedImportRe = new RegExp(
      `(import\\s*\\{[^}]*?)\\b${escapeRegex(name)}\\b\\s*,?\\s*([^}]*?\\}\\s*from\\s*['"][^'"]+['"];?)`,
      'g'
    );

    let replaced = false;
    content = content.replace(namedImportRe, (match, before, after) => {
      // Remove the name from the import list
      const cleanBefore = before.replace(new RegExp(`\\b${escapeRegex(name)}\\b\\s*,?\\s*`), '');
      const cleanAfter = after.replace(new RegExp(`\\b${escapeRegex(name)}\\b\\s*,?\\s*`), '');
      
      // Reconstruct
      let result = cleanBefore + cleanAfter;
      // Clean up trailing/leading commas inside braces
      result = result.replace(/\{\s*,/, '{');
      result = result.replace(/,\s*\}/, ' }');
      result = result.replace(/,\s*,/g, ',');
      
      // Check if import is now empty: import { } from "..."
      if (/import\s*\{\s*\}\s*from/.test(result)) {
        replaced = true;
        modified = true;
        return ''; // Remove entire line
      }
      
      replaced = true;
      modified = true;
      return result;
    });

    if (replaced) {
      totalFixed++;
      continue;
    }

    // Strategy 2: Remove entire default/namespace import line
    // import X from "..."  or  import * as X from "..."
    const defaultImportRe = new RegExp(
      `^\\s*import\\s+(?:\\*\\s+as\\s+)?${escapeRegex(name)}\\s+from\\s+['"][^'"]+['"];?\\s*$`,
      'gm'
    );
    const before = content;
    content = content.replace(defaultImportRe, '');
    if (content !== before) {
      totalFixed++;
      modified = true;
      continue;
    }

    // Strategy 3: Remove entire side-effect-less import if it's the only thing
    // import { name } from "..."
    const singleImportRe = new RegExp(
      `^\\s*import\\s*\\{\\s*${escapeRegex(name)}\\s*\\}\\s*from\\s+['"][^'"]+['"];?\\s*$`,
      'gm'
    );
    const before2 = content;
    content = content.replace(singleImportRe, '');
    if (content !== before2) {
      totalFixed++;
      modified = true;
      continue;
    }

    // Strategy 4: For non-import locals (const/let/var), prefix with _
    // Only if it's a simple declaration, not a destructure
    const localDeclRe = new RegExp(
      `((?:const|let|var)\\s+)${escapeRegex(name)}(\\s*[=:])`,
      'g'
    );
    const before3 = content;
    content = content.replace(localDeclRe, `$1_${name}$2`);
    if (content !== before3) {
      totalFixed++;
      modified = true;
      continue;
    }
  }

  if (modified) {
    // Clean up empty lines left by removals (max 2 consecutive)
    content = content.replace(/\n{3,}/g, '\n\n');
    fs.writeFileSync(absFile, content, 'utf8');
    totalFiles++;
    console.log(`  FIXED: ${relFile} (${errs.length} issues)`);
  }
}

console.log(`\nDone: ${totalFixed} fixes in ${totalFiles} files.`);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
