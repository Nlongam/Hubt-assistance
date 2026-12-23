package com.hubt.assistant.publiccatalog.service;

import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.slf4j.LoggerFactory;
import java.util.UUID;

@Component
@ConditionalOnProperty(name="hubt.catalog.import-2026",havingValue="true",matchIfMissing=true)
public class OfficialCatalogImport implements ApplicationRunner {
    private final JdbcTemplate jdbc;
    public OfficialCatalogImport(JdbcTemplate jdbc){this.jdbc=jdbc;}
    @Override @Transactional
    public void run(ApplicationArguments args){
        var ids=jdbc.queryForList("SELECT id FROM hubt.universities WHERE upper(code)='HUBT'",UUID.class);
        var log=LoggerFactory.getLogger(OfficialCatalogImport.class);
        if(ids.size()!=1){log.warn("HUBT catalog import skipped: expected one university with code HUBT.");return;}
        UUID id=ids.get(0);
        int count=0;
        for(var e:OfficialHubtCatalog.entries()){
            count+=jdbc.update("""
                INSERT INTO hubt.majors(id,university_id,code,name,degree_level,duration_years,status,created_at,updated_at)
                SELECT ?,?,?,?,CAST('BACHELOR' AS hubt.degree_level),?,CAST('ACTIVE' AS hubt.generic_status),CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
                WHERE NOT EXISTS (SELECT 1 FROM hubt.majors WHERE university_id=? AND code=?)
                ON CONFLICT DO NOTHING
                """,UUID.randomUUID(),id,e.code(),e.name(),e.semesters()/2.0,id,e.code());
        }
        log.info("HUBT 2026 catalog: {} new majors added, existing records preserved.",count);
    }
}
