import { Pool } from 'pg';

export const astroPool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'Astro_screen7&8', // మీ డేటాబేస్ పేరు
  password: 'Rajesh345@',   // ఇక్కడ మీ pgAdmin పాస్‌వర్డ్ ఇవ్వండి
  port: 5432,
});