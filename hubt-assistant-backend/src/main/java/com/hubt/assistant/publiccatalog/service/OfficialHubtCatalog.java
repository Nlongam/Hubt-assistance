package com.hubt.assistant.publiccatalog.service;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public final class OfficialHubtCatalog {
    public static final String SOURCE = "https://tuyensinh.hubt.edu.vn/wp-content/uploads/2026/03/TT_TS_2026_Full_Final_2026_05_19.pdf";
    public static final String CUTOFF_SOURCE = "https://tuyensinh.hubt.edu.vn/tin-tuc/thong-bao-diem-trung-tuyen-vao-dai-hoc-chinh-quy-nam-2026/";
    public record Entry(String code,String name,int quota,List<String> combinations,int tuitionPerCredit,int tuitionPerSemester,int semesters,String group,Set<String> interests,String overview,String careers) {
        public Map<String,Object> info(){
            Map<String,Object> m=new LinkedHashMap<>();
            m.put("year",2026);m.put("sourceDate","2026-05-19");m.put("source",SOURCE);m.put("cutoffSource",CUTOFF_SOURCE);
            m.put("code",code);m.put("name",name);m.put("quota",quota);m.put("combinations",combinations);
            m.put("tuitionPerCredit",tuitionPerCredit);m.put("tuitionPerSemester",tuitionPerSemester);m.put("semesters",semesters);
            m.put("methods",group.equals("Sức khỏe")?List.of("100 – Điểm thi tốt nghiệp THPT","200 – Kết quả học tập THPT"):
                group.equals("Sáng tạo & thiết kế")?List.of("100 – Điểm thi tốt nghiệp THPT","200 – Kết quả học tập THPT","405 – Điểm thi THPT kết hợp năng khiếu","406 – Học bạ kết hợp năng khiếu"):
                List.of("100 – Điểm thi tốt nghiệp THPT","200 – Kết quả học tập THPT","402 – TSA hoặc HSA"));
            m.put("group",group);m.put("overview",overview);m.put("careers",careers);
            if(code.equals("7340201"))m.put("specialties",List.of("7340201-1 Ngân hàng (185)","7340201-2 Tài chính (185)"));
            return m;
        }
    }
    private static final Map<String,Entry> DATA=load();
    private OfficialHubtCatalog(){}
    private static Map<String,Entry> load(){
        Map<String,Entry> out=new LinkedHashMap<>();
        try(var in=Objects.requireNonNull(OfficialHubtCatalog.class.getResourceAsStream("/catalog/hubt-2026.tsv"));
            var reader=new BufferedReader(new InputStreamReader(in,StandardCharsets.UTF_8))){
            for(String line; (line=reader.readLine())!=null;){
                if(line.isBlank())continue;
                String[] a=line.split("\t",-1);
                if(a.length!=11)throw new IllegalStateException("Invalid catalog row");
                Entry e=new Entry(a[0],a[1],Integer.parseInt(a[2]),List.of(a[3].split(" ")),Integer.parseInt(a[4]),Integer.parseInt(a[5]),Integer.parseInt(a[6]),a[7],Set.of(a[8].split(" ")),a[9],a[10]);
                if(out.put(e.code(),e)!=null)throw new IllegalStateException("Duplicate catalog code");
            }
        }catch(IOException e){throw new UncheckedIOException(e);}
        if(out.size()!=26)throw new IllegalStateException("Incomplete catalog");
        return Collections.unmodifiableMap(out);
    }
    public static Entry find(String code){return DATA.get(code);}
    public static Collection<Entry> entries(){return DATA.values();}
    public static void enrich(Map<String,Object> row,String code){
        Entry e=find(String.valueOf(row.get(code)));
        if(e!=null)row.put("official",e.info());
    }
}
