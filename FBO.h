#pragma once
#ifndef FBO_H
#define FBO_H

#include <glad/glad.h>
#include <iostream>
#include "Texture.h" // Texture 객체를 알아야 하므로 포함

class Framebuffer
{
public:
    unsigned int ID;

    // 생성자: 이제 텅 빈 도마(FBO)만 만듭니다.
    Framebuffer()
    {
        glGenFramebuffers(1, &ID);
    }

    // 소멸자: 도마만 버립니다. (텍스처는 Texture 클래스가 알아서 버림)
    ~Framebuffer()
    {
        glDeleteFramebuffers(1, &ID);
    }

    // 복사 방지
    Framebuffer(const Framebuffer&) = delete;
    Framebuffer& operator=(const Framebuffer&) = delete;

    // FBO 바인딩
    void bind() const { glBindFramebuffer(GL_FRAMEBUFFER, ID); }
    void unbind() const { glBindFramebuffer(GL_FRAMEBUFFER, 0); }

    // === 레고 조립 (의존성 주입) 함수들 ===

    // 컬러 텍스처 장착 (attachmentIndex로 여러 개 장착 가능 - MRT 대비)
    void attachColorTexture(const Texture& tex, int attachmentIndex = 0)
    {
        bind();
        glFramebufferTexture2D(GL_FRAMEBUFFER, GL_COLOR_ATTACHMENT0 + attachmentIndex, GL_TEXTURE_2D, tex.ID, 0);
        unbind();
    }

    // 깊이 텍스처 장착
    void attachDepthTexture(const Texture& tex)
    {
        bind();
        glFramebufferTexture2D(GL_FRAMEBUFFER, GL_DEPTH_ATTACHMENT, GL_TEXTURE_2D, tex.ID, 0);
        unbind();
    }

    // 조립이 끝난 후 상태 체크
    void checkStatus() const
    {
        bind();
        if (glCheckFramebufferStatus(GL_FRAMEBUFFER) != GL_FRAMEBUFFER_COMPLETE)
            std::cout << "ERROR::FRAMEBUFFER:: Framebuffer is not complete!" << std::endl;
        unbind();
    }
};
#endif