#ifndef RENDERER_H
#define RENDERER_H

#include "Shader.h"
#include "Scene.h"
#include "Camera.h"
#include "FBO.h"

class Renderer
{
public:
    void DrawScene(const Scene& scene, const Camera& camera, Shader& shader, int width, int height)
    {
        shader.use();

        // 1. 카메라 및 뷰 세팅
        glm::mat4 projection = glm::perspective(glm::radians(camera.Zoom), (float)width / (float)height, 0.1f, 100.0f);
        shader.setMat4("projection", projection);
        shader.setMat4("view", camera.GetViewMatrix());

        // 2. 조명 세팅 (Phong)
        // 주의: Shader.h에 setVec3 함수가 없다면 추가해야 합니다! 
        // (glUniform3fv(glGetUniformLocation(ID, name.c_str()), 1, &value[0]);)
        shader.setVec3("lightColor", glm::vec3(1.0f, 1.0f, 1.0f));
        shader.setVec3("lightPos", scene.lightPos);
        shader.setVec3("viewPos", camera.Position);

        // 3. 바닥 그리기
        glm::mat4 model = glm::mat4(1.0f);
        shader.setMat4("model", model);
        shader.setVec3("objectColor", glm::vec3(0.5f, 0.5f, 0.5f)); // 회색 바닥
        //scene.plane->Draw();

        // 4. 큐브 그리기
        model = glm::translate(glm::mat4(1.0f), glm::vec3(0.0f, 0.0f, 0.0f));
        shader.setMat4("model", model);
        shader.setVec3("objectColor", glm::vec3(1.0f, 0.5f, 0.2f)); // 주황색 큐브
        scene.cube->Draw();
    }
};
#endif