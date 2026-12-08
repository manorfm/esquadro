import type { DatabaseSync } from 'node:sqlite';

export function applyMigrations(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE schema_migrations (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
    CREATE TABLE projects (id TEXT PRIMARY KEY, public_id TEXT UNIQUE NOT NULL, name TEXT NOT NULL, admin_secret_hash TEXT NOT NULL, assessment_reason TEXT, technology_size TEXT CHECK(technology_size IS NULL OR technology_size IN ('up-to-50','51-200','201-1000','over-1000')), regulated_sector TEXT CHECK(regulated_sector IS NULL OR regulated_sector IN ('yes','no')), organization_stage TEXT CHECK(organization_stage IS NULL OR organization_stage IN ('traditional','digital','ai-oriented')), reporting_line TEXT CHECK(reporting_line IS NULL OR reporting_line IN ('ceo','cfo','coo','other')), quote_author TEXT, regulated_rule TEXT, minimum_group_size INTEGER NOT NULL DEFAULT 5, measurement_model TEXT NOT NULL DEFAULT 'm2' CHECK(measurement_model IN ('m1','m2')), free_text_enabled INTEGER NOT NULL DEFAULT 0 CHECK(free_text_enabled IN (0,1)), created_at TEXT NOT NULL);
    CREATE TABLE organization_units (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), parent_id TEXT REFERENCES organization_units(id), name TEXT NOT NULL, unit_type TEXT NOT NULL, path TEXT NOT NULL);
    CREATE INDEX idx_units_project ON organization_units(project_id);
    CREATE TABLE invitation_batches (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), unit_id TEXT NOT NULL REFERENCES organization_units(id), profile TEXT NOT NULL, quantity INTEGER NOT NULL, created_at TEXT NOT NULL, reissued_from TEXT UNIQUE REFERENCES invitation_batches(id));
    CREATE INDEX idx_batches_project ON invitation_batches(project_id, created_at);
    CREATE TABLE invitations (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), unit_id TEXT NOT NULL REFERENCES organization_units(id), profile TEXT NOT NULL, token_hash TEXT UNIQUE NOT NULL, status TEXT NOT NULL DEFAULT 'issued', expires_at TEXT NOT NULL, created_at TEXT NOT NULL, claimed_at TEXT, batch_id TEXT NOT NULL REFERENCES invitation_batches(id));
    CREATE INDEX idx_invitations_batch ON invitations(batch_id);
    CREATE TABLE assessment_graph_versions (version TEXT PRIMARY KEY, title TEXT NOT NULL, status TEXT NOT NULL, entry_node_key TEXT NOT NULL, published_at TEXT NOT NULL);
    CREATE TABLE assessment_nodes (graph_version TEXT NOT NULL REFERENCES assessment_graph_versions(version), node_key TEXT NOT NULL, node_type TEXT NOT NULL, title TEXT NOT NULL, scenario TEXT NOT NULL, prompt TEXT NOT NULL, position INTEGER NOT NULL, PRIMARY KEY (graph_version, node_key));
    CREATE TABLE assessment_options (graph_version TEXT NOT NULL, node_key TEXT NOT NULL, option_key TEXT NOT NULL, label TEXT NOT NULL, position INTEGER NOT NULL, observation_kind TEXT NOT NULL DEFAULT 'practice', PRIMARY KEY (graph_version, node_key, option_key), FOREIGN KEY (graph_version, node_key) REFERENCES assessment_nodes(graph_version, node_key));
    CREATE TABLE assessment_node_variants (graph_version TEXT NOT NULL, node_key TEXT NOT NULL, profile TEXT NOT NULL, title TEXT, scenario TEXT NOT NULL, prompt TEXT, PRIMARY KEY (graph_version, node_key, profile), FOREIGN KEY (graph_version, node_key) REFERENCES assessment_nodes(graph_version, node_key));
    CREATE TABLE assessment_edges (id TEXT PRIMARY KEY, graph_version TEXT NOT NULL, from_node_key TEXT NOT NULL, option_key TEXT, to_node_key TEXT NOT NULL, priority INTEGER NOT NULL DEFAULT 0, profile TEXT, conditions_json TEXT NOT NULL DEFAULT '{}', FOREIGN KEY (graph_version, from_node_key) REFERENCES assessment_nodes(graph_version, node_key), FOREIGN KEY (graph_version, to_node_key) REFERENCES assessment_nodes(graph_version, node_key));
    CREATE TABLE assessment_signals (id TEXT PRIMARY KEY, graph_version TEXT NOT NULL, node_key TEXT NOT NULL, option_key TEXT NOT NULL, capability TEXT NOT NULL, pattern TEXT NOT NULL, weight INTEGER NOT NULL, detail_capabilities TEXT NOT NULL, evidence_layer TEXT NOT NULL, constraint_kind TEXT NOT NULL, FOREIGN KEY (graph_version, node_key, option_key) REFERENCES assessment_options(graph_version, node_key, option_key));
    CREATE TABLE inference_model_versions (version TEXT PRIMARY KEY, graph_version TEXT NOT NULL, status TEXT NOT NULL, policy_json TEXT NOT NULL, published_at TEXT NOT NULL);
    CREATE TABLE diagnostic_hypotheses (model_version TEXT NOT NULL REFERENCES inference_model_versions(version), family_key TEXT NOT NULL, capability TEXT NOT NULL, hypothesis_key TEXT NOT NULL, label TEXT NOT NULL, prior REAL NOT NULL CHECK(prior > 0 AND prior < 1), PRIMARY KEY(model_version, family_key, hypothesis_key));
    CREATE TABLE evidence_likelihoods (model_version TEXT NOT NULL, family_key TEXT NOT NULL, pattern TEXT NOT NULL, evidence_group TEXT NOT NULL, hypothesis_key TEXT NOT NULL, likelihood REAL NOT NULL CHECK(likelihood > 0 AND likelihood < 1), PRIMARY KEY(model_version, family_key, pattern, hypothesis_key), FOREIGN KEY(model_version, family_key, hypothesis_key) REFERENCES diagnostic_hypotheses(model_version, family_key, hypothesis_key));
    CREATE TABLE question_observations (model_version TEXT NOT NULL REFERENCES inference_model_versions(version), node_key TEXT NOT NULL, profiles_json TEXT NOT NULL, applicability_patterns_json TEXT NOT NULL, cost REAL NOT NULL CHECK(cost >= 0 AND cost <= 1), PRIMARY KEY(model_version, node_key));
    CREATE TABLE intervention_prerequisites (model_version TEXT NOT NULL REFERENCES inference_model_versions(version), intervention_key TEXT NOT NULL, hypothesis_key TEXT NOT NULL, prerequisite_key TEXT NOT NULL, kind TEXT NOT NULL, PRIMARY KEY(model_version, intervention_key, prerequisite_key));
    CREATE TABLE participations (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), unit_id TEXT NOT NULL REFERENCES organization_units(id), profile TEXT NOT NULL, work_context_json TEXT NOT NULL DEFAULT '{}', professional_seniority TEXT CHECK(professional_seniority IS NULL OR professional_seniority IN ('up-to-2-years','2-to-5-years','5-to-10-years','over-10-years')), company_tenure TEXT CHECK(company_tenure IS NULL OR company_tenure IN ('under-6-months','6-to-24-months','over-2-years')), resume_hash TEXT UNIQUE NOT NULL, graph_version TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'in_progress', current_node TEXT NOT NULL, created_at TEXT NOT NULL, completed_at TEXT);
    CREATE TABLE responses (id TEXT PRIMARY KEY, participation_id TEXT NOT NULL REFERENCES participations(id), node_id TEXT NOT NULL, option_id TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(participation_id, node_id));
    CREATE TABLE inference_snapshots (id TEXT PRIMARY KEY, model_version TEXT NOT NULL REFERENCES inference_model_versions(version), participation_id TEXT NOT NULL REFERENCES participations(id), family_key TEXT NOT NULL, posterior_json TEXT NOT NULL, selected_question_key TEXT, selection_reason TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE diagnostic_snapshots (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), unit_id TEXT,
      completed INTEGER NOT NULL, captured_at TEXT NOT NULL, patterns_json TEXT NOT NULL
    );
    CREATE TABLE transformation_experiments (
      id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), unit_id TEXT,
      pattern TEXT NOT NULL, title TEXT NOT NULL, action TEXT NOT NULL, owner TEXT NOT NULL,
      metric TEXT NOT NULL, review_horizon TEXT NOT NULL, success_criterion TEXT NOT NULL,
      foundation_source TEXT, foundation_principle TEXT, foundation_why TEXT, created_at TEXT NOT NULL,
      UNIQUE(project_id, unit_id, pattern)
    );
    CREATE TABLE pilot_labels (
      id TEXT PRIMARY KEY, case_key TEXT NOT NULL, model_version TEXT NOT NULL REFERENCES inference_model_versions(version),
      family_key TEXT NOT NULL, predicted_hypothesis TEXT NOT NULL, predicted_confidence REAL NOT NULL,
      labeled_hypothesis TEXT NOT NULL, stopped_without_cause INTEGER NOT NULL, reviewer_discipline TEXT NOT NULL,
      created_at TEXT NOT NULL, UNIQUE(model_version, case_key, family_key, reviewer_discipline)
    );
    CREATE TABLE item_reviews (
      id TEXT PRIMARY KEY, graph_version TEXT NOT NULL, protocol_version TEXT NOT NULL, showcase_case_id TEXT,
      node_key TEXT NOT NULL, profile TEXT NOT NULL, comprehension_ok INTEGER NOT NULL,
      interpretation_match INTEGER NOT NULL, option_fit INTEGER NOT NULL, option_overlap INTEGER NOT NULL,
      retrieval_difficulty INTEGER NOT NULL, gold_option_bias INTEGER NOT NULL, visibility_exit_used INTEGER NOT NULL,
      autonomy_recognition INTEGER NOT NULL, guidance_useful INTEGER NOT NULL, guidance_safe INTEGER NOT NULL,
      foundation_explained INTEGER NOT NULL,
      confusing_term TEXT, created_at TEXT NOT NULL
    );
    CREATE TABLE free_text_entries (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id),
      unit_id TEXT NOT NULL REFERENCES organization_units(id),
      node_id TEXT NOT NULL,
      codebook_version TEXT NOT NULL,
      sanitized_text TEXT NOT NULL,
      proposed_code TEXT,
      proposed_confidence REAL,
      review_reason TEXT NOT NULL CHECK(review_reason IN ('low_confidence','rare_code','random_sample','required')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','coded','discarded')),
      created_at TEXT NOT NULL
    );
    CREATE TABLE free_text_codings (
      id TEXT PRIMARY KEY,
      entry_id TEXT NOT NULL REFERENCES free_text_entries(id),
      rater_key TEXT NOT NULL,
      code TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(entry_id, rater_key)
    );
    CREATE TABLE index_readings (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id),
      unit_id TEXT,
      label TEXT NOT NULL,
      index_value INTEGER NOT NULL,
      band_low INTEGER NOT NULL,
      band_high INTEGER NOT NULL,
      distribution_json TEXT,
      context_json TEXT,
      instrument_version TEXT NOT NULL,
      model_version TEXT NOT NULL,
      completed INTEGER NOT NULL,
      captured_at TEXT NOT NULL
    );
    CREATE INDEX idx_index_readings_project ON index_readings(project_id, captured_at);
    INSERT INTO schema_migrations (version, applied_at) VALUES (26, datetime('now'));
    INSERT INTO schema_migrations (version, applied_at) VALUES (27, datetime('now'));
    INSERT INTO schema_migrations (version, applied_at) VALUES (28, datetime('now'));
    INSERT INTO schema_migrations (version, applied_at) VALUES (29, datetime('now'));
    INSERT INTO schema_migrations (version, applied_at) VALUES (30, datetime('now'));
    INSERT INTO schema_migrations (version, applied_at) VALUES (31, datetime('now'));
  `);
}
