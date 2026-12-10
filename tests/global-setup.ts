import { migrate } from '../scripts/migrate.mjs'

// Rebuild the test database from the migrations before the run.
export default async function setup() {
  await migrate({
    connectionString: process.env.TEST_DATABASE_URL!,
    reset: true,
    quiet: true,
  })
}
