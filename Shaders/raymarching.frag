#version 330 core
out vec4 FragColor;

in vec2 TexCoords;

uniform vec3 cameraPos;
uniform mat4 invView;
uniform mat4 invProj;
uniform sampler2D screenTexture;
uniform sampler2D depthMap;

// 레이마칭 한계 설정
#define MAX_STEPS 100
#define MAX_DIST 100.0
#define SURF_DIST 0.01

// 모듈화된 쉐이더 파일들을 순서대로 불러옵니다.
#include "Includes/noise.glsl"
#include "Includes/cloud.glsl"
#include "Includes/solid.glsl"

// 현재 픽셀의 깊이 맵 값을 읽어 카메라로부터의 실제 거리(Euclidean Distance)를 반환
float GetMaxRayDistance(vec2 uv) 
{
    // 1. 깊이 맵에서 비선형 깊이 값 획득 (0.0 ~ 1.0)
    float depthVal = texture(depthMap, uv).r;

    // 만약 깊이가 1.0(배경, 무한대)이면 굳이 계산할 필요 없음
    if (depthVal >= 1.0) return 1000.0; 

    // 2. 화면 UV와 깊이를 NDC 공간 (-1.0 ~ 1.0)으로 묶기
    vec4 ndcPos = vec4(uv * 2.0 - 1.0, depthVal * 2.0 - 1.0, 1.0);

    // 3. 투영 역행렬을 곱해 뷰 공간(View Space)의 좌표로 변환
    vec4 viewPos = invProj * ndcPos;
    
    // 원근 나눗셈 (Perspective Divide): 동차 좌표계를 3D 공간으로 확정!
    viewPos /= viewPos.w; 

    // 4. 뷰 공간에서 카메라는 무조건 (0,0,0)에 있으므로, 
    // viewPos의 길이(length)가 곧 물체까지의 완벽한 3D 실제 거리다!
    return length(viewPos.xyz);
}
void main()
{
    // 1. 뷰 스페이스 및 광선 방향 벡터 초기화
    vec2 ndc = TexCoords * 2.0 - 1.0;
    vec4 viewSpacePos = invProj * vec4(ndc, -1.0, 1.0);
    viewSpacePos = vec4(viewSpacePos.xy, -1.0, 0.0);
    
    vec3 ro = cameraPos;
    vec3 rd = normalize((invView * viewSpacePos).xyz);

    // 2. 래스터화 깊이 버퍼 복원
    float rasterDist = GetMaxRayDistance(TexCoords);

    // 3. 지형 레이마칭 수행
    float terrainDist = RayMarchTerrain(ro, rd, rasterDist);
    float finalDepth = rasterDist; 

    // 4. 원본 프레임버퍼 색상 및 하늘 배경색 설정
    vec3 bgColor = texture(screenTexture, TexCoords).rgb;
    vec3 skyColor = mix(vec3(0.5, 0.7, 0.9), vec3(0.1, 0.3, 0.6), max(rd.y, 0.0));
    
    if (texture(depthMap, TexCoords).r >= 0.9999) {
        bgColor = skyColor;
    }

    // 5. 지형 충돌 여부 확인 및 픽셀 색상 덮어쓰기
    if (terrainDist < rasterDist) {
        vec3 p = ro + rd * terrainDist; 
        vec3 n = GetTerrainNormal(p);   
        vec3 lightDir = normalize(vec3(0.5, 0.8, 0.3));
        float dif = clamp(dot(n, lightDir), 0.0, 1.0);
        
        vec3 terrainBaseColor = mix(vec3(0.2, 0.4, 0.15), vec3(0.5, 0.4, 0.3), clamp(p.y * 0.3, 0.0, 1.0));
        bgColor = terrainBaseColor * (dif * 0.8 + 0.2);
        
        finalDepth = terrainDist; 
    }

    // 6. 볼류메트릭 클라우드 레이마칭 수행
    vec4 cloudData = VolumeMarch(ro, rd, finalDepth);
    vec3 cloudColor = cloudData.rgb;
    float cloudAlpha = cloudData.a;

    // 7. 최종 알파 블렌딩 처리
    vec3 finalColor = cloudColor + bgColor * (1.0 - cloudAlpha);

    // 8. 감마 보정 적용
    finalColor = pow(finalColor, vec3(1.0/2.2));
    
    FragColor = vec4(finalColor, 1.0);
}