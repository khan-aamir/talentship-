import { loadEnvConfig } from '@next/env';
import { getAdminAuth } from '../src/lib/firebase/admin';

async function main() {
  loadEnvConfig(process.cwd());

  const targetEmail = (process.argv[2] || process.env.ADMIN_EMAIL || '').trim();
  if (!targetEmail) {
    console.error('Error: Provide an email argument or set ADMIN_EMAIL in .env.local');
    process.exit(1);
  }

  const auth = getAdminAuth();
  let user;

  try {
    user = await auth.getUserByEmail(targetEmail);
    console.log(`Found existing Firebase Auth user: ${user.email} (uid=${user.uid})`);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/user-not-found') {
      user = await auth.createUser({
        email: targetEmail,
        emailVerified: true,
      });
      console.log(`Provisioned Firebase Auth user: ${user.email} (uid=${user.uid})`);
    } else {
      throw err;
    }
  }

  const existingClaims = user.customClaims ?? {};
  await auth.setCustomUserClaims(user.uid, {
    ...existingClaims,
    admin: true,
  });

  const verified = await auth.getUser(user.uid);
  console.log(
    `Success! Custom claims for ${verified.email}:`,
    JSON.stringify(verified.customClaims)
  );
  process.exit(0);
}

main().catch((err) => {
  console.error('make-admin failed:', err);
  process.exit(1);
});
