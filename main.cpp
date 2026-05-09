#include <glad/glad.h>
#include <GLFW/glfw3.h>
#include <glm/glm.hpp>
#include <glm/gtc/matrix_transform.hpp>
#include <glm/gtc/type_ptr.hpp>
#include <iostream>

#include "Shader.h"
#include "FBO.h"
#include "Mesh.h"
#include "Camera.h"
#include "Scene.h"
#include "Renderer.h"

// 전역 객체
unsigned int SCR_WIDTH = 800;
unsigned int SCR_HEIGHT = 600;

Camera camera(glm::vec3(0.0f, 1.0f, 3.0f));
float lastX = SCR_WIDTH / 2.0f;
float lastY = SCR_HEIGHT / 2.0f;
bool firstMouse = true;
float deltaTime = 0.0f, lastFrame = 0.0f;

bool showDepthMap = false;
bool spaceKeyPressed = false;

// 콜백 함수 선언
void framebuffer_size_callback(GLFWwindow* window, int width, int height);
void mouse_callback(GLFWwindow* window, double xpos, double ypos);
void processInput(GLFWwindow* window);


int main()
{
    // 1. GLFW 세팅
    glfwInit();
    glfwWindowHint(GLFW_CONTEXT_VERSION_MAJOR, 3);
    glfwWindowHint(GLFW_CONTEXT_VERSION_MINOR, 3);
    glfwWindowHint(GLFW_OPENGL_PROFILE, GLFW_OPENGL_CORE_PROFILE);

    GLFWwindow* window = glfwCreateWindow(SCR_WIDTH, SCR_HEIGHT, "Hybrid Renderer - Day 3", NULL, NULL);
    if (window == NULL) {
        std::cout << "Failed to create GLFW window" << std::endl;
        glfwTerminate(); return -1;
    }
    glfwMakeContextCurrent(window);
    glfwSetFramebufferSizeCallback(window, framebuffer_size_callback);

    // 마우스 커서를 숨기고 화면 안에 가둡니다. (FPS 게임처럼)
    glfwSetInputMode(window, GLFW_CURSOR, GLFW_CURSOR_DISABLED);
    glfwSetCursorPosCallback(window, mouse_callback);

    if (!gladLoadGLLoader((GLADloadproc)glfwGetProcAddress)) {
        std::cout << "Failed to initialize GLAD" << std::endl; return -1;
    }

    // 2. 리소스 데이터 정의
    // 엔진 코어 생성
    Scene scene;
    Renderer renderer;
    Shader phongShader("Shaders/shader.vert", "Shaders/shader.frag");
    Shader screenShader("Shaders/screen.vert", "Shaders/screen.frag");
    Shader raymarchingShader("Shaders/raymarching.vert", "Shaders/raymarching.frag");

    // FBO 및 리소스 세팅 (어제와 동일)
    Texture colorTex(SCR_WIDTH, SCR_HEIGHT, false);
    Texture depthTex(SCR_WIDTH, SCR_HEIGHT, true);
    Framebuffer fbo;
    fbo.attachColorTexture(colorTex, 0);
    fbo.attachDepthTexture(depthTex);

    float quadVertices[] = { -1.0f, 1.0f, 0.0f, 1.0f, -1.0f, -1.0f, 0.0f, 0.0f, 1.0f, -1.0f, 1.0f, 0.0f, -1.0f, 1.0f, 0.0f, 1.0f, 1.0f, -1.0f, 1.0f, 0.0f, 1.0f, 1.0f, 1.0f, 1.0f };
    Mesh screenQuad(quadVertices, sizeof(quadVertices), { 2, 2 });

    raymarchingShader.use();
    raymarchingShader.setInt("screenTexture", 0); // 0번 슬롯: 큐브/바닥 컬러 화면
    raymarchingShader.setInt("depthMap", 1);      // 1번 슬롯: 래스터화 깊이 맵

    // 렌더링 루프
    while (!glfwWindowShouldClose(window))
    {
        float currentFrame = glfwGetTime();
        deltaTime = currentFrame - lastFrame;
        lastFrame = currentFrame;

        processInput(window);

        // =======================================================
        // [PASS 1] 래스터화: 3D 메쉬를 FBO에 그리기 (깊이 맵 생성)
        // =======================================================
        fbo.bind(); // 타겟을 FBO로 변경
        glEnable(GL_DEPTH_TEST);
        glClearColor(0.1f, 0.1f, 0.1f, 1.0f);
        glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);

        // 렌더러를 이용해 큐브와 바닥을 FBO에 그립니다.
        // 이 과정에서 colorTex와 depthTex에 씬 정보가 기록됩니다.
        renderer.DrawScene(scene, camera, phongShader, SCR_WIDTH, SCR_HEIGHT);

        // =======================================================
        // [PASS 2] 레이마칭: FBO 텍스처를 읽어 구름과 하이브리드 합성
        // =======================================================
        fbo.unbind(); // 타겟을 다시 기본 모니터 화면으로 복귀
        glDisable(GL_DEPTH_TEST); // 2D 평면이므로 깊이 테스트 해제
        glClearColor(1.0f, 1.0f, 1.0f, 1.0f);
        glClear(GL_COLOR_BUFFER_BIT);

        raymarchingShader.use();

        // 1. 역행렬 계산 및 쉐이더로 전송
        glm::mat4 projection = glm::perspective(glm::radians(camera.Zoom), (float)SCR_WIDTH / SCR_HEIGHT, 0.1f, 100.0f);
        glm::mat4 view = camera.GetViewMatrix();

        raymarchingShader.setMat4("invProj", glm::inverse(projection));
        raymarchingShader.setMat4("invView", glm::inverse(view));
        raymarchingShader.setVec3("cameraPos", camera.Position);

        // 2. 🌟 [핵심] FBO에서 구워낸 텍스처들을 바인딩
        colorTex.bind(0); // GL_TEXTURE0: 배경으로 깔릴 원본 래스터화 화면
        depthTex.bind(1); // GL_TEXTURE1: 구름을 멈추게 할 깊이 한계선(Depth)

        // 3. 캔버스(Fullscreen Quad)를 그리며 프래그먼트 쉐이더 실행!
        screenQuad.Draw();

        glfwSwapBuffers(window);
        glfwPollEvents();
    }
    return 0;
}

