#pragma once
#ifndef MESH_H
#define MESH_H

#include <glad/glad.h>
#include <vector>

class Mesh
{
public:
    unsigned int VAO, VBO;
    int vertexCount;

    // 생성자: 정점 데이터 배열, 데이터 총 크기(Byte), 속성 구조(예: 위치3, UV2)
    Mesh(float* vertices, size_t dataSize, std::vector<int> attributes)
    {
        glGenVertexArrays(1, &VAO);
        glGenBuffers(1, &VBO);

        glBindVertexArray(VAO);
        glBindBuffer(GL_ARRAY_BUFFER, VBO);
        glBufferData(GL_ARRAY_BUFFER, dataSize, vertices, GL_STATIC_DRAW);

        // 한 정점(Vertex)이 차지하는 총 float 개수 (Stride 계산)
        int totalFloatsPerVertex = 0;
        for (int count : attributes) {
            totalFloatsPerVertex += count;
        }
        int stride = totalFloatsPerVertex * sizeof(float);

        // 속성(Attribute) 포인터 자동 설정
        int offset = 0;
        for (int i = 0; i < attributes.size(); i++)
        {
            glEnableVertexAttribArray(i);
            glVertexAttribPointer(i, attributes[i], GL_FLOAT, GL_FALSE, stride, (void*)(offset * sizeof(float)));
            offset += attributes[i]; // 다음 속성의 시작 위치로 이동
        }

        // 총 점의 개수 계산 (전체 float 개수 / 정점 1개당 float 개수)
        vertexCount = (dataSize / sizeof(float)) / totalFloatsPerVertex;

        glBindVertexArray(0); // 바인딩 해제 (안전장치)
    }

    // 그리기 함수
    void Draw() const
    {
        glBindVertexArray(VAO);
        glDrawArrays(GL_TRIANGLES, 0, vertexCount);
        glBindVertexArray(0);
    }

    // 메모리 해제
    ~Mesh()
    {
        glDeleteVertexArrays(1, &VAO);
        glDeleteBuffers(1, &VBO);
    }
};
#endif