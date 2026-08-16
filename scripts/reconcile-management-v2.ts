import { createClient } from '@libsql/client'
import { databaseConfigFromEnv, reconcileManagementV2 } from './lib/management-migration'

const client = createClient(databaseConfigFromEnv())
try {
  const result = await reconcileManagementV2(client)
  console.log(JSON.stringify(result, null, 2))
  if (!result.passed) process.exitCode = 1
} finally {
  client.close()
}
