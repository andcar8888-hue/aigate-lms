import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

async function seed() {
  const adminEmail = process.env.ADMIN_SEED_EMAIL;
  const adminPassword = process.env.ADMIN_SEED_PASSWORD;
  const adminName = process.env.ADMIN_SEED_NAME ?? 'Admin';

  if (!adminEmail || !adminPassword) {
    console.log(
      'ADMIN_SEED_EMAIL / ADMIN_SEED_PASSWORD not set — skipping initial admin seed. ' +
        'Set them in .env to bootstrap the first admin account.',
    );
  } else {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await pool.query(
      `INSERT INTO users (email, password_hash, role, name)
       VALUES ($1, $2, 'admin', $3)
       ON CONFLICT (email) DO NOTHING`,
      [adminEmail.toLowerCase(), passwordHash, adminName],
    );
    console.log(`Seeded admin user: ${adminEmail} (skipped if it already existed)`);
  }

  await pool.query(
    `INSERT INTO pricing_packages
       (name, original_price_cents, discounted_price_cents, currency, badge_text, is_active, sort_order)
     SELECT 'All-in-One Package', 500000, 400000, 'LKR', 'Limited Time Offer', true, 0
     WHERE NOT EXISTS (SELECT 1 FROM pricing_packages WHERE name = 'All-in-One Package')`,
  );
  console.log('Seeded pricing package: All-in-One Package (skipped if it already existed)');

  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
