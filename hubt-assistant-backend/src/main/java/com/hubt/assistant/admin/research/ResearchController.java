package com.hubt.assistant.admin.research;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.hubt.assistant.candidate.recommendation.service.MatchingMath;
import com.hubt.assistant.candidate.recommendation.service.PortableModelService;
import org.springframework.core.env.Environment;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

@RestController
// Existing security rules restrict these two namespaces to their respective roles.
@RequestMapping({"/api/v1/admin/research", "/api/v1/candidate/research"})
public class ResearchController {
    private final ObjectMapper mapper;
    private final Environment env;
    private final PortableModelService production;
    private final JsonNode demo, metrics, ingestion, publicResearch;

    public ResearchController(ObjectMapper mapper, Environment env, PortableModelService production) throws IOException {
        this.mapper=mapper; this.env=env; this.production=production;
        this.demo=read("demo-model.json");
        this.metrics=read("demo-metrics.json");
        this.ingestion=read("ingestion.json");
        this.publicResearch=read("public-metrics.json");
        if (!"PUBLIC_RESEARCH_REFERENCE".equals(publicResearch.path("kind").asText()))
            throw new IllegalStateException("Invalid public research snapshot");
        if (!"SYNTHETIC_DEMO".equals(demo.path("datasetKind").asText()) ||
            !"LINEAR_REGRESSION".equals(demo.path("modelName").asText()))
            throw new IllegalStateException("Invalid bundled research model");
    }
    private JsonNode read(String name) throws IOException {
        try (var input=new ClassPathResource("research/"+name).getInputStream()) {
            return mapper.readTree(input);
        }
    }
    private Map<String,Object> publicMetrics(JsonNode m) {
        Map<String,Object> fields=new LinkedHashMap<>();
        for (String k:List.of("datasetKind","datasetSHA256","sklearnVersion","candidateCount","majorCodes","splits","validation","test","selected","ablation","featureImportance")) {
            if (m.has(k)) fields.put(k,m.get(k));
        }
        return fields;
    }

    @GetMapping("/summary")
    public Map<String,Object> summary() {
        Map<String,Object> out=new LinkedHashMap<>();
        out.put("demo",publicMetrics(metrics));
        out.put("ingestion",ingestion);
        out.put("publicResearch",publicResearch);
        out.put("production",Map.of("status",production.status(),"name",production.name(),"version",production.version()));
        String path=env.getProperty("HUBT_RESEARCH_METRICS_PATH","");
        String mp=env.getProperty("HUBT_RECOMMENDER_MODEL_PATH","");
        if(path.isBlank()&&!mp.isBlank()) {
            Path parent=Path.of(mp).toAbsolutePath().getParent();
            if(parent!=null && Files.isRegularFile(parent.resolve("metrics.json"))) path=parent.resolve("metrics.json").toString();
        }
        if(!path.isBlank()) {
            try {
                Path p=Path.of(path);
                if(Files.size(p)>2_000_000) throw new IllegalArgumentException();
                JsonNode own=mapper.readTree(p.toFile());
                String sha=own.path("datasetSHA256").asText();
                if(!"REAL_LABELED".equals(own.path("datasetKind").asText()) || !sha.matches("[a-f0-9]{64}")
                    || !own.path("test").isObject() || !own.path("ablation").isObject()
                    || !own.path("majorCodes").isArray() || own.path("candidateCount").asInt()<30)
                    throw new IllegalArgumentException();
                out.put("real",publicMetrics(own));
                out.put("activeMatch",production.ready() && production.version().equals(sha.substring(0,12))
                    && production.name().equals(own.path("selected").asText()));
            } catch(Exception ex) {
                out.put("warning","Không đọc được bộ kết quả có nhãn thực. Kiểm tra cấu hình metrics.json.");
            }
        }
        return Map.of("success",true,"data",out);
    }

    public record DemoInput(double[] marks,double[] disc) {}
    private record Scored(String code,double score) {}
    @PostMapping("/demo-predict")
    public Map<String,Object> predict(@RequestBody DemoInput input) {
        if(input==null||input.marks()==null||input.disc()==null)
            throw new IllegalArgumentException("Cần 5 điểm THPT và 4 tỷ trọng DISC.");
        double[] x=MatchingMath.normalize(input.marks(),input.disc());
        List<Scored> results=new ArrayList<>();
        demo.path("majors").fields().forEachRemaining(entry -> {
            JsonNode m=entry.getValue();
            JsonNode c=m.path("coefficients");
            if(c.size()!=x.length) throw new IllegalStateException("Invalid demo coefficients");
            double score=m.path("intercept").asDouble();
            for(int j=0;j<x.length;j++) score+=c.get(j).asDouble()*x[j];
            results.add(new Scored(entry.getKey(),MatchingMath.clamp(score)));
        });
        results.sort(Comparator.comparingDouble(Scored::score).reversed().thenComparing(Scored::code));
        List<Map<String,Object>> predictions=new ArrayList<>();
        for(int j=0;j<results.size();j++) {
            Scored s=results.get(j);
            predictions.add(Map.of("rank",j+1,"majorCode",s.code(),"score",s.score()));
        }
        return Map.of("success",true,"data",Map.of("datasetKind","SYNTHETIC_DEMO",
            "modelName","LINEAR_REGRESSION","version",demo.path("version").asText(),"predictions",predictions));
    }
}
