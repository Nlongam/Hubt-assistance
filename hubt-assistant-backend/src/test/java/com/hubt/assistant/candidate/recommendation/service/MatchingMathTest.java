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
}
