#include "third_party/cpp-httplib/httplib.h";
#include "third_party/nlohmann-json/single_include/nlohmann/json.hpp";

#include <iostream>;
#include <fstream>;

#ifdef _WIN32
    #include <windows.h>
#else
    #include <unistd.h>
    #include <limits.h>
#endif

using json = nlohmann::json;

std::string getHostName() {
#ifdef _WIN32
    char buffer[MAX_COMPUTERNAME_LENGTH + 1];
    DWORD size = sizeof(buffer);
    if (GetComputerNameA(buffer, &size)) {
        return std::string(buffer);
    }
    return "Unknown";
#else
    char buffer[HOST_NAME_MAX + 1];
    if (gethostname(buffer, sizeof(buffer)) == 0) {
        return std::string(buffer);
    }
    return "Unknown";
#endif
}

void writeTo(std::string& filepath, json &j){
    std::ifstream in(filepath);
    if (!in.is_open()){
        return;
    }

    in >> j;
    in.close();
}

int main(){
    httplib::ws::WebSocketClient client("ws://127.0.0.1:5003");
    auto x = json{{"name", "mmd"}};
    std::string name = x["name"].get<std::string>();
    x.at("key").get<std::string>();
    x.value("key", nullptr);

    if (!client.connect()){
        std::cerr << "connection faild" << std::endl;
        return 1;
    }
    
}
