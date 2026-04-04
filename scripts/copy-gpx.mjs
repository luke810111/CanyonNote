const fs = require('fs');
const path = require('path');

const downloads = 'C:\\Users\\LKK\\Downloads';
const targetDir = 'C:\\projects\\SCOUT\\public\\gpx';

const files = [
  '2025-11-08_09-11-29八邊溪.gpx',
  '2026-01-31_08-54-41坪賴.gpx',
  '2025-10-18_泰崗溪.gpx'
];

const nameMap = {
  '2025-11-08_09-11-29八邊溪.gpx': '八邊溪.gpx',
  '2026-01-31_08-54-41坪賴.gpx': '坪賴.gpx',
  '2025-10-18_泰崗溪.gpx': '泰崗溪.gpx'
};

files.forEach(file => {
  const src = path.join(downloads, file);
  const dst = path.join(targetDir, nameMap[file]);
  
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dst);
    console.log(`Copied: ${file} -> ${nameMap[file]}`);
  } else {
    console.log(`NOT FOUND: ${file}`);
  }
});
