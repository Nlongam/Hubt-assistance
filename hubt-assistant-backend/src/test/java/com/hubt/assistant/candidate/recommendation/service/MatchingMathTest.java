package com.hubt.assistant.candidate.recommendation.service;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class MatchingMathTest {
    @Test void normalizationAndScores(){
        double[] x=MatchingMath.normalize(new double[]{8.5,7.2,8,8.4,7.9},new double[]{30,20,15,35});
        assertEquals(.85,x[0],1e-10);
        assertEquals(.35,x[8],1e-10);
        assertEquals(100,MatchingMath.discScore(x,new double[]{.30,.20,.15,.35}),1e-10);
        assertEquals(85,MatchingMath.academicScore(x,new double[]{1,0,0,0,0}),1e-10);
        assertEquals(91,MatchingMath.combined(85,100),1e-10);
        assertEquals(3,MatchingMath.subjectIndex("","Vật lý"));
        assertEquals(4,MatchingMath.subjectIndex("CHEMISTRY",""));
    }
    @Test void rejectsInvalidData(){
        assertThrows(IllegalArgumentException.class,()->MatchingMath.normalize(new double[]{11,7,8,8,8},new double[]{25,25,25,25}));
        assertThrows(IllegalArgumentException.class,()->MatchingMath.normalize(new double[]{8,7,8,8,8},new double[]{72,48,36,81}));
        assertThrows(IllegalArgumentException.class,()->MatchingMath.academicScore(new double[9],new double[5]));
        assertThrows(IllegalArgumentException.class,()->MatchingMath.discScore(new double[9],new double[]{.1,.2,.3,.2}));
    }
    @Test void hubt5PRuleEngineEvaluatesCombinationsBudgetAndPriority(){
        // Below 22.5 receives full KV1 bonus (+0.75)
        assertEquals(0.75, HubtStudentRuleEngine.effectivePriorityBonus(20.0, "KV1", "NONE"), 1e-6);
        // Above 22.5 linearly tapers: (30 - 26.25) / 7.5 * 1.0 = 0.50
        assertEquals(0.50, HubtStudentRuleEngine.effectivePriorityBonus(26.25, "KV3", "UT2"), 1e-6);

        var ctx = new HubtStudentRuleEngine.StudentProfileContext(
                "KV2_NT", "NONE", "100", "AUTO", "UNDER_8M", "KHA", "TECH_ENGINEERING", "lập trình phần mềm AI"
        );
        var results = HubtStudentRuleEngine.simulateAllHubtMajors(
                new double[]{9.0, 6.8, 8.5, 8.6, 7.5},
                new double[]{25, 10, 20, 45},
                java.util.Map.of("TECHNOLOGY", 100),
                ctx
        );
        assertEquals(26, results.size());
        assertEquals("7480201", results.get(0).entry().code());
        assertEquals("A01", results.get(0).combo().bestCombination());
        assertEquals("SAFE", results.get(0).combo().admissionStatus());

        // Under 8M budget should warn about Medicine (~39.7M/semester)
        var medicine = results.stream().filter(r -> "7720101".equals(r.entry().code())).findFirst().orElseThrow();
        assertNotNull(medicine.practical().budgetWarning());
        assertTrue(medicine.practical().practicalScore() < 40.0);
    }
}
