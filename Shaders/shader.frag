#version 330 core
out vec4 FragColor;

in vec3 FragPos;
in vec3 Normal;

uniform vec3 lightPos;    // 조명의 위치
uniform vec3 viewPos;     // 카메라의 위치
uniform vec3 lightColor;  // 조명의 색상
uniform vec3 objectColor; // 물체의 색상

void main()
{
    // 1. Ambient (주변광) : 완전히 어둡지 않게 기본 밝기 보장
    float ambientStrength = 0.1;
    vec3 ambient = ambientStrength * lightColor;
  	
    // 2. Diffuse (난반사) : 빛을 정면으로 맞을수록 밝아짐
    vec3 norm = normalize(Normal);
    vec3 lightDir = normalize(lightPos - FragPos);
    float diff = max(dot(norm, lightDir), 0.0);
    vec3 diffuse = diff * lightColor;
    
    // 3. Specular (정반사/하이라이트) : 시선과 빛의 반사각이 일치할 때 빛남
    float specularStrength = 0.5;
    vec3 viewDir = normalize(viewPos - FragPos);
    vec3 reflectDir = reflect(-lightDir, norm);  
    float spec = pow(max(dot(viewDir, reflectDir), 0.0), 32); // 32는 광택(Shininess)
    vec3 specular = specularStrength * spec * lightColor;  
        
    // 최종 결과 = (주변광 + 난반사 + 정반사) * 물체 색상
    vec3 result = (ambient + diffuse + specular) * objectColor;
    FragColor = vec4(result, 1.0);
}