package com.hubt.assistant.candidate.recommendation.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import java.nio.file.*;
import java.util.*;

/** Reads JSON produced by the offline training script. No Python server or unsafe pickle loading. */
@Service
public class PortableModelService {
    private final JsonNode artifact;
    public PortableModelService(ObjectMapper mapper, Environment env) {
        String path=env.getProperty("HUBT_RECOMMENDER_MODEL_PATH","");
        if(path.isBlank()){artifact=null;return;}
        try {
            Path p=Path.of(path);
            if(Files.size(p)>100_000_000) throw new IllegalArgumentException("Model exceeds 100 MB");
            JsonNode root=mapper.readTree(p.toFile());
            if(root.path("schemaVersion").asInt()!=1 || !"REAL_LABELED".equals(root.path("datasetKind").asText()))
                throw new IllegalArgumentException("Chỉ cho phép model có nhãn thực, không nạp artifact mô phỏng vào website.");
            JsonNode features=root.path("featureOrder");
            if(features.size()!=MatchingMath.FEATURES.length)throw new IllegalArgumentException("Sai số đặc trưng");
            for(int i=0;i<features.size();i++)if(!MatchingMath.FEATURES[i].equals(features.get(i).asText()))throw new IllegalArgumentException("Sai thứ tự đặc trưng");
            if(!Set.of("LINEAR_REGRESSION","RANDOM_FOREST","GRADIENT_BOOSTING").contains(root.path("modelName").asText())
                    ||root.path("version").asText().isBlank()||!root.path("majors").isObject()||root.path("majors").isEmpty())
                throw new IllegalArgumentException("Artifact không hợp lệ");
            artifact=root;
        }catch(Exception e){throw new IllegalStateException("Không thể nạp model HUBT: "+e.getMessage(),e);}
    }
    public boolean ready(){return artifact!=null;}
    public boolean hasMajor(String code){return ready()&&artifact.path("majors").has(code);}
    public String name(){return ready()?artifact.path("modelName").asText():"THPT_DISC_WEIGHTED";}
    public String version(){return ready()?artifact.path("version").asText():"2.0";}
    public String status(){return ready()?"MODEL_LOADED":"WEIGHTED_BASELINE";}
    public double predict(String code,double[] features){
        if(!hasMajor(code))throw new IllegalArgumentException("Model thiếu ngành "+code);
        JsonNode m=artifact.path("majors").path(code);
        double score=switch(name()){
            case "LINEAR_REGRESSION" -> {
                JsonNode coefficients=m.path("coefficients");
                if(coefficients.size()!=features.length)throw new IllegalStateException("Sai kích thước hệ số");
                double o=number(m.path("intercept"));
                for(int i=0;i<features.length;i++)o+=number(coefficients.get(i))*features[i];
                yield o;
            }
            case "RANDOM_FOREST" -> {
                JsonNode trees=m.path("trees");
                if(trees.size()==0)throw new IllegalStateException("Model thiếu cây");
                double o=0;for(JsonNode tree:trees)o+=treePredict(tree,features);yield o/trees.size();
            }
            case "GRADIENT_BOOSTING" -> {
                double o=number(m.path("initial")), lr=number(m.path("learningRate"));
                for(JsonNode tree:m.path("trees"))o+=lr*treePredict(tree,features);yield o;
            }
            default -> throw new IllegalStateException("Loại mô hình không được hỗ trợ");
        };
        if(!Double.isFinite(score))throw new IllegalStateException("Model trả điểm không hữu hạn");
        return MatchingMath.clamp(score);
    }
    private double treePredict(JsonNode tree,double[] x){
        JsonNode left=tree.path("left"),right=tree.path("right"),feature=tree.path("feature"),
                threshold=tree.path("threshold"),value=tree.path("value");
        int n=value.size(),node=0;
        if(n==0||left.size()!=n||right.size()!=n||feature.size()!=n||threshold.size()!=n)throw new IllegalStateException("Cây không hợp lệ");
        for(int step=0;step<n;step++){
            if(node<0||node>=n)break;
            int l=left.get(node).asInt(-2),r=right.get(node).asInt(-2);
            if(l==-1&&r==-1)return number(value.get(node));
            int f=feature.get(node).asInt(-1);
            if(f<0||f>=x.length)break;
            node=x[f]<=number(threshold.get(node))?l:r;
        }
        throw new IllegalStateException("Cây dự đoán không hợp lệ");
    }
    private static double number(JsonNode n){
        if(n==null||!n.isNumber()||!Double.isFinite(n.asDouble()))throw new IllegalStateException("Giá trị model không hợp lệ");
        return n.asDouble();
    }
}
