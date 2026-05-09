#version 330 core
out vec4 FragColor;
in vec2 TexCoords;

uniform vec3 cameraPos;
uniform mat4 invView;
uniform mat4 invProj;

// 레이마칭 한계 설정
#define MAX_STEPS 100
#define MAX_DIST 100.0
#define SURF_DIST 0.01

// 1. SDF (Signed Distance Function)
// 공간 상의 점 p에서 가장 가까운 표면까지의 거리를 반환한다.
float GetDist(vec3 p) 
{
    // 구(Sphere)의 정의: 위치 (0, 1, 0), 반지름 1.0
    vec4 sphere = vec4(0.0, 1.0, 0.0, 1.0);
    
    // 점 p에서 구의 중심까지의 거리에서 반지름을 뺀다.
    // 결과가 0이면 표면, 양수면 밖, 음수면 구 내부를 의미한다.
    float sphereDist = length(p - sphere.xyz) - sphere.w;
    
    // 바닥(Plane)의 정의: 높이 0.0
    float planeDist = p.y;
    
    // 구와 바닥 중 더 가까운 거리를 반환 (min 함수로 씬 결합)
    return min(sphereDist, planeDist);
}

// 2. 레이마칭 루프 (Sphere Tracing)
float RayMarch(vec3 ro, vec3 rd) 
{
    float dO = 0.0; // Origin으로부터 이동한 총 거리
    
    for(int i=0; i<MAX_STEPS; i++) 
    {
        vec3 p = ro + rd * dO;  // 현재 광선의 끝점 위치
        float dS = GetDist(p);  // 가장 가까운 물체까지의 거리 (SDF)
        dO += dS;               // 그 거리만큼 안전하게 전진!
        
        // 표면에 충돌했거나(SURF_DIST 이하), 너무 멀리 갔다면 루프 종료
        if(dO > MAX_DIST || dS < SURF_DIST) break;
    }
    
    return dO;
}

// 3. 법선(Normal) 구하기 - 그래디언트(Gradient) 근사법
// 메쉬가 없으므로 주변의 아주 작은 변화량을 측정해 표면의 굴곡(수직 방향)을 찾아낸다.
vec3 GetNormal(vec3 p) 
{
    float d = GetDist(p);
    vec2 e = vec2(0.01, 0); // 아주 작은 오프셋
    
    vec3 n = d - vec3(
        GetDist(p - e.xyy),
        GetDist(p - e.yxy),
        GetDist(p - e.yyx));
        
    return normalize(n);
}

// 4. 간단한 방향 광원 (Directional Light) 연산
float GetLight(vec3 p) 
{
    vec3 lightPos = vec3(2.0, 5.0, 3.0); // 조명 위치
    vec3 l = normalize(lightPos - p);    // 점 p에서 조명을 향하는 벡터
    vec3 n = GetNormal(p);               // 점 p의 표면 법선 벡터
    
    float dif = clamp(dot(n, l), 0.0, 1.0); // 난반사(Diffuse) 계산
    
    // 그림자 처리 (해당 점에서 조명 쪽으로 레이를 다시 쏴서 막히는지 확인)
    float d = RayMarch(p + n * SURF_DIST * 2.0, l);
    if(d < length(lightPos - p)) dif *= 0.1; // 막히면 어둡게!
    
    return dif;
}

void main()
{
    // 어제 구현한 카메라 역산 로직
    vec2 ndc = TexCoords * 2.0 - 1.0;
    vec4 clipSpacePos = vec4(ndc, -1.0, 1.0);
    vec4 viewSpacePos = invProj * clipSpacePos;
    viewSpacePos = vec4(viewSpacePos.xy, -1.0, 0.0);
    
    vec3 ro = cameraPos;
    vec3 rd = normalize((invView * viewSpacePos).xyz);

    // 광선 발사! 물체와 부딪힌 거리를 반환
    float d = RayMarch(ro, rd);
    
    vec3 col = vec3(0.0); // 배경색 (검정)
    
    // MAX_DIST 안에 무언가와 부딪혔다면 색상을 계산
    if(d < MAX_DIST) 
    {
        vec3 p = ro + rd * d;    // 부딪힌 3D 위치
        float dif = GetLight(p); // 조명 연산
        col = vec3(dif);         // 색상 적용
    }
    
    // (선택) 감마 보정을 적용하면 색이 훨씬 부드러워짐
    col = pow(col, vec3(1.0/2.2));
    
    FragColor = vec4(col, 1.0);
}