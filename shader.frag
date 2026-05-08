#version 330 core
out vec4 FragColor; // 최종 출력될 픽셀 색상

void main()
{
    // 주황색으로 칠하기 (R, G, B, Alpha)
    FragColor = vec4(1.0f, 0.5f, 0.2f, 1.0f);
}