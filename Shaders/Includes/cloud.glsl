// 공간 p에서의 구름 밀도 반환
float GetCloudDensity(vec3 p) {
    float n = fbm(p);
    
    float coverage = 0.5; 
    float densityMultiplier = 1.0; 
    
    float density = max(0.0, n-coverage) * densityMultiplier;
    return density;
}

// 조명의 방향 (태양광)
const vec3 lightDir = normalize(vec3(0.5, 0.8, 0.3));

// 볼륨 렌더링 메인 루프
vec4 VolumeMarch(vec3 ro, vec3 rd, float maxRayLen) {
    float stepSize = 0.1;   
    float transmittance = 1.0; 
    vec3 scatteredLight = vec3(0.0); 
    
    float t = 0.0; 
    
    for(int i=0; i<100; i++) {
        if (t >= maxRayLen) break;

        vec3 p = ro + rd * t; 
        float density = GetCloudDensity(p); 
        
        if(density > 0.0) {
            float Tr = exp(-density * stepSize); 
            
            vec3 ambientLight = vec3(0.6, 0.7, 0.8); 
            vec3 sunLight = vec3(1.0, 0.9, 0.8);     
            
            vec3 currentLight = density * stepSize * transmittance * sunLight;
            scatteredLight += currentLight;
            transmittance *= Tr;
            
            if(transmittance < 0.01) {
                transmittance = 0.0;
                break;
            }
        }
        t += stepSize; 
    }
    return vec4(scatteredLight, 1.0 - transmittance);
}