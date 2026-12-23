package com.hubt.assistant.candidate.recommendation.service;
import com.hubt.assistant.publiccatalog.service.OfficialHubtCatalog.Entry;
import java.util.*;

public final class ReferenceMatching {
    private ReferenceMatching(){}
    public static final Map<String,String> INTEREST_NAMES=Map.of("TECHNOLOGY","Công nghệ","BUSINESS","Kinh doanh","COMMUNICATION","Giao tiếp","HEALTH","Sức khỏe","LANGUAGE","Ngoại ngữ","DATA","Dữ liệu","ARTS","Sáng tạo","LAW","Pháp luật","ENVIRONMENT","Môi trường");
    public static int level(String value){return switch(value){case "LOW"->25;case "MEDIUM"->50;case "HIGH"->75;case "VERY_HIGH"->100;default->0;};}
    // Explicit heuristic priors, not university admission subject weights or learned coefficients.
    public static double[] academic(Entry e){
        return switch(e.code()){
            case "7480201" -> new double[]{.35,.05,.25,.25,.10};
            case "7510406","7850101" -> new double[]{.30,.05,.10,.20,.35};
            case "7720101","7720201","7720301","7720501" -> new double[]{.25,.10,.15,.10,.40};
            case "7340201","7340301","7310101" -> new double[]{.45,.15,.25,.10,.05};
            case "7380107","7310205" -> new double[]{.15,.45,.30,.05,.05};
            case "7220201","7220202","7220204" -> new double[]{.10,.35,.45,.05,.05};
            case "7210403","7580108" -> new double[]{.20,.35,.25,.15,.05};
            case "7580101" -> new double[]{.35,.15,.15,.30,.05};
            default -> e.group().equals("Công nghệ & kỹ thuật")?new double[]{.35,.05,.15,.35,.10}:new double[]{.25,.25,.35,.10,.05};
        };
    }
    public static double[] disc(Entry e){
        return switch(e.code()){
            case "7340201","7340301","7310101","7480201","7510203","7510205","7510301","7580201" -> new double[]{.25,.10,.20,.45};
            case "7720101","7720201","7720301","7720501" -> new double[]{.15,.10,.40,.35};
            case "7340101","7340120","7810103" -> new double[]{.35,.35,.15,.15};
            case "7380107","7310205" -> new double[]{.30,.15,.20,.35};
            default -> switch(e.group()){
                case "Sáng tạo & thiết kế" -> new double[]{.20,.35,.15,.30};
                case "Ngôn ngữ & du lịch" -> new double[]{.15,.40,.30,.15};
                default -> new double[]{.25,.15,.25,.35};
            };
        };
    }
    public static double interest(Entry e,Map<String,Integer> interests){
        return e.interests().stream().mapToInt(k->interests.getOrDefault(k,0)).max().orElse(0);
    }
    public static double combined(double a,double d,Double i){
        return i==null?MatchingMath.combined(a,d):MatchingMath.clamp(.50*a+.30*d+.20*i);
    }
    public static String strongest(double[] x,double[] w){
        String[] names={"Toán","Ngữ văn","Ngoại ngữ","Vật lý","Hóa học"};
        List<Integer> indices=new ArrayList<>(List.of(0,1,2,3,4));
        indices.sort(Comparator.comparingDouble((Integer j)->x[j]*w[j]).reversed().thenComparingInt(j->j));
        return names[indices.get(0)]+" và "+names[indices.get(1)];
    }
}
