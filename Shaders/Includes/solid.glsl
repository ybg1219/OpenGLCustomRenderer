// 1. 지형 SDF (Signed Distance Function)
float GetTerrainDist(vec3 p) {
    float height = fbm(vec3(p.x * 0.2, 0.0, p.z * 0.2)) * 4.0; 
    return p.y - (-2.0 + height); 
}

// 2. 지형 레이마칭 루프
float RayMarchTerrain(vec3 ro, vec3 rd, float maxRayLen) {
    float dO = 0.0;
    
    for(int i=0; i<MAX_STEPS; i++) {
        vec3 p = ro + rd * dO;
        float dS = GetTerrainDist(p);
        dO += dS;
        
        if(dO > maxRayLen || dS < SURF_DIST) break;
    }
    return dO;
}

// 3. 지형 표면 법선(Normal) 추출
vec3 GetTerrainNormal(vec3 p) {
    vec2 e = vec2(0.01, 0);
    vec3 n = GetTerrainDist(p) - vec3(
        GetTerrainDist(p - e.xyy),
        GetTerrainDist(p - e.yxy),
        GetTerrainDist(p - e.yyx));
        
    return normalize(n);
}

// 4. 기본 기하학 SDF (구)
float GetDist(vec3 p) 
{
    vec4 sphere = vec4(0.0, 1.0, 0.0, 1.0);
    float sphereDist = length(p - sphere.xyz) - sphere.w;
    
    // 바닥은 지형이 대신하므로 구의 거리만 반환합니다.
    return sphereDist;
}

// 5. 기본 기하학 레이마칭 루프
float RayMarch(vec3 ro, vec3 rd) 
{
    float dO = 0.0; 
    
    for(int i=0; i<MAX_STEPS; i++) 
    {
        vec3 p = ro + rd * dO;  
        float dS = GetDist(p);  
        dO += dS;               
        
        if(dO > MAX_DIST || dS < SURF_DIST) break;
    }
    return dO;
}

// 6. 기본 기하학 표면 법선(Normal) 추출
vec3 GetNormal(vec3 p) 
{
    float d = GetDist(p);
    vec2 e = vec2(0.01, 0); 
    
    vec3 n = d - vec3(
        GetDist(p - e.xyy),
        GetDist(p - e.yxy),
        GetDist(p - e.yyx));
        
    return normalize(n);
}