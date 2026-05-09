#version 330 core
layout (location = 0) in vec3 aPos;
layout (location = 1) in vec3 aNormal; // 추가된 법선 데이터

out vec3 FragPos; // 픽셀의 3D 월드 좌표
out vec3 Normal;  // 픽셀의 법선 벡터

uniform mat4 model;
uniform mat4 view;
uniform mat4 projection;

void main()
{
    // 3D 월드 공간에서의 실제 위치 계산
    FragPos = vec3(model * vec4(aPos, 1.0));
    
    // 모델이 비균율하게 크기 변환(Scale)될 때 법선이 찌그러지는 것을 방지하는 법선 행렬 계산
    Normal = mat3(transpose(inverse(model))) * aNormal;  
    
    gl_Position = projection * view * vec4(FragPos, 1.0);
}