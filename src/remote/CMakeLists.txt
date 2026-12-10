cmake_minimum_required(VERSION 3.18)
project(XBlueClient CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_SYSTEM_NAME Windows)
set(UV_SOURCES_COMMON
    src/fs-common.c
    src/fs-poll.c
    src/idna.c
    src/inet.c
    src/net-common.c
    src/random.c
    src/strscpy.c
    src/strtok.c
    src/thread-common.c
    src/threadpool.c
    src/timer.c
    src/uv-common.c
    src/uv-data-getter-setters.c
    src/version.c
)

if(WIN32)
    file(GLOB UV_SOURCES_WIN src/win/*.c)
    set(UV_SOURCES ${UV_SOURCES_COMMON} ${UV_SOURCES_WIN})
    add_definitions(-DWIN32_LEAN_AND_MEAN -D_WIN32_WINNT=0x0600)
    list(APPEND UV_LIBRARIES ws2_32 iphlpapi psapi shell32 userenv)
else()
    file(GLOB UV_SOURCES_UNIX src/unix/*.c)
    set(UV_SOURCES ${UV_SOURCES_COMMON} ${UV_SOURCES_UNIX})
endif()


include_directories(${CMAKE_CURRENT_SOURCE_DIR}/third_party/libuv/include)
include_directories(${CMAKE_CURRENT_SOURCE_DIR}/third_party/cpp-httplib)
include_directories(${CMAKE_CURRENT_SOURCE_DIR}/third_party/nlohmann-json/single_include)
include_directories(${CMAKE_CURRENT_SOURCE_DIR}/third_party/ixwebsocket)

add_subdirectory(${CMAKE_CURRENT_SOURCE_DIR}/third_party/libuv)
add_subdirectory(${CMAKE_CURRENT_SOURCE_DIR}/third_party/ixwebsocket)

add_executable(XBlueClient xblue.cpp)

target_link_libraries(XBlueClient PRIVATE 
    ixwebsocket
    ws2_32
    ssl
    crypto
    z
    uv ${UV_LIBRARIES}
)
