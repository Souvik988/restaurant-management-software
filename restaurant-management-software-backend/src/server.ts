import { buildApp } from './app.js'
import { config } from './config.js'
import { createDb } from './db/index.js'
import { migrate } from './db/migrate.js'

const db = await createDb()
await migrate(db)
const app = await buildApp(db)

const stop = async (sig: string) => { app.log.info(`${sig} received, shutting down`); await app.close(); await db.close(); process.exit(0) }
process.on('SIGINT', () => stop('SIGINT')); process.on('SIGTERM', () => stop('SIGTERM'))

await app.listen({ port: config.PORT, host: config.HOST })
app.log.info(`API ready on http://${config.HOST}:${config.PORT}  (${config.DATABASE_URL ? 'Postgres' : 'embedded Postgres'}, maps ${config.OLA_MAPS_API_KEY ? 'on' : 'off'})`)
