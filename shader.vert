#version 330 core
layout (location = 0) in vec3 aPos;

out vec3 FragPos; // 픽셀의 3D 월드 좌표
out vec3 Normal;  // 픽셀의 법선 벡터

// C++에서 넘겨줄 4x4 행렬 3개
uniform mat4 model;
uniform mat4 view;
uniform mat4 projection;

void main()
{
    // 주의: 행렬 곱셈은 순서가 중요합니다! (뒤에서부터 연산됨)
    gl_Position = projection * view * model * vec4(aPos, 1.0);
}