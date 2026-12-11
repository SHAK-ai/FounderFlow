import nextEnv from "@next/env"; import { migrate } from "drizzle-orm/neon-http/migrator"; import { getDb } from "../src/lib/db";
nextEnv.loadEnvConfig(process.cwd());
async function main(){await migrate(getDb(),{migrationsFolder:"./drizzle"});console.log("Migrations applied.");}main().catch(e=>{console.error(e instanceof Error?e.message:"Migration failed");process.exit(1)});
