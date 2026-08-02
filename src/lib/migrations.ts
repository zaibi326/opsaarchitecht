import { getPool } from "./db-postgres";

export async function runMigrations() {
  console.log("Database Migration: Checking and initializing tables...");
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");

    // Enable pgcrypto for gen_random_uuid() on older PG versions just in case, but ignore failure if unauthorized
    try {
      await client.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    } catch {
      // Ignored
    }

    // 1. Users Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role VARCHAR(50) DEFAULT 'User',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Organizations Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS organizations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        headcount INTEGER DEFAULT 0,
        departments INTEGER DEFAULT 0,
        analyst VARCHAR(255),
        assessed_on VARCHAR(255),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 3. User Organizations Junction Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_organizations (
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        role VARCHAR(50) DEFAULT 'Member',
        PRIMARY KEY (user_id, organization_id)
      )
    `);

    // 4. User Sessions Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(255) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL
      )
    `);

    // 5. Diagnostics Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS diagnostics (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        section_id VARCHAR(255) NOT NULL,
        captured TEXT[] NOT NULL DEFAULT '{}',
        status VARCHAR(50) NOT NULL DEFAULT 'open',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, section_id)
      )
    `);

    // 6. Workflow Nodes Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS workflow_nodes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        node_id VARCHAR(255) NOT NULL,
        label VARCHAR(255) NOT NULL,
        x REAL NOT NULL,
        y REAL NOT NULL,
        layer VARCHAR(255) NOT NULL,
        flag VARCHAR(255) DEFAULT 'none',
        description TEXT,
        UNIQUE(organization_id, node_id)
      )
    `);

    // 7. Workflow Edges Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS workflow_edges (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        edge_id VARCHAR(255) NOT NULL,
        source VARCHAR(255) NOT NULL,
        target VARCHAR(255) NOT NULL,
        UNIQUE(organization_id, edge_id)
      )
    `);

    // 8. Ownership RACI Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS ownership (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        step VARCHAR(255) NOT NULL,
        process_owner VARCHAR(255) DEFAULT '—',
        decision_owner VARCHAR(255) DEFAULT '—',
        data_owner VARCHAR(255) DEFAULT '—',
        kpi_owner VARCHAR(255) DEFAULT '—',
        ai_owner VARCHAR(255) DEFAULT '—',
        issue VARCHAR(255) DEFAULT 'no-owner',
        UNIQUE(organization_id, step)
      )
    `);

    // 9. Bottlenecks Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS bottlenecks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        bottleneck_id VARCHAR(255) NOT NULL,
        title VARCHAR(255) NOT NULL,
        category VARCHAR(255) NOT NULL,
        impact TEXT NOT NULL,
        priority VARCHAR(50) NOT NULL,
        root_cause TEXT NOT NULL,
        recommendation TEXT NOT NULL,
        resolved BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, bottleneck_id)
      )
    `);

    // 10. Remediation Completed Checklist Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS remediation_completed (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        item_name VARCHAR(255) NOT NULL,
        completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, item_name)
      )
    `);

    // 11. Bookings Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS bookings (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) NOT NULL,
        role VARCHAR(255),
        company VARCHAR(255) NOT NULL,
        context TEXT,
        requested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 12. Automations Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS automations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        trigger_type VARCHAR(100) NOT NULL,
        actions JSONB NOT NULL DEFAULT '[]',
        status VARCHAR(50) DEFAULT 'active',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 13. Automation Runs log Table
    await client.query(`
      CREATE TABLE IF NOT EXISTS automation_runs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        automation_id UUID REFERENCES automations(id) ON DELETE CASCADE,
        status VARCHAR(50) NOT NULL,
        payload JSONB NOT NULL DEFAULT '{}',
        result TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query("COMMIT");
    console.log("Database Migration: Schema initialized successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Database Migration Error: Failed to execute migration:", error);
    throw error;
  } finally {
    client.release();
  }
}
