// Creates the next numbered migration file.  Usage:  npm run migration:new add_donor_phone
const fs = require('fs');
const path = require('path');
const name = (process.argv[2] || '').replace(/[^a-z0-9_]/gi, '_').toLowerCase();
if (!name) { console.error('Give it a name: npm run migration:new add_donor_phone'); process.exit(1); }
const dir = path.join(__dirname, '..', 'migrations');
const next = fs.readdirSync(dir).filter((f) => /^\d+_/.test(f)).map((f) => parseInt(f, 10)).reduce((a, b) => Math.max(a, b), 0) + 1;
const file = path.join(dir, `${String(next).padStart(3, '0')}_${name}.sql`);
fs.writeFileSync(file, `-- ${name}\n-- Write the SQL change here, e.g.\n-- ALTER TABLE donations ADD COLUMN donor_phone TEXT;\n`);
console.log('Created', path.relative(process.cwd(), file));
