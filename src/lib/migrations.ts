import { query } from "./db-postgres";

export async function runMigrations() {
  console.log("Database Migration: Checking and initializing PostgreSQL tables...");
  try {
    // Enable pgcrypto for gen_random_uuid() on older PG versions just in case, but ignore failure if unauthorized
    try {
      await query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    } catch {
      // Ignored if built-in
    }

    // 1. Users Table
    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role VARCHAR(50) DEFAULT 'User',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Organizations Table
    await query(`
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
    await query(`
      CREATE TABLE IF NOT EXISTS user_organizations (
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        role VARCHAR(50) DEFAULT 'Member',
        PRIMARY KEY (user_id, organization_id)
      )
    `);

    // 4. User Sessions Table
    await query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(255) PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        expires_at TIMESTAMP WITH TIME ZONE NOT NULL
      )
    `);

    // 5. Diagnostics Table
    await query(`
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
    await query(`
      CREATE TABLE IF NOT EXISTS workflow_nodes (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        node_id VARCHAR(255) NOT NULL,
        label VARCHAR(255) NOT NULL,
        department VARCHAR(255) NOT NULL DEFAULT 'Sales',
        x REAL NOT NULL,
        y REAL NOT NULL,
        layer VARCHAR(255) NOT NULL,
        flag VARCHAR(255) DEFAULT 'none',
        description TEXT,
        UNIQUE(organization_id, node_id)
      )
    `);

    // Ensure department column exists on existing deployments
    await query(`
      ALTER TABLE workflow_nodes ADD COLUMN IF NOT EXISTS department VARCHAR(255) DEFAULT 'Sales'
    `);

    // 7. Workflow Edges Table
    await query(`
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
    await query(`
      CREATE TABLE IF NOT EXISTS ownership (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        step VARCHAR(255) NOT NULL,
        process_owner VARCHAR(255) DEFAULT '—',
        decision_owner VARCHAR(255) DEFAULT '—',
        responsible VARCHAR(255) DEFAULT '—',
        accountable VARCHAR(255) DEFAULT '—',
        consulted VARCHAR(255) DEFAULT '—',
        informed VARCHAR(255) DEFAULT '—',
        data_owner VARCHAR(255) DEFAULT '—',
        kpi_owner VARCHAR(255) DEFAULT '—',
        ai_owner VARCHAR(255) DEFAULT '—',
        issue VARCHAR(255) DEFAULT 'no-owner',
        UNIQUE(organization_id, step)
      )
    `);

    // Ensure columns exist if table was already created
    try {
      await query("ALTER TABLE ownership ADD COLUMN IF NOT EXISTS responsible VARCHAR(255) DEFAULT '—'");
      await query("ALTER TABLE ownership ADD COLUMN IF NOT EXISTS accountable VARCHAR(255) DEFAULT '—'");
      await query("ALTER TABLE ownership ADD COLUMN IF NOT EXISTS consulted VARCHAR(255) DEFAULT '—'");
      await query("ALTER TABLE ownership ADD COLUMN IF NOT EXISTS informed VARCHAR(255) DEFAULT '—'");
    } catch {
      // Ignored if unsupported or already present
    }

    // 9. Bottlenecks Table
    await query(`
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
    await query(`
      CREATE TABLE IF NOT EXISTS remediation_completed (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        item_name VARCHAR(255) NOT NULL,
        completed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, item_name)
      )
    `);

    // 11. Bookings Table
    await query(`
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
    await query(`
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
    await query(`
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

    // 14. Hospitality Decision Intelligence Scenarios Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_scenarios (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        case_id VARCHAR(255) NOT NULL,
        title VARCHAR(255) NOT NULL,
        parameters JSONB NOT NULL DEFAULT '{}',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, case_id)
      )
    `);

    // 15. Hospitality Decision Traces Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_traces (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        case_id VARCHAR(255) NOT NULL,
        decision_status VARCHAR(50) NOT NULL,
        confidence_score INTEGER NOT NULL,
        steps JSONB NOT NULL DEFAULT '[]',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 16. Hospitality Operational Fingerprints Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_fingerprints (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        hotel_name VARCHAR(255) NOT NULL,
        metrics JSONB NOT NULL DEFAULT '{}',
        recurring_failure_modes JSONB NOT NULL DEFAULT '[]',
        learned_rules JSONB NOT NULL DEFAULT '[]',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id)
      )
    `);

    // 17. Hospitality Feedback & Outcomes Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_feedback (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        case_id VARCHAR(255) NOT NULL,
        decision_status VARCHAR(50) NOT NULL,
        intervention TEXT NOT NULL,
        actual_outcome TEXT NOT NULL,
        financial_variance NUMERIC DEFAULT 0,
        learning_note TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 18. Hospitality Ingested Real Operational Data Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_operational_data (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        dataset_type VARCHAR(100) NOT NULL,
        format VARCHAR(50) NOT NULL,
        payload JSONB NOT NULL DEFAULT '{}',
        record_count INTEGER DEFAULT 0,
        imported_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 19. Hospitality Real Dynamic Decisions Audit Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_real_decisions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        domain VARCHAR(100) NOT NULL,
        decision_status VARCHAR(50) NOT NULL,
        confidence_score INTEGER NOT NULL,
        data_quality JSONB NOT NULL DEFAULT '{}',
        financial_exposure JSONB NOT NULL DEFAULT '{}',
        input_payload JSONB NOT NULL DEFAULT '{}',
        output_payload JSONB NOT NULL DEFAULT '{}',
        evaluated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 19b. Hospitality Alert Fatigue Clusters Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_alert_clusters (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        cluster_id VARCHAR(255) NOT NULL,
        property_id VARCHAR(100) NOT NULL,
        department VARCHAR(100) NOT NULL,
        operational_zone VARCHAR(100) NOT NULL,
        process VARCHAR(100) NOT NULL,
        state VARCHAR(50) NOT NULL,
        signal_count INTEGER NOT NULL DEFAULT 1,
        accumulated_severity NUMERIC NOT NULL DEFAULT 0,
        compounded_risk NUMERIC NOT NULL DEFAULT 0,
        payload JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, cluster_id)
      )
    `);

    // 19c. Hospitality Override Latency Tracking Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_override_tracking (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        decision_id VARCHAR(255) NOT NULL,
        current_owner VARCHAR(255) NOT NULL,
        operational_zone VARCHAR(100) NOT NULL,
        severity VARCHAR(50) NOT NULL,
        urgency_score NUMERIC NOT NULL DEFAULT 0,
        elapsed_minutes NUMERIC NOT NULL DEFAULT 0,
        is_sla_expired BOOLEAN DEFAULT FALSE,
        escalation_history JSONB NOT NULL DEFAULT '[]',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, decision_id)
      )
    `);

    // 19d. Hospitality Conflict Deadlocks Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_conflict_deadlocks (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        conflict_id VARCHAR(255) NOT NULL,
        entity VARCHAR(255) NOT NULL,
        state VARCHAR(50) NOT NULL,
        resolution_authority VARCHAR(100) NOT NULL,
        safety_hard_stop BOOLEAN DEFAULT FALSE,
        financial_exposure NUMERIC NOT NULL DEFAULT 0,
        payload JSONB NOT NULL DEFAULT '{}',
        resolved_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, conflict_id)
      )
    `);

    // 19e. Hospitality Organizational Governance Configs Table
    await query(`
      CREATE TABLE IF NOT EXISTS hospitality_governance_configs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        property_id VARCHAR(100) NOT NULL,
        config_type VARCHAR(100) NOT NULL,
        config_payload JSONB NOT NULL DEFAULT '{}',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(organization_id, property_id, config_type)
      )
    `);

    // 20. Operational Interventions Table
    await query(`
      CREATE TABLE IF NOT EXISTS operational_interventions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        domain VARCHAR(100) NOT NULL DEFAULT 'Enterprise',
        process VARCHAR(255) NOT NULL,
        problem TEXT NOT NULL,
        process_owner VARCHAR(255) DEFAULT '—',
        decision_owner VARCHAR(255) DEFAULT '—',
        decision_authority VARCHAR(255) DEFAULT '—',
        baseline_period VARCHAR(100),
        baseline_value NUMERIC,
        baseline_unit VARCHAR(50),
        intervention_date VARCHAR(50),
        action_description TEXT NOT NULL,
        target_outcome TEXT NOT NULL,
        target_value NUMERIC,
        current_value NUMERIC,
        previous_value NUMERIC,
        leading_indicators JSONB NOT NULL DEFAULT '[]',
        lagging_indicators JSONB NOT NULL DEFAULT '[]',
        operational_signals JSONB NOT NULL DEFAULT '[]',
        expected_improvement TEXT,
        risk_consequence TEXT,
        evidence_sources TEXT[] DEFAULT '{}',
        measurement_period VARCHAR(100),
        status VARCHAR(50) NOT NULL DEFAULT 'PLANNED',
        sustainability_status JSONB NOT NULL DEFAULT '{}',
        estimated_friction_annual NUMERIC DEFAULT 0,
        observed_friction_reduction NUMERIC DEFAULT 0,
        validation_verdict VARCHAR(50) DEFAULT 'Not Yet Measured',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 21. Operational Evidence Table
    await query(`
      CREATE TABLE IF NOT EXISTS operational_evidence (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        intervention_id VARCHAR(255),
        evidence_id VARCHAR(100) NOT NULL,
        process VARCHAR(255) NOT NULL,
        problem TEXT NOT NULL,
        owner VARCHAR(255) DEFAULT '—',
        decision_owner VARCHAR(255) DEFAULT '—',
        authority VARCHAR(255) DEFAULT '—',
        baseline TEXT,
        intervention TEXT,
        measurement TEXT,
        outcome TEXT,
        evidence_source TEXT,
        measurement_period VARCHAR(100),
        before_value NUMERIC,
        after_value NUMERIC,
        target_value NUMERIC,
        unit VARCHAR(50),
        confidence VARCHAR(50) NOT NULL DEFAULT 'INSUFFICIENT',
        confidence_rationale TEXT,
        validation_status VARCHAR(50) NOT NULL DEFAULT 'NOT STARTED',
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 22. Operational Decision Audits Table
    await query(`
      CREATE TABLE IF NOT EXISTS operational_decision_audits (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        intervention_id VARCHAR(255),
        workflow_name VARCHAR(255) NOT NULL,
        decision_made BOOLEAN DEFAULT FALSE,
        made_within_expected_time BOOLEAN DEFAULT FALSE,
        correct_authority_involved BOOLEAN DEFAULT FALSE,
        required_info_available BOOLEAN DEFAULT FALSE,
        exception_encountered BOOLEAN DEFAULT FALSE,
        what_happened_after TEXT,
        expected_outcome_occurred BOOLEAN DEFAULT FALSE,
        audit_notes TEXT,
        audited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 23. First-Class Decision Ledger Table (26 Canonical Fields)
    await query(`
      CREATE TABLE IF NOT EXISTS decision_ledger (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        decision_id VARCHAR(255) NOT NULL UNIQUE,
        organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        decision TEXT NOT NULL,
        process_context VARCHAR(255) NOT NULL,
        decision_owner VARCHAR(255) NOT NULL,
        process_owner VARCHAR(255) NOT NULL,
        decision_authority VARCHAR(255) NOT NULL,
        authority_level_boundary TEXT NOT NULL,
        evidence_available JSONB DEFAULT '[]'::jsonb,
        evidence_source TEXT NOT NULL,
        conditions_required JSONB DEFAULT '[]'::jsonb,
        conditions_satisfied JSONB DEFAULT '[]'::jsonb,
        policy_governance_rule TEXT NOT NULL,
        risk_at_decision_time TEXT NOT NULL,
        financial_exposure_at_decision_time NUMERIC DEFAULT 0,
        authorized_action TEXT NOT NULL,
        actual_action_taken TEXT NOT NULL,
        intervention_window VARCHAR(255) NOT NULL,
        outcome TEXT DEFAULT '',
        evidence_of_outcome TEXT DEFAULT '',
        validation_status VARCHAR(50) DEFAULT 'ESTIMATED',
        confidence VARCHAR(20) DEFAULT 'HIGH',
        exception_override BOOLEAN DEFAULT FALSE,
        override_reason TEXT,
        organizational_learning TEXT DEFAULT '',
        follow_up_reassessment VARCHAR(255) DEFAULT '',
        domain VARCHAR(50) DEFAULT 'Enterprise',
        is_demo_data BOOLEAN DEFAULT FALSE,
        historical_snapshot JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("Database Migration: PostgreSQL schema initialized successfully.");
  } catch (error: any) {
    console.error("Database Migration Error: Failed to execute migration:", error.message);
    throw error;
  }
}
