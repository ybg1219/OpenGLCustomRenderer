#version 330 core
out vec4 FragColor;

in vec2 TexCoords;

// C++ 렌더러에서 넘겨줄 유니폼 변수들
uniform vec3 cameraPos;
uniform mat4 invView; // 뷰 행렬의 역행렬
uniform mat4 invProj; // 투영 행렬의 역행렬

void main()
{
    // 1. 화면의 UV 좌표(0.0 ~ 1.0)를 NDC 공간(-1.0 ~ 1.0)으로 변환
    vec2 ndc = TexCoords * 2.0 - 1.0;

    // 2. NDC 공간의 점을 Clip Space (투영 공간) 좌표로 설정
    // z = -1.0 은 카메라의 Near 평면(바로 앞)을 의미함
    vec4 clipSpacePos = vec4(ndc, -1.0, 1.0);

    // 3. 투영 행렬의 역행렬을 곱해 View Space (카메라 기준 공간)로 변환
    vec4 viewSpacePos = invProj * clipSpacePos;
    
    // 깊이 투영을 해제하고 방향 벡터로 만들기 위해 w를 0.0으로 고정
    viewSpacePos = vec4(viewSpacePos.xy, -1.0, 0.0); 

    // 4. 뷰 행렬의 역행렬을 곱해 World Space (절대 공간)의 방향 벡터 획득!
    vec3 worldDir = (invView * viewSpacePos).xyz;
    
    // 5. 최종 Ray 세팅
    vec3 rayOrigin = cameraPos;
    vec3 rayDir = normalize(worldDir);

    // ========================================================
    // 디버깅: 잘 계산되었는지 확인하기 위해 방향 벡터를 색상으로 출력
    // xyz 방향(-1.0 ~ 1.0)을 rgb 색상(0.0 ~ 1.0)으로 변환해서 그리기
    FragColor = vec4(rayDir * 0.5 + 0.5, 1.0);
    // ========================================================
}