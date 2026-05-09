#version 330 core
layout (location = 0) in vec2 aPos;
layout (location = 1) in vec2 aTexCoords;

out vec2 TexCoords;

void main()
{
    TexCoords = aTexCoords;
    // MVP 행렬 없이 화면에 딱 맞게(-1.0 ~ 1.0) 2D로 그립니다.
    gl_Position = vec4(aPos.x, aPos.y, 0.0, 1.0); 
}