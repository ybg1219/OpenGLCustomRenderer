#pragma once
#ifndef SHADER_H
#define SHADER_H

#include <glad/glad.h>
#include <string>
#include <fstream>
#include <sstream>
#include <iostream>

class Shader
{
public:
    unsigned int ID;

    // 생성자: 쉐이더 경로를 받아 읽고 컴파일합니다.
    Shader(const char* vertexPath, const char* fragmentPath)
    {
        //1. ParseShaderIncludes 함수가 파일 열기, 예외 처리(is_open 검사), 
        // 텍스트 읽기, #include 병합까지 모든 것을 완벽하게 대신해 줍니다.

        std::string vertexCodeStr = ParseShaderIncludes(vertexPath);
        std::string fragmentCodeStr = ParseShaderIncludes(fragmentPath);

        // 만약 파일 읽기에 실패했다면 ParseShaderIncludes가 ""(빈 문자열)을 반환하므로 안전망 추가
        if (vertexCodeStr.empty() || fragmentCodeStr.empty()) {
            std::cout << "ERROR::SHADER::COMPILATION_ABORTED_DUE_TO_FILE_ERROR" << std::endl;
            return;
        }

        // 2. OpenGL이 읽을 수 있도록 C-style string(const char*)으로 변환합니다.
        const char* vShaderCode = vertexCodeStr.c_str();
        const char* fShaderCode = fragmentCodeStr.c_str();
        unsigned int vertex, fragment;

        // 버텍스 쉐이더 컴파일
        vertex = glCreateShader(GL_VERTEX_SHADER);
        glShaderSource(vertex, 1, &vShaderCode, NULL);
        glCompileShader(vertex);
        checkCompileErrors(vertex, "VERTEX");

        // 프래그먼트 쉐이더 컴파일
        fragment = glCreateShader(GL_FRAGMENT_SHADER);
        glShaderSource(fragment, 1, &fShaderCode, NULL);
        glCompileShader(fragment);
        checkCompileErrors(fragment, "FRAGMENT");

        // 쉐이더 프로그램 링크
        ID = glCreateProgram();
        glAttachShader(ID, vertex);
        glAttachShader(ID, fragment);
        glLinkProgram(ID);
        checkCompileErrors(ID, "PROGRAM");

        // 링크가 끝났으므로 개별 쉐이더는 삭제
        glDeleteShader(vertex);
        glDeleteShader(fragment);
    }

    // 쉐이더 활성화 함수
    void use() { glUseProgram(ID); }

public:
    // 4x4 행렬을 쉐이더의 uniform 변수로 전송하는 함수
    void setMat4(const std::string& name, const glm::mat4& mat) const
    {
        glUniformMatrix4fv(glGetUniformLocation(ID, name.c_str()), 1, GL_FALSE, glm::value_ptr(mat));
    }

    void setInt(const std::string& name, int value) const
    {
        glUniform1i(glGetUniformLocation(ID, name.c_str()), value);
    }
    // vec3 전송 (glm::vec3 객체를 직접 받을 때)
    void setVec3(const std::string& name, const glm::vec3& value) const
    {
        glUniform3fv(glGetUniformLocation(ID, name.c_str()), 1, &value[0]);
    }

    // vec3 전송 (float 3개를 따로 받을 때 - 오버로딩)
    void setVec3(const std::string& name, float x, float y, float z) const
    {
        glUniform3f(glGetUniformLocation(ID, name.c_str()), x, y, z);
    }
private:
    // 컴파일/링크 에러 검출 함수
    void checkCompileErrors(unsigned int shader, std::string type)
    {
        int success;
        char infoLog[1024];
        if (type != "PROGRAM") {
            glGetShaderiv(shader, GL_COMPILE_STATUS, &success);
            if (!success) {
                glGetShaderInfoLog(shader, 1024, NULL, infoLog);
                std::cout << "ERROR::SHADER_COMPILATION_ERROR of type: " << type << "\n" << infoLog << "\n -- --------------------------------------------------- -- " << std::endl;
            }
        }
        else {
            glGetProgramiv(shader, GL_LINK_STATUS, &success);
            if (!success) {
                glGetProgramInfoLog(shader, 1024, NULL, infoLog);
                std::cout << "ERROR::PROGRAM_LINKING_ERROR of type: " << type << "\n" << infoLog << "\n -- --------------------------------------------------- -- " << std::endl;
            }
        }
    }

    std::string ParseShaderIncludes(const std::string& filepath)
    {
        std::ifstream file(filepath);
        if (!file.is_open()) {
            std::cout << "ERROR::SHADER::FILE_NOT_SUCCESFULLY_READ: " << filepath << std::endl;
            return "";
        }

        std::string line;
        std::stringstream parsedCode;

        // 기준이 되는 디렉토리 경로 추출 (예: "Shaders/raymarching.frag" -> "Shaders/")
        std::string directory = filepath.substr(0, filepath.find_last_of("/\\") + 1);

        while (std::getline(file, line))
        {
            // 해당 줄에 "#include" 라는 문자열이 있는지 검사
            if (line.find("#include") != std::string::npos)
            {
                // #include "파일명" 에서 파일명만 추출
                size_t firstQuote = line.find('\"');
                size_t lastQuote = line.find_last_of('\"');

                if (firstQuote != std::string::npos && lastQuote != std::string::npos && firstQuote < lastQuote)
                {
                    std::string includeFilename = line.substr(firstQuote + 1, lastQuote - firstQuote - 1);
                    std::string fullPath = directory + includeFilename;

                    // 재귀 호출 (Recursive)! 포함된 파일 안에 또 #include가 있으면 계속 파고들어갑니다.
                    parsedCode << ParseShaderIncludes(fullPath) << "\n";
                }
            }
            else
            {
                // #include가 없으면 일반 코드이므로 그대로 복사
                parsedCode << line << "\n";
            }
        }

        return parsedCode.str();
    }
};


#endif