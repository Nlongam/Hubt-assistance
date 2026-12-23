package com.hubt.assistant.candidate.portal.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures HUBT standard admission profile columns exist without altering existing rows.
 */
@Component
@Order(10)
public class HubtProfileSchemaInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(HubtProfileSchemaInitializer.class);
    private final JdbcTemplate jdbc;

    public HubtProfileSchemaInitializer(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS priority_area VARCHAR(20)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS priority_object VARCHAR(20)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS preferred_admission_method VARCHAR(20)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS preferred_combination VARCHAR(20)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS tuition_budget_tier VARCHAR(30)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS academic_conduct_rank VARCHAR(30)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS hubt_orientation VARCHAR(50)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS parent_name VARCHAR(255)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS parent_phone VARCHAR(30)");
            jdbc.execute("ALTER TABLE hubt.candidate_profiles ADD COLUMN IF NOT EXISTS admission_checklist_json JSONB NOT NULL DEFAULT '{}'::jsonb");
            jdbc.execute("ALTER TABLE hubt.parent_profiles ADD COLUMN IF NOT EXISTS relationship VARCHAR(20)");
            jdbc.execute("""
                    INSERT INTO hubt.roles (code, name, description, priority, scope, system_role, active)
                    VALUES ('PARENT', 'Phụ huynh', 'Đồng hành cùng thí sinh', 10, CAST('SELF' AS hubt.role_scope), TRUE, TRUE)
                    ON CONFLICT (code) DO UPDATE SET active = TRUE
                    """);
            log.info("HUBT standard admission profile schema verified.");
        } catch (Exception ex) {
            log.warn("Could not verify HUBT standard profile columns: {}", ex.getMessage());
        }
    }
}
