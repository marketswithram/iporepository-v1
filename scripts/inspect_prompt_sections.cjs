<<<<<<< HEAD


=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
const fs = require('fs');
const content = fs.readFileSync('FULL_MASTER_PROMPT.md', 'utf8');
const lines = content.split('\n');
console.log('Total lines:', lines.length);
lines.forEach((line, idx) => {
<<<<<<< HEAD
    if (line.startsWith('#')) {
        console.log(`L${idx + 1}: ${line}`);
    }
});


=======
  if (line.startsWith('#')) {
    console.log(`L${idx + 1}: ${line}`);
  }
});
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
