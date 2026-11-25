const fs = require('fs');
const text = fs.readFileSync('FULL_MASTER_PROMPT.md', 'utf8');

function getSection(title, nextTitle) {
<<<<<<< HEAD
    const start = text.indexOf(title);
    if (start === -1) return '';
    const end = nextTitle ? text.indexOf(nextTitle, start) : text.length;
    return text.substring(start, end !== -1 ? end : text.length);
}

console.log('--- PHASE 6 ---');
console.log(getSection('# PHASE 6', '# PHASE 7').slice(0, 2000));
console.log('--- PHASE 7 ---');
console.log(getSection('# PHASE 7', '# PHASE 8').slice(0, 2000));
console.log('--- PHASE 8 ---');
console.log(getSection('# PHASE 8', '# PHASE 9').slice(0, 2500));


=======
  const start = text.indexOf(title);
  if (start === -1) return '';
  const end = nextTitle ? text.indexOf(nextTitle, start) : text.length;
  return text.substring(start, end !== -1 ? end : text.length);
}

console.log('--- PHASE 1 ---');
console.log(getSection('# PHASE 1', '# PHASE 2').slice(0, 1500));
console.log('--- PHASE 2 ---');
console.log(getSection('# PHASE 2', '# PHASE 3').slice(0, 2000));
console.log('--- PHASE 3 ---');
console.log(getSection('# PHASE 3', '# PHASE 4').slice(0, 2500));
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
