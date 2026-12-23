package com.hubt.assistant.admin.research;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hubt.assistant.candidate.recommendation.service.PortableModelService;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;

class ResearchControllerTest {
    private ResearchController controller() throws Exception {
        ObjectMapper mapper=new ObjectMapper();
        MockEnvironment env=new MockEnvironment();
        return new ResearchController(mapper,env,new PortableModelService(mapper,env));
    }
    @Test void demoPredictsFromLearnedCoefficients() throws Exception {
        var c=controller();
        var response=c.predict(new ResearchController.DemoInput(
            new double[]{8.5,7.2,8,8.4,7.9},new double[]{28,18,17,37}));
        var data=(Map<?,?>)response.get("data");
        var rows=(List<?>)data.get("predictions");
        var first=(Map<?,?>)rows.get(0);
        assertEquals("SYNTHETIC_DEMO",data.get("datasetKind"));
        assertEquals("LINEAR_REGRESSION",data.get("modelName"));
        assertEquals(8,rows.size());
        assertEquals("DEMO_IT",first.get("majorCode"));
        assertEquals(81.76064349326448,((Number)first.get("score")).doubleValue(),1e-7);
    }
    @Test void demoRejectsInvalidDiscAndCannotActivateProduction() throws Exception {
        var c=controller();
        assertThrows(IllegalArgumentException.class,()->c.predict(new ResearchController.DemoInput(
            new double[]{8.5,7.2,8,8.4,7.9},new double[]{72,48,36,81})));
        var out=(Map<?,?>)c.summary().get("data");
        assertEquals("WEIGHTED_BASELINE",((Map<?,?>)out.get("production")).get("status"));
        assertNotNull(out.get("hubtFramework"));
    }
    @Test void hubtSimulateRanksAll26OfficialMajors() throws Exception {
        var c=controller();
        var response=c.simulateHubt(new ResearchController.HubtSimulateInput(
                new double[]{8.5, 7.2, 8.0, 8.4, 7.9},
                new double[]{25, 15, 20, 40},
                List.of("TECHNOLOGY", "DATA"),
                "100", "8M_TO_12M", "KV3", "NONE", "KHA", "TECH_ENGINEERING", "phát triển phần mềm"
        ));
        var data=(Map<?,?>)response.get("data");
        var rows=(List<?>)data.get("predictions");
        assertEquals("HUBT_5P_V5", data.get("framework"));
        assertEquals(26, rows.size());
        var first=(Map<?,?>)rows.get(0);
        assertEquals("7480201", first.get("majorCode"));
        assertEquals("SAFE", first.get("admissionStatus"));
    }
}
