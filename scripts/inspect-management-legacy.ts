import { createClient } from '@libsql/client'
import { databaseConfigFromEnv, inspectLegacyManagement } from './lib/management-migration'

const client = createClient(databaseConfigFromEnv())
try {
  console.log(JSON.stringify(await inspectLegacyManagement(client), null, 2))
} finally {
  client.close()
}
