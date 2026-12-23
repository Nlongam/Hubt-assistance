package com.hubt.assistant.candidate.recommendation.service;

import java.text.Normalizer;
import java.util.Locale;

/** Pure math shared by production scorer and repeatable unit checks. */
public final class MatchingMath {
    private MatchingMath() {}
    public static final String[] FEATURES = {"math","literature","english","physics","chemistry","d","i","s","c"};

    public static double clamp(double score) { return Math.max(0, Math.min(100, score)); }
    public static double[] normalize(double[] marks, double[] disc) {
        if (marks.length != 5 || disc.length != 4) throw new IllegalArgumentException("Cần đúng 5 điểm và 4 chỉ số DISC.");
        double total = 0;
        for(double d:disc) { if(!Double.isFinite(d)||d<0||d>100) throw new IllegalArgumentException("DISC không hợp lệ."); total+=d; }
        if(total<=0 || Math.abs(total-100)>0.05) throw new IllegalArgumentException("DISC phải là tỷ trọng có tổng xấp xỉ 100.");
        double[] x = new double[9];
        for(int j=0;j<5;j++) {
            if(!Double.isFinite(marks[j])||marks[j]<0||marks[j]>10) throw new IllegalArgumentException("Điểm học tập phải trong khoảng 0–10.");
            x[j]=marks[j]/10;
        }
        for(int j=0;j<4;j++) x[j+5]=disc[j]/total;
        return x;
    }
    public static double discScore(double[] x,double[] weights) {
        if(weights.length!=4 || Math.abs(sum(weights)-1)>0.0001) throw new IllegalArgumentException("Trọng số DISC phải có tổng bằng 1.");
        double distance=0;
        for(int j=0;j<4;j++) distance+=Math.abs(x[5+j]-weights[j]);
        return clamp(100*(1-distance/2));
    }
    public static double academicScore(double[] x,double[] weights) {
        if(weights.length!=5 || sum(weights)<=0) throw new IllegalArgumentException("Cần trọng số học lực hợp lệ.");
        double score=0;
        for(int j=0;j<5;j++) score+=x[j]*weights[j];
        return clamp(100*score/sum(weights));
    }
    private static double sum(double[] w){
        double s=0;
        for(double v:w){if(!Double.isFinite(v)||v<0||v>1) throw new IllegalArgumentException("Trọng số phải trong khoảng 0–1.");s+=v;}
        return s;
    }
    public static double combined(double academic,double disc) { return clamp(.6*academic+.4*disc); }
    public static int subjectIndex(String code,String name){
        for(String raw:new String[]{code,name}){
            String k=Normalizer.normalize(raw==null?"":raw,Normalizer.Form.NFD).replaceAll("\\p{M}","").toLowerCase(Locale.ROOT).replace('đ','d').replaceAll("[^a-z0-9]","");
            int i=switch(k){
                case "math","mathematics","toan","toanhoc","ma","m" -> 0;
                case "literature","liter","van","nguvan","vietnamese","lit","nv" -> 1;
                case "english","eng","tienganh","anh","en","ta" -> 2;
                case "physics","phys","vatly","ly","vatli","li","phy","vl" -> 3;
                case "chemistry","chem","hoa","hoahoc","chemical","ch","hh" -> 4;
                default -> -1;
            };
            if(i>=0)return i;
        }
        return -1;
    }
}
