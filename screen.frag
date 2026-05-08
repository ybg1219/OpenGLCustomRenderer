#version 330 core
out vec4 FragColor;

in vec2 TexCoords;

uniform sampler2D screenTexture; // 컬러 텍스처
uniform sampler2D depthTexture;  // 깊이 텍스처
uniform bool showDepth;          // 깊이 맵 확인용 스위치

void main()
{
    if(showDepth)
    {
        // 깊이 값을 화면에 회색조(Grayscale)로 출력
        float depthValue = texture(depthTexture, TexCoords).r;
        // 거리가 멀어질수록 하얘지기 때문에 보기 편하도록 살짝 보정 (선형화)
        FragColor = vec4(vec3(depthValue), 1.0); 
    }
    else
    {
        // 정상적인 컬러 텍스처 출력
        vec3 col = texture(screenTexture, TexCoords).rgb;
        FragColor = vec4(col, 1.0);
    }
}