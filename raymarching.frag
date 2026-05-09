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

uniform sampler2D depthMap; // 바인딩된 깊이 텍스처
uniform sampler2D screenTexture; // 큐브와 바닥이 그려진 원본 컬러 화면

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

// 아주 빠르고 가벼운 3D 해시 기반 Value Noise
float hash(vec3 p) {
    p = fract(p * 0.3183099 + .1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise(in vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f); // 부드러운 보간 (Smoothstep)

    // 큐브의 8개 꼭짓점 섞기
    return mix(mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                   mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                   mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}

// FBM (Fractal Brownian Motion)
float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    
    // 노이즈를 4번 겹쳐서 디테일을 살린다 (Octaves = 4)
    for (int i = 0; i < 4; i++) {
        value += amplitude * noise(p * frequency);
        frequency *= 2.0;
        amplitude *= 0.5;
    }
    return value;
}

// 공간 p에서의 구름 밀도 반환
float GetCloudDensity(vec3 p) {
    float n = fbm(p);
    
    // 밀도 조절 변수 (에디터에서 파라미터로 빼면 좋은 값들)
    float coverage = 0.5; // 구름이 덮인 정도 (높을수록 구름이 많아짐)
    float densityMultiplier = 1.0; // 구름의 짙은 정도
    
    // coverage 이하의 값은 0(허공)으로 만들고, 구름 부분만 증폭
    float density = max(0, n-coverage) * densityMultiplier;
    return density;
}

// 조명의 방향 (태양광)
const vec3 lightDir = normalize(vec3(0.5, 0.8, 0.3));

// 볼륨 렌더링 메인 루프
vec4 VolumeMarch(vec3 ro, vec3 rd, float maxRayLen) {
    float stepSize = 0.1;   // 한 번에 전진할 거리
    float transmittance = 1.0; // 남은 빛의 양 (1.0 = 투명, 0.0 = 완전 불투명)
    vec3 scatteredLight = vec3(0.0); // 구름에 산란되어 눈에 들어오는 최종 색상
    
    float t = 0.0; // 광선의 현재 이동 거리
    
    // 최대 100번 스텝 전진
    for(int i=0; i<100; i++) {

        if (t >= maxRayLen) break;
        vec3 p = ro + rd * t; // 현재 위치
        float density = GetCloudDensity(p); // 현재 위치의 솜사탕(구름) 밀도
        
        // 구름이 있는 곳을 지나갈 때만 연산
        if(density > 0.0) {
            // 1. 비어의 법칙(Beer's Law): 밀도가 높을수록 빛이 기하급수적으로 차단됨
            float Tr = exp(-density * stepSize); 
            
            // 2. 빛의 누적 (단순화된 산란)
            // 실제로는 빛 쪽으로 레이를 한 번 더 쏴야(Shadow Marching) 완벽하지만,
            // 여기서는 성능을 위해 밀도 기반의 자체 음영만 구현.
            vec3 ambientLight = vec3(0.6, 0.7, 0.8); // 하늘색 배경광
            vec3 sunLight = vec3(1.0, 0.9, 0.8);     // 태양광
            
            // 구름의 밝기 = 투과율 * 현재 밀도 * 빛 색상
            vec3 currentLight = density * stepSize * transmittance * sunLight;
            scatteredLight += currentLight;
            
            // 3. 투과율 깎기
            transmittance *= Tr;
            
            // 4. 조기 종료 (투과율이 1% 미만이면 더 이상 뒤가 안 보이므로 연산 중단)
            if(transmittance < 0.01) {
                transmittance = 0.0;
                break;
            }
        }
        t += stepSize; // 다음 스텝으로 전진
    }
    
    // 최종 결과: (누적된 구름 색상, 불투명도) 반환
    return vec4(scatteredLight, 1.0 - transmittance);
}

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
    // 1. Ray 세팅
    vec2 ndc = TexCoords * 2.0 - 1.0;
    vec4 viewSpacePos = invProj * vec4(ndc, -1.0, 1.0);
    viewSpacePos = vec4(viewSpacePos.xy, -1.0, 0.0);
    
    vec3 ro = cameraPos;
    vec3 rd = normalize((invView * viewSpacePos).xyz);

    // 2. 깊이 한계선 구하기
    float maxRayLen = GetMaxRayDistance(TexCoords);

    // 3. 구름 레이마칭 발사!
    vec4 cloudData = VolumeMarch(ro, rd, maxRayLen);
    vec3 cloudColor = cloudData.rgb;
    float cloudAlpha = cloudData.a; // 구름의 불투명도

    // 4. 원본 배경(큐브/바닥) 가져오기
    vec3 bgColor = texture(screenTexture, TexCoords).rgb;

    // 5. 하늘색 그라데이션 계산
    vec3 skyColor = mix(vec3(0.5, 0.7, 0.9), vec3(0.1, 0.3, 0.6), max(rd.y, 0.0));

    // 6. 깊이(Depth)를 기반으로 허공(하늘) 판별하기
    float depthVal = texture(depthMap, TexCoords).r;
    if (depthVal >= 0.9999) 
    {
        // 깊이값이 1.0에 가깝다면 큐브나 바닥이 없는 허공이므로, 배경을 하늘색으로 교체!
        bgColor = skyColor;
    }

    // 7. 알파 블렌딩 (하늘 또는 큐브 위에 구름 덮어씌우기)
    // 자연스럽게 큐브가 구름을 가리는 완벽한 입체감이 형성된다.
    vec3 finalColor = cloudColor + bgColor * (1.0 - cloudAlpha);

    // 8. 감마 보정
    finalColor = pow(finalColor, vec3(1.0/2.2));
    
    FragColor = vec4(finalColor, 1.0);
}