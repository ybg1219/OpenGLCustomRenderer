#version 330 core
out vec4 FragColor;

in vec2 TexCoords;

uniform sampler2D screenTexture; 
uniform sampler2D depthTexture;  
uniform bool showDepth;          

// 카메라의 Near, Far 평면 값 (main.cpp의 projection 행렬 세팅과 동일해야 함)
float near = 0.1; 
float far  = 100.0; 

// 비선형 깊이 값을 사람이 보기 편한 선형적인 거리로 변환하는 마법의 공식
float LinearizeDepth(float depth) 
{
    float z = depth * 2.0 - 1.0; // NDC 범위(-1 ~ 1)로 복구
    return (2.0 * near * far) / (far + near - z * (far - near));	
}

void main()
{
    if(showDepth)
    {
        // 깊이 텍스처에서 값을 읽어옴 (비선형)
        float depthValue = texture(depthTexture, TexCoords).r;
        
        // 선형화 후, far(100.0)로 나누어 0.0 ~ 1.0 범위의 색상으로 변환!
        float linearDepth = LinearizeDepth(depthValue) / far; 
        
        FragColor = vec4(vec3(linearDepth), 1.0); 
    }
    else
    {
        vec3 col = texture(screenTexture, TexCoords).rgb;
        FragColor = vec4(col, 1.0);
    }
}