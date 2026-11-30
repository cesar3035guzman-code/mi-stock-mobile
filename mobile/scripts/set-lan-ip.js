// Escribe en mobile/.env la URL del backend de prueba usando la IP LAN actual de la PC.
// Uso: npm run env:lan   (opcional: npm run env:lan -- 4000  para otro puerto)
const fs = require('fs');
const os = require('os');
const path = require('path');

const port = process.argv[2] || '3000';
const ips = Object.values(os.networkInterfaces())
  .flat()
  .filter((i) => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'))
  .map((i) => i.address);

if (ips.length === 0) {
  console.error('No se encontró una IP de red local. ¿Estás conectado al Wi-Fi?');
  process.exit(1);
}

const url = `http://${ips[0]}:${port}/api/v1`;
const envPath = path.join(__dirname, '..', '.env');
let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
const line = `EXPO_PUBLIC_API_BASE_URL=${url}`;

content = /^EXPO_PUBLIC_API_BASE_URL=.*$/m.test(content)
  ? content.replace(/^EXPO_PUBLIC_API_BASE_URL=.*$/m, line)
  : `${content}${content && !content.endsWith('\n') ? '\n' : ''}${line}\n`;

fs.writeFileSync(envPath, content);
console.log(`.env actualizado: ${line}`);
if (ips.length > 1) console.log(`Otras IPs detectadas: ${ips.slice(1).join(', ')}`);