// === 입력 제어 및 콜백 구현부 ===
void processInput(GLFWwindow* window) {
    if (glfwGetKey(window, GLFW_KEY_ESCAPE) == GLFW_PRESS) glfwSetWindowShouldClose(window, true);
    if (glfwGetKey(window, GLFW_KEY_W) == GLFW_PRESS) camera.ProcessKeyboard(0, deltaTime);
    if (glfwGetKey(window, GLFW_KEY_S) == GLFW_PRESS) camera.ProcessKeyboard(1, deltaTime);
    if (glfwGetKey(window, GLFW_KEY_A) == GLFW_PRESS) camera.ProcessKeyboard(2, deltaTime);
    if (glfwGetKey(window, GLFW_KEY_D) == GLFW_PRESS) camera.ProcessKeyboard(3, deltaTime);

    // === 🌟 스페이스바 토글 복구 ===
    if (glfwGetKey(window, GLFW_KEY_SPACE) == GLFW_PRESS && !spaceKeyPressed) {
        showDepthMap = !showDepthMap;
        spaceKeyPressed = true;
    }
    if (glfwGetKey(window, GLFW_KEY_SPACE) == GLFW_RELEASE) {
        spaceKeyPressed = false;
    }
}

void mouse_callback(GLFWwindow* window, double xpos, double ypos) {
    if (firstMouse) { lastX = xpos; lastY = ypos; firstMouse = false; }
    camera.ProcessMouseMovement(xpos - lastX, lastY - ypos);
    lastX = xpos; lastY = ypos;
}

// 🌟 누락되었던 창 크기 변경 감지 콜백 복구!
void framebuffer_size_callback(GLFWwindow* window, int width, int height) {
    // OpenGL의 그리기 영역 갱신
    glViewport(0, 0, width, height);
    // 전역 화면 변수 갱신 (Renderer가 Projection 행렬을 계산할 때 사용)
    SCR_WIDTH = width;
    SCR_HEIGHT = height;

    // (Pro Tip: 상용 엔진에서는 이 시점에 FBO 내부의 텍스처들도 width/height에 맞춰 다시 생성(Re-allocate)해줍니다. 
    // 현재는 코드가 너무 복잡해지는 것을 막기 위해 생략합니다.)
}